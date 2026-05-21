import type { Transcript, TranscriptWord } from "@/lib/types";

type SpeechmaticsAlternative = {
  content?: string;
  confidence?: number;
  language?: string;
  speaker?: string;
};

type SpeechmaticsResult = {
  type?: string;
  start_time?: number;
  end_time?: number;
  channel?: string;
  alternatives?: SpeechmaticsAlternative[];
};

type SpeechmaticsTranscript = {
  job?: {
    duration?: number;
  };
  results?: SpeechmaticsResult[];
};

function speechmaticsBaseUrl() {
  return (process.env.SPEECHMATICS_BASE_URL || "https://asr.api.speechmatics.com/v2").replace(/\/$/, "");
}

function speechmaticsHeaders() {
  const apiKey = process.env.SPEECHMATICS_API_KEY;
  if (!apiKey) throw new Error("Missing SPEECHMATICS_API_KEY");
  return { Authorization: `Bearer ${apiKey}` };
}

async function parseSpeechmaticsResponse(res: Response) {
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const message =
      json?.detail ??
      json?.error ??
      json?.message ??
      json?.errors?.[0]?.message ??
      `Speechmatics request failed (${res.status})`;
    throw new Error(message);
  }
  return json;
}

export async function submitSpeechmaticsJob(args: {
  audioUrl: string;
  episodeTitle: string;
}) {
  const form = new FormData();
  form.set(
    "config",
    JSON.stringify({
      type: "transcription",
      transcription_config: {
        language: "en",
        operating_point: "enhanced",
        output_locale: "en-US",
        diarization: "speaker",
        speaker_diarization_config: {
          prefer_current_speaker: true,
        },
      },
      fetch_data: {
        url: args.audioUrl,
      },
      tracking: {
        title: args.episodeTitle,
        reference: "podcast-summariser-demo",
      },
    }),
  );

  const res = await fetch(`${speechmaticsBaseUrl()}/jobs`, {
    method: "POST",
    headers: speechmaticsHeaders(),
    body: form,
  });

  const json = await parseSpeechmaticsResponse(res);
  const jobId = json?.id ?? json?.job?.id;
  if (!jobId) throw new Error("Speechmatics did not return a job id.");
  return String(jobId);
}

export async function getSpeechmaticsJob(jobId: string) {
  const res = await fetch(`${speechmaticsBaseUrl()}/jobs/${encodeURIComponent(jobId)}`, {
    headers: speechmaticsHeaders(),
    cache: "no-store",
  });

  const json = await parseSpeechmaticsResponse(res);
  return json?.job ?? json;
}

export async function getSpeechmaticsTranscript(jobId: string): Promise<Transcript> {
  const res = await fetch(`${speechmaticsBaseUrl()}/jobs/${encodeURIComponent(jobId)}/transcript?format=json-v2`, {
    headers: speechmaticsHeaders(),
    cache: "no-store",
  });

  const json = (await parseSpeechmaticsResponse(res)) as SpeechmaticsTranscript;
  return normalizeSpeechmaticsTranscript(json);
}

export function normalizeSpeechmaticsTranscript(input: SpeechmaticsTranscript): Transcript {
  const words: TranscriptWord[] = [];

  for (const result of input.results ?? []) {
    const alt = result.alternatives?.[0];
    const content = alt?.content?.trim();
    if (!content) continue;

    if (result.type === "punctuation") {
      const previous = words.at(-1);
      if (previous) previous.text = `${previous.text}${content}`;
      continue;
    }

    if (typeof result.start_time !== "number" || typeof result.end_time !== "number") continue;

    words.push({
      text: content,
      start_time: result.start_time,
      end_time: result.end_time,
      speaker: alt?.speaker ?? result.channel ?? "UU",
    });
  }

  return {
    words,
    durationSec: typeof input.job?.duration === "number" ? input.job.duration : words.at(-1)?.end_time ?? null,
  };
}
