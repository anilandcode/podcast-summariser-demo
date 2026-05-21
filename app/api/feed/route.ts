import { NextResponse } from "next/server";
import { z } from "zod";
import { parsePodcastFeed } from "@/lib/podcast-feed";

export const runtime = "nodejs";
export const maxDuration = 15;

const BodySchema = z.object({
  feedUrl: z.string().url(),
});

function validateFeedUrl(feedUrl: string) {
  const url = new URL(feedUrl);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Feed URL must be http or https.");
  }
  return url.toString();
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid RSS feed URL." }, { status: 400 });
    }

    const feedUrl = validateFeedUrl(parsed.data.feedUrl);
    const res = await fetch(feedUrl, {
      headers: {
        accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        "user-agent": "PodcastSummariserDemo/1.0",
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) throw new Error(`Feed request failed with HTTP ${res.status}.`);

    const xml = await res.text();
    return NextResponse.json(parsePodcastFeed(xml));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load RSS feed." },
      { status: 500 },
    );
  }
}
