import { NextResponse } from "next/server";
import { z } from "zod";
import { submitSpeechmaticsJob } from "@/lib/speechmatics";

export const runtime = "nodejs";
export const maxDuration = 30;

const BodySchema = z.object({
  audioUrl: z.string().url(),
  episodeTitle: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.message }, { status: 400 });
    }

    const audioUrl = new URL(parsed.data.audioUrl);
    if (!["http:", "https:"].includes(audioUrl.protocol)) {
      return NextResponse.json({ error: "Audio URL must be http or https." }, { status: 400 });
    }

    const jobId = await submitSpeechmaticsJob({
      audioUrl: audioUrl.toString(),
      episodeTitle: parsed.data.episodeTitle,
    });

    return NextResponse.json({ jobId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit transcription job." },
      { status: 500 },
    );
  }
}
