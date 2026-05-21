import { NextResponse } from "next/server";
import { getSpeechmaticsJob, getSpeechmaticsTranscript } from "@/lib/speechmatics";

export const runtime = "nodejs";
export const maxDuration = 30;

type RouteContext = {
  params: Promise<{ jobId: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { jobId } = await context.params;
    const job = await getSpeechmaticsJob(jobId);
    const status = String(job?.status ?? "running");

    if (status === "done") {
      const transcript = await getSpeechmaticsTranscript(jobId);
      return NextResponse.json({ status: "done", job, transcript });
    }

    if (status === "rejected" || status === "failed") {
      const message = job?.errors?.[0]?.message ?? `Speechmatics job ${status}.`;
      return NextResponse.json({ status, job, error: message }, { status: 502 });
    }

    return NextResponse.json({ status: "running", job });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to poll transcription job." },
      { status: 500 },
    );
  }
}
