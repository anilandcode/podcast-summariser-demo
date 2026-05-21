import OpenAI from "openai";
import type { Chapter, Quote, StructuredEpisode, TranscriptWord } from "@/lib/types";

const DEFAULT_MODEL = "moonshotai/Kimi-K2-Instruct";
const DEFAULT_BASE_URL = "https://api.featherless.ai/v1";
const MAX_TRANSCRIPT_CHARS = 120_000;

function formatTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

function stripJsonFences(value: string) {
  return value
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function toTurns(words: TranscriptWord[]) {
  const turns: { speaker: string; startSec: number; endSec: number; text: string }[] = [];

  for (const word of words) {
    const last = turns.at(-1);
    const gap = last ? word.start_time - last.endSec : 0;
    if (!last || last.speaker !== word.speaker || gap > 2 || last.text.length > 900) {
      turns.push({
        speaker: word.speaker || "UU",
        startSec: word.start_time,
        endSec: word.end_time,
        text: word.text,
      });
    } else {
      last.endSec = word.end_time;
      last.text = `${last.text} ${word.text}`.replace(/\s+([,.;:!?])/g, "$1");
    }
  }

  return turns;
}

export function transcriptForStructurePrompt(words: TranscriptWord[]) {
  const lines = toTurns(words).map((turn) => `[${formatTime(turn.startSec)}] ${turn.speaker}: ${turn.text}`);
  const joined = lines.join("\n");
  if (joined.length <= MAX_TRANSCRIPT_CHARS) return joined;
  return `${joined.slice(0, MAX_TRANSCRIPT_CHARS)}\n\n[Transcript truncated for context budget. Use the visible timestamped turns.]`;
}

function cleanChapter(value: unknown): Chapter | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const startSec = Number(item.startSec);
  const endSec = Number(item.endSec);
  const title = String(item.title ?? "").trim();
  const summary = String(item.summary ?? "").trim();

  if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || !title || !summary) return null;
  return { startSec, endSec: Math.max(endSec, startSec), title, summary };
}

function cleanQuote(value: unknown): Quote | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const speaker = String(item.speaker ?? "Speaker").trim();
  const text = String(item.text ?? "").replace(/\s+/g, " ").trim();
  const timestampSec = Number(item.timestampSec);

  if (!text || !Number.isFinite(timestampSec)) return null;
  return {
    speaker: speaker || "Speaker",
    text: text.length > 200 ? `${text.slice(0, 197).trim()}...` : text,
    timestampSec,
  };
}

function normalizeStructure(value: unknown): StructuredEpisode {
  if (!value || typeof value !== "object") throw new Error("Kimi returned a non-object response.");
  const record = value as Record<string, unknown>;
  const chapters = Array.isArray(record.chapters) ? record.chapters.map(cleanChapter).filter(Boolean) : [];
  const quotes = Array.isArray(record.quotes) ? record.quotes.map(cleanQuote).filter(Boolean) : [];

  if (chapters.length < 3 || chapters.length > 8) {
    throw new Error("Kimi response did not contain 3-8 valid chapters.");
  }

  if (quotes.length < 3) {
    throw new Error("Kimi response did not contain 3 valid quote cards.");
  }

  return {
    chapters: (chapters as Chapter[]).sort((a, b) => a.startSec - b.startSec).slice(0, 8),
    quotes: (quotes as Quote[]).sort((a, b) => a.timestampSec - b.timestampSec).slice(0, 3),
  };
}

export async function structureTranscript(args: {
  episodeTitle: string;
  words: TranscriptWord[];
}) {
  const apiKey = process.env.FEATHERLESS_API_KEY;
  if (!apiKey) throw new Error("Missing FEATHERLESS_API_KEY");

  const client = new OpenAI({
    apiKey,
    baseURL: process.env.FEATHERLESS_BASE_URL || DEFAULT_BASE_URL,
  });

  const transcript = transcriptForStructurePrompt(args.words);

  const completion = await client.chat.completions.create({
    model: process.env.FEATHERLESS_MODEL || DEFAULT_MODEL,
    temperature: 0.2,
    max_tokens: 1800,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You structure podcast transcripts. Return ONLY a JSON object. No markdown, no code fences, no preamble.",
      },
      {
        role: "user",
        content: `Given this podcast transcript with timestamps and speakers, return JSON matching:
{
  "chapters": [{ "startSec": number, "endSec": number, "title": string, "summary": string }],
  "quotes": [{ "speaker": string, "text": string, "timestampSec": number }]
}

Rules:
- chapters must contain 3-8 entries with useful titles, sequential timestamps, and concrete summaries.
- quotes must contain exactly 3 single-sentence quotes under 200 characters.
- Choose the most shareable, self-contained quotes.
- Use the speaker labels exactly as they appear in the transcript.
- Return only the JSON object.

Episode title: ${args.episodeTitle}

Transcript:
${transcript}`,
      },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("Kimi returned an empty response.");
  return normalizeStructure(JSON.parse(stripJsonFences(content)));
}
