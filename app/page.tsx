"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Mic2,
  Podcast,
  Quote,
  Radio,
  Search,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Chapter, Episode, FeedResponse, Quote as QuoteType, StructuredEpisode, Transcript } from "@/lib/types";

const QUICK_FEEDS = [
  { label: "Acquired", url: "https://feeds.transistor.fm/acquired" },
  { label: "Lex Fridman", url: "https://lexfridman.com/feed/podcast/" },
  { label: "My First Million", url: "https://feeds.megaphone.fm/HSW2650899714" },
];

type Stage = "idle" | "loading-feed" | "transcribing" | "structuring" | "ready" | "error";

type TranscriptTurn = {
  id: string;
  speaker: string;
  startSec: number;
  endSec: number;
  text: string;
};

function formatDate(value: string | null) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function formatDuration(seconds: number | null) {
  if (!seconds) return "Duration unknown";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatTimestamp(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

function estimateSeconds(durationSec: number | null) {
  if (!durationSec) return 90;
  return Math.max(45, Math.ceil(durationSec / 30));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toTurns(transcript: Transcript | null): TranscriptTurn[] {
  const turns: TranscriptTurn[] = [];
  if (!transcript) return turns;

  for (const word of transcript.words) {
    const last = turns.at(-1);
    const gap = last ? word.start_time - last.endSec : 0;
    if (!last || last.speaker !== word.speaker || gap > 2 || last.text.length > 900) {
      turns.push({
        id: `turn-${turns.length}`,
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

function quoteImageUrl(quote: QuoteType, podcastTitle: string, download = false) {
  const params = new URLSearchParams({
    text: quote.text,
    speaker: quote.speaker,
    podcast: podcastTitle,
  });
  if (download) params.set("download", "1");
  return `/api/og/quote?${params.toString()}`;
}

function tweetUrl(quote: QuoteType, podcastTitle: string) {
  const text = `"${quote.text}" - ${quote.speaker}\n\n${podcastTitle}`;
  return `https://twitter.com/intent/tweet?${new URLSearchParams({ text }).toString()}`;
}

function SectionLabel({ children }: { children: string }) {
  return <div className="editorial-label text-[var(--muted)]">{children}</div>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r border-[var(--border)] px-4 py-3 last:border-r-0">
      <SectionLabel>{label}</SectionLabel>
      <div className="mt-1 font-serif text-[30px] leading-none">{value}</div>
    </div>
  );
}

export default function Home() {
  const [feedUrl, setFeedUrl] = useState(QUICK_FEEDS[0].url);
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [structured, setStructured] = useState<StructuredEpisode | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);

  useEffect(() => {
    if (stage !== "transcribing" || !startedAt) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, startedAt]);

  const turns = useMemo(() => toTurns(transcript), [transcript]);
  const speakers = useMemo(() => Array.from(new Set((transcript?.words ?? []).map((word) => word.speaker).filter(Boolean))), [transcript]);
  const activeChapter = structured?.chapters[activeChapterIndex] ?? null;

  function speakerLabel(speaker: string) {
    const index = speakers.indexOf(speaker);
    if (index === 0) return `Host (${speaker})`;
    if (index === 1) return `Guest (${speaker})`;
    if (index >= 2) return `Speaker ${index + 1} (${speaker})`;
    return speaker;
  }

  async function loadFeed(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError(null);
    setFeed(null);
    setSelectedEpisode(null);
    setTranscript(null);
    setStructured(null);
    setStage("loading-feed");

    try {
      const res = await fetch("/api/feed", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ feedUrl }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error ?? "Failed to load feed");
      setFeed(json as FeedResponse);
      setStage("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feed");
      setStage("error");
    }
  }

  async function startEpisode(episode: Episode) {
    setSelectedEpisode(episode);
    setTranscript(null);
    setStructured(null);
    setError(null);
    setJobId(null);
    setElapsedSec(0);
    setStartedAt(Date.now());
    setActiveChapterIndex(0);
    setStage("transcribing");

    try {
      const submitRes = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audioUrl: episode.audioUrl, episodeTitle: episode.title }),
      });
      const submitJson = await submitRes.json().catch(() => ({}));
      if (!submitRes.ok) throw new Error(submitJson?.error ?? "Failed to submit transcription job");
      setJobId(submitJson.jobId);

      let completed: Transcript | null = null;
      for (let attempt = 0; attempt < 100; attempt += 1) {
        await sleep(attempt === 0 ? 1800 : 5000);
        const pollRes = await fetch(`/api/transcribe/${encodeURIComponent(submitJson.jobId)}`, { cache: "no-store" });
        const pollJson = await pollRes.json().catch(() => ({}));
        if (!pollRes.ok) throw new Error(pollJson?.error ?? "Transcription failed");
        if (pollJson.status === "done") {
          completed = pollJson.transcript as Transcript;
          break;
        }
      }

      if (!completed) throw new Error("Transcription is still running. Try again in a minute.");

      setTranscript(completed);
      setStage("structuring");

      const structureRes = await fetch("/api/structure", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ episodeTitle: episode.title, transcript: completed }),
      });
      const structureJson = await structureRes.json().catch(() => ({}));
      if (!structureRes.ok) throw new Error(structureJson?.error ?? "Failed to structure transcript");
      setStructured(structureJson as StructuredEpisode);
      setStage("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Episode processing failed");
      setStage("error");
    }
  }

  function jumpToChapter(chapter: Chapter, index: number) {
    setActiveChapterIndex(index);
    const turn = turns.find((item) => item.startSec >= chapter.startSec) ?? turns[0];
    window.setTimeout(() => {
      document.getElementById(turn?.id ?? "")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 50);
  }

  const estimated = estimateSeconds(selectedEpisode?.durationSec ?? null);
  const progress = stage === "transcribing" ? Math.min(100, Math.round((elapsedSec / estimated) * 100)) : stage === "structuring" ? 94 : stage === "ready" ? 100 : 0;
  const podcastTitle = feed?.podcastTitle ?? "Podcast Summariser";

  return (
    <div className="min-h-screen bg-[var(--background)] p-2 text-[var(--foreground)] md:p-3">
      <div className="min-h-[calc(100vh-16px)] border border-[var(--border-strong)] md:min-h-[calc(100vh-24px)]">
        <header className="sticky top-2 z-30 border-b border-[var(--border)] bg-[var(--surface)] md:top-3">
          <div className="grid min-h-[72px] grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]">
            <a href="/" className="flex h-[72px] items-center gap-3 border-r border-[var(--border)] px-4 md:px-6">
              <span className="flex h-8 w-8 items-center justify-center bg-[var(--accent)] text-[var(--black)]">
                <Podcast className="h-4 w-4" />
              </span>
              <span className="editorial-label text-[var(--foreground)]">Podcast Summariser</span>
            </a>
            <nav className="hidden h-[72px] items-center divide-x divide-[var(--border)] border-r border-[var(--border)] md:flex">
              <a href="#feed" className="editorial-label px-5 text-[var(--muted)] transition-colors hover:text-[var(--foreground)]">
                Feed
              </a>
              <a href="#episodes" className="editorial-label px-5 text-[var(--muted)] transition-colors hover:text-[var(--foreground)]">
                Episodes
              </a>
              <a href="#workspace" className="editorial-label px-5 text-[var(--muted)] transition-colors hover:text-[var(--foreground)]">
                Workspace
              </a>
            </nav>
            <div className="flex h-[72px] items-center justify-end px-4 md:px-6">
              <Button nativeButton={false} render={<a href="https://anilpervaiz.com/contact" target="_blank" rel="noreferrer" />} variant="outline">
                Brief me <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="hairline-grid">
          <section className="grid min-h-[calc(100vh-96px)] border-b border-[var(--border)] lg:grid-cols-12">
            <div className="flex flex-col justify-between border-b border-[var(--border)] px-4 py-10 md:px-6 md:py-16 lg:col-span-8 lg:border-b-0 lg:border-r">
              <div>
                <SectionLabel>MEDIA / Speechmatics ASR / Kimi JSON mode</SectionLabel>
                <h1 className="editorial-heading mt-10 max-w-[980px] font-serif text-[52px] leading-[0.9] sm:text-[70px] md:text-[94px] lg:text-[110px]">
                  Paste a podcast feed.
                  <br />
                  <span className="italic">Get chapters, summaries, quote cards.</span>
                </h1>
              </div>
              <div className="mt-12 grid gap-3 sm:grid-cols-3">
                <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                  <SectionLabel>Transcription</SectionLabel>
                  <div className="mt-2 text-[13px]">Speechmatics batch with speaker diarization</div>
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                  <SectionLabel>Structure</SectionLabel>
                  <div className="mt-2 text-[13px]">Kimi extracts chapters and shareable quotes</div>
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                  <SectionLabel>Output</SectionLabel>
                  <div className="mt-2 text-[13px]">1200 x 630 PNG cards with Anil watermark</div>
                </div>
              </div>
            </div>
            <div id="feed" className="flex flex-col justify-between px-4 py-8 md:px-6 md:py-16 lg:col-span-4">
              <div>
                <SectionLabel>Load latest 5 episodes</SectionLabel>
                <p className="mt-4 max-w-md text-[13px] leading-6 text-[var(--muted)]">
                  Speechmatics transcribes with speakers. Kimi finds the structure. Quote cards are generated as share-ready PNGs.
                </p>
              </div>

              <form className="mt-10 space-y-4" onSubmit={loadFeed}>
                <label className="block">
                  <span className="editorial-label text-[var(--muted)]">RSS feed URL</span>
                  <input
                    value={feedUrl}
                    onChange={(event) => setFeedUrl(event.target.value)}
                    className="mt-3 h-14 w-full border border-[var(--border-strong)] bg-[var(--card-elevated)] px-4 text-[13px] outline-none transition-colors focus:border-[var(--black)]"
                    placeholder="https://feeds.transistor.fm/acquired"
                  />
                </label>
                <Button type="submit" disabled={stage === "loading-feed"} className="h-12 w-full justify-between">
                  {stage === "loading-feed" ? "Loading..." : "Load latest 5 episodes"}
                  {stage === "loading-feed" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
                <div className="flex flex-wrap gap-2">
                  {QUICK_FEEDS.map((feedOption) => (
                    <button
                      key={feedOption.label}
                      type="button"
                      className="editorial-label border border-[var(--border)] bg-[var(--surface)] px-3 py-2 transition-colors hover:border-[var(--black)] hover:bg-[var(--accent-soft)]"
                      onClick={() => setFeedUrl(feedOption.url)}
                    >
                      {feedOption.label}
                    </button>
                  ))}
                </div>
              </form>

              {error ? (
                <div className="mt-6 border border-red-700/30 bg-red-100 px-3 py-3 text-sm text-red-900">
                  {error}
                </div>
              ) : null}
            </div>
          </section>

          <section id="episodes" className="border-b border-[var(--border)]">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] px-4 py-6 md:px-6">
              <div>
                <SectionLabel>Episode picker</SectionLabel>
                <h2 className="editorial-heading mt-4 font-serif text-[42px] leading-none md:text-[62px]">
                  {feed ? feed.podcastTitle : "Load a feed to pick an episode."}
                </h2>
              </div>
              <Badge variant="secondary">{feed?.episodes.length ?? 0} episodes</Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5">
              {(feed?.episodes ?? []).map((episode, index) => {
                const isActive = selectedEpisode?.id === episode.id;
                return (
                  <article key={episode.id} className="min-h-[300px] border-b border-r border-[var(--border)] bg-[var(--surface)] p-4 last:border-r-0 md:p-5 lg:border-b-0">
                    <div className="flex items-start justify-between gap-3">
                      <SectionLabel>{String(index + 1).padStart(2, "0")}</SectionLabel>
                      {isActive ? <Badge>Selected</Badge> : null}
                    </div>
                    <h3 className="mt-8 line-clamp-4 min-h-[104px] font-serif text-[28px] leading-[0.95]">
                      {episode.title}
                    </h3>
                    <div className="mt-5 space-y-2 text-[12px] leading-5 text-[var(--muted)]">
                      <div>{formatDate(episode.publishedAt)}</div>
                      <div>{formatDuration(episode.durationSec)}</div>
                    </div>
                    <Button
                      type="button"
                      className="mt-8 w-full justify-between"
                      disabled={stage === "transcribing" || stage === "structuring"}
                      onClick={() => startEpisode(episode)}
                    >
                      Transcribe + structure
                      <Mic2 className="h-4 w-4" />
                    </Button>
                  </article>
                );
              })}
            </div>
          </section>

          <section id="workspace" className="border-b border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 md:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center border border-[var(--border-strong)] bg-[var(--accent)]">
                  <Radio className="h-5 w-5 text-[var(--black)]" />
                </div>
                <div>
                  <SectionLabel>Workspace</SectionLabel>
                  <div className="mt-1 text-[13px]">{selectedEpisode?.title ?? "No episode selected"}</div>
                </div>
              </div>
              <div className="editorial-label flex items-center gap-2">
                {stage === "ready" ? <CheckCircle2 className="h-4 w-4" /> : stage === "transcribing" || stage === "structuring" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {stage === "transcribing" ? "Transcribing" : stage === "structuring" ? "Structuring" : stage === "ready" ? "Ready" : "Waiting"}
              </div>
            </div>

            <div className="flex overflow-x-auto border-b border-[var(--border)] bg-[var(--surface)]">
              <Stat label="Chapters" value={String(structured?.chapters.length ?? 0).padStart(2, "0")} />
              <Stat label="Speakers" value={String(speakers.length).padStart(2, "0")} />
              <Stat label="Quotes" value={String(structured?.quotes.length ?? 0).padStart(2, "0")} />
              <Stat label="Words" value={String(transcript?.words.length ?? 0)} />
            </div>

            {stage === "transcribing" || stage === "structuring" ? (
              <div className="border-b border-[var(--border)] bg-[var(--accent-soft)] px-4 py-4 md:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
                  <div>
                    {stage === "transcribing"
                      ? `Transcribing... estimate ${Math.ceil(estimated / 60)} min for this audio.`
                      : "Kimi is extracting chapters and quote cards."}
                    {jobId ? <span className="ml-2 text-[var(--muted)]">Job {jobId}</span> : null}
                  </div>
                  <div className="editorial-label text-[var(--muted)]">{progress}%</div>
                </div>
                <div className="mt-3 h-2 w-full bg-[var(--surface)]">
                  <div className="h-full bg-[var(--black)] transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : null}

            {!transcript ? (
              <div className="grid min-h-[460px] place-items-center px-4 py-10">
                <div className="max-w-md border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
                  <SectionLabel>Transcript empty</SectionLabel>
                  <div className="mt-4 font-serif text-[36px] leading-none">
                    Pick an episode to build the workspace.
                  </div>
                  <p className="mt-4 text-[13px] leading-6 text-[var(--muted)]">
                    The transcript, chapters, and quote cards stay in browser memory for the demo.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
                <aside className="border-b border-[var(--border)] lg:border-b-0 lg:border-r">
                  <div className="border-b border-[var(--border)] px-4 py-3">
                    <SectionLabel>Chapters</SectionLabel>
                  </div>
                  <div className="divide-y divide-[var(--border)]">
                    {(structured?.chapters ?? []).map((chapter, index) => (
                      <button
                        key={`${chapter.startSec}-${chapter.title}`}
                        type="button"
                        className="w-full px-4 py-4 text-left transition-colors hover:bg-[rgba(0,0,0,0.04)]"
                        style={{
                          background: index === activeChapterIndex ? "var(--accent-soft)" : "transparent",
                          borderLeft: index === activeChapterIndex ? "4px solid var(--black)" : "4px solid transparent",
                        }}
                        onClick={() => jumpToChapter(chapter, index)}
                      >
                        <div className="editorial-label text-[var(--muted)]">
                          {formatTimestamp(chapter.startSec)} - {formatTimestamp(chapter.endSec)}
                        </div>
                        <div className="mt-2 font-serif text-[24px] leading-none">{chapter.title}</div>
                        <p className="mt-3 text-[12px] leading-5 text-[var(--muted)]">{chapter.summary}</p>
                      </button>
                    ))}
                  </div>
                </aside>

                <section className="max-h-[860px] min-h-[640px] overflow-auto border-b border-[var(--border)] bg-[var(--card-elevated)] lg:border-b-0 lg:border-r">
                  <div className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                    <SectionLabel>{activeChapter ? activeChapter.title : "Full transcript"}</SectionLabel>
                  </div>
                  <div className="divide-y divide-[var(--border)]">
                    {turns.map((turn) => {
                      const highlighted = activeChapter ? turn.startSec >= activeChapter.startSec && turn.startSec <= activeChapter.endSec : false;
                      return (
                        <div
                          key={turn.id}
                          id={turn.id}
                          className="grid gap-3 px-4 py-4 text-[13px] leading-6 md:grid-cols-[150px_1fr]"
                          style={{ background: highlighted ? "rgba(255,90,60,0.12)" : "transparent" }}
                        >
                          <div>
                            <div className="font-bold">{speakerLabel(turn.speaker)}</div>
                            <div className="editorial-label text-[var(--muted)]">{formatTimestamp(turn.startSec)}</div>
                          </div>
                          <p>{turn.text}</p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <aside>
                  <div className="border-b border-[var(--border)] px-4 py-3">
                    <SectionLabel>Quote cards</SectionLabel>
                  </div>
                  <div className="space-y-4 p-4">
                    {(structured?.quotes ?? []).map((quote, index) => (
                      <article key={`${quote.timestampSec}-${quote.text}`} className="border border-[var(--border)] bg-[var(--surface)]">
                        <img
                          alt={`Quote card ${index + 1}`}
                          src={quoteImageUrl({ ...quote, speaker: speakerLabel(quote.speaker) }, podcastTitle)}
                          className="aspect-[1200/630] w-full border-b border-[var(--border)] object-cover"
                        />
                        <div className="p-4">
                          <div className="flex items-center justify-between gap-3">
                            <Badge variant="secondary">
                              <Quote className="h-3 w-3" /> {formatTimestamp(quote.timestampSec)}
                            </Badge>
                            <span className="editorial-label text-[var(--muted)]">{speakerLabel(quote.speaker)}</span>
                          </div>
                          <p className="mt-4 font-serif text-[24px] leading-[1.05]">"{quote.text}"</p>
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <Button
                              nativeButton={false}
                              render={<a href={quoteImageUrl({ ...quote, speaker: speakerLabel(quote.speaker) }, podcastTitle, true)} download />}
                              variant="outline"
                              className="justify-between"
                            >
                              PNG <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              nativeButton={false}
                              render={<a href={tweetUrl({ ...quote, speaker: speakerLabel(quote.speaker) }, podcastTitle)} target="_blank" rel="noreferrer" />}
                              variant="outline"
                              className="justify-between"
                            >
                              Tweet <ExternalLink className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </aside>
              </div>
            )}
          </section>

          <section className="grid min-h-[360px] lg:grid-cols-12">
            <div className="border-b border-[var(--border)] px-4 py-10 md:px-6 md:py-14 lg:col-span-8 lg:border-b-0 lg:border-r">
              <SectionLabel>Built by Anil</SectionLabel>
              <h2 className="editorial-heading mt-5 max-w-4xl font-serif text-[48px] leading-[0.95] md:text-[82px]">
                Want this wired into your podcast pipeline?
              </h2>
            </div>
            <div className="flex flex-col justify-between px-4 py-8 md:px-6 md:py-14 lg:col-span-4">
              <p className="text-[13px] leading-6 text-[var(--muted)]">
                Turn long-form audio into chapters, transcript search, clips, and quote-card assets for every episode.
              </p>
              <Button nativeButton={false} render={<a href="https://anilpervaiz.com/contact" target="_blank" rel="noreferrer" />} className="mt-10 justify-between">
                Brief me <Sparkles className="h-4 w-4" />
              </Button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
