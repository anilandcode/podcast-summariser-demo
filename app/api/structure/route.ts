import { NextResponse } from "next/server";
import { z } from "zod";
import { structureTranscript } from "@/lib/structure";

export const runtime = "nodejs";
export const maxDuration = 60;

const WordSchema = z.object({
  text: z.string(),
  start_time: z.number(),
  end_time: z.number(),
  speaker: z.string(),
});

const BodySchema = z.object({
  episodeTitle: z.string().min(1),
  transcript: z.object({
    words: z.array(WordSchema).min(1),
  }),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.message }, { status: 400 });
    }

    const structured = await structureTranscript({
      episodeTitle: parsed.data.episodeTitle,
      words: parsed.data.transcript.words,
    });

    return NextResponse.json(structured);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to structure transcript." },
      { status: 500 },
    );
  }
}
