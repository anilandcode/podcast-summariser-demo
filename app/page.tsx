"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  Loader2,
  Mic2,
  Podcast,
  Quote,
  Search,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Chapter, Episode, FeedResponse, Quote as QuoteType, StructuredEpisode, Transcript } from "@/lib/types";

const QUICK_FEEDS = [
  { label: "Acquired", url: "https://feeds.transistor.fm/acquired" },
  { label: "Lex Fridman", url: "https://lexfridman.com/feed/podcast/" },
  { label: "My First Million", url: "https://feeds.megaphone.fm/HSW2650899714" },
];

const TEXTURES = [
  "/generated/episode-texture-01.png",
  "/generated/episode-texture-02.png",
  "/generated/episode-texture-03.png",
  "/generated/episode-texture-04.png",
  "/generated/episode-texture-05.png",
  "/generated/episode-texture-06.png",
];

const CHAPTER_TONES = ["#ffdfd5", "#e0efdc", "#eadbff", "#fbffc2", "#dce5ff", "#fff0d2"];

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

function stageLabel(stage: Stage) {
  if (stage === "loading-feed") return "Loading feed";
  if (stage === "transcribing") return "Transcribing";
  if (stage === "structuring") return "Structuring";
  if (stage === "ready") return "Ready";
  if (stage === "error") return "Needs attention";
  return "Ready";
}

function SectionLabel({ children }: { children: string }) {
  return <div className="section-label text-[var(--muted)]">{children}</div>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white px-4 py-3">
      <div className="section-label text-black/55">{label}</div>
      <div className="mt-1 text-2xl font-black leading-none text-black">{value}</div>
    </div>
  );
}

function ProcessingPanel({
  stage,
  progress,
  elapsedSec,
  estimated,
  selectedEpisode,
  jobId,
  error,
}: {
  stage: Stage;
  progress: number;
  elapsedSec: number;
  estimated: number;
  selectedEpisode: Episode | null;
  jobId: string | null;
  error: string | null;
}) {
  const steps = [
    {
      label: "Feed",
      value: stage === "loading-feed" ? "Loading" : selectedEpisode ? "Loaded" : "Ready",
      active: stage === "loading-feed",
      done: Boolean(selectedEpisode),
    },
    {
      label: "Transcript",
      value: stage === "transcribing" ? "Running" : stage === "ready" || stage === "structuring" ? "Done" : "Waiting",
      active: stage === "transcribing",
      done: stage === "ready" || stage === "structuring",
    },
    {
      label: "Structure",
      value: stage === "structuring" ? "Running" : stage === "ready" ? "Done" : "Waiting",
      active: stage === "structuring",
      done: stage === "ready",
    },
  ];

  return (
    <div className="surface-panel p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <SectionLabel>Processing</SectionLabel>
          <h2 className="mt-2 text-2xl font-black leading-tight text-black">
            {selectedEpisode ? selectedEpisode.title : "Load an episode to start"}
          </h2>
        </div>
        <Badge variant={stage === "error" ? "destructive" : stage === "ready" ? "default" : "secondary"} className="min-h-8 rounded-full px-3">
          {stageLabel(stage)}
        </Badge>
      </div>

      <div className="mt-6 rounded-[28px] border border-black/10 bg-[var(--panel)] p-4">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-black text-white">
            {stage === "transcribing" || stage === "structuring" || stage === "loading-feed" ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : stage === "ready" ? (
              <CheckCircle2 className="h-7 w-7" />
            ) : (
              <Mic2 className="h-7 w-7" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 text-xs text-black/60">
              <span>{formatTimestamp(elapsedSec)}</span>
              <span>{stage === "transcribing" ? `About ${Math.ceil(estimated / 60)} min` : "RSS to share assets"}</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-black transition-all" style={{ width: `${Math.max(4, progress)}%` }} />
            </div>
          </div>
        </div>

        {error ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-900/20 bg-red-50 px-4 py-3 text-sm leading-5 text-red-950">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3">
        {steps.map((step) => (
          <div
            key={step.label}
            className="flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white px-4 py-3"
          >
            <div>
              <div className="section-label text-black/50">{step.label}</div>
              <div className="mt-1 text-lg font-black leading-tight text-black">{step.value}</div>
            </div>
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ background: step.active ? "var(--accent)" : step.done ? "var(--accent-secondary)" : "var(--panel)" }}
            />
          </div>
        ))}
      </div>

      {jobId ? <div className="mt-4 rounded-full bg-black px-4 py-2 text-xs text-white">Speechmatics job: {jobId}</div> : null}
    </div>
  );
}

function EmptyEpisodes() {
  return (
    <div className="mt-5 grid min-h-[210px] place-items-center rounded-[28px] border border-dashed border-black/20 bg-white px-5 py-10 text-center">
      <div className="max-w-md">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent-yellow)] text-black">
          <Podcast className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-2xl font-black leading-tight text-black">Start with a podcast RSS feed.</h3>
        <p className="mt-2 text-sm leading-6 text-black/62">The latest five playable episodes will appear here as selectable media cards.</p>
      </div>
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
  const estimated = estimateSeconds(selectedEpisode?.durationSec ?? null);
  const progress = stage === "loading-feed" ? 35 : stage === "transcribing" ? Math.min(100, Math.round((elapsedSec / estimated) * 100)) : stage === "structuring" ? 94 : stage === "ready" ? 100 : 0;
  const podcastTitle = feed?.podcastTitle ?? "Podcast Summariser";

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

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-[rgba(246,246,241,0.88)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <a href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black text-white">
              <Podcast className="h-5 w-5" />
            </span>
            <span className="truncate text-lg font-black md:text-2xl">Podcast Summariser</span>
          </a>
          <nav className="hidden items-center gap-2 md:flex">
            {["Feed", "Episodes", "Workspace"].map((item) => (
              <a key={item} href={`#${item.toLowerCase()}`} className="section-label min-h-11 rounded-full px-4 py-3 text-black/60 hover:bg-black hover:text-white">
                {item}
              </a>
            ))}
          </nav>
          <Button nativeButton={false} render={<a href="https://anilpervaiz.com/contact" target="_blank" rel="noreferrer" />} className="hidden h-11 rounded-full px-5 sm:inline-flex">
            Brief me <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 md:px-6 md:py-7">
        <section id="feed" className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_420px] lg:items-start">
          <div className="surface-panel overflow-hidden">
            <div className="grid gap-0 2xl:grid-cols-[minmax(0,1fr)_300px]">
              <div className="p-5 md:p-8">
                <Badge className="rounded-full bg-[var(--accent-yellow)] text-black">Media workflow</Badge>
                <h1 className="mt-6 max-w-4xl text-[42px] font-black leading-[0.98] text-black sm:text-[54px] md:text-[64px] xl:text-[70px]">
                  Turn podcast feeds into chapters, transcripts, and quote cards.
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-black/65 md:text-lg">
                  Paste an RSS feed, pick an episode, and let Speechmatics plus Kimi build a structured listening workspace.
                </p>

                <form className="mt-7 rounded-3xl border border-black/10 bg-white p-3 shadow-sm" onSubmit={loadFeed}>
                  <label className="block">
                    <span className="section-label px-2 text-black/55">RSS feed URL</span>
                    <input
                      value={feedUrl}
                      onChange={(event) => setFeedUrl(event.target.value)}
                      className="mt-2 h-14 w-full rounded-2xl border border-black/10 bg-[var(--surface)] px-4 text-sm text-black outline-none transition-colors focus:border-black md:text-base"
                      placeholder="https://feeds.transistor.fm/acquired"
                    />
                  </label>
                  <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]">
                    <Button type="submit" disabled={stage === "loading-feed"} className="h-14 rounded-2xl justify-between bg-black px-5 text-white">
                      {stage === "loading-feed" ? "Loading episodes" : "Load latest 5 episodes"}
                      {stage === "loading-feed" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
                    </Button>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_FEEDS.map((feedOption) => (
                        <button
                          key={feedOption.label}
                          type="button"
                          className="section-label min-h-11 rounded-full border border-black/10 bg-[var(--panel)] px-4 py-3 text-black/70 hover:border-black hover:bg-white"
                          onClick={() => setFeedUrl(feedOption.url)}
                        >
                          {feedOption.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {error && !selectedEpisode ? (
                    <div className="mt-3 flex items-start gap-3 rounded-2xl border border-red-900/20 bg-red-50 px-4 py-3 text-sm leading-5 text-red-950">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  ) : null}
                </form>
              </div>

              <div className="hidden border-l border-black/10 bg-black p-3 2xl:block">
                <div className="relative h-full min-h-[560px] overflow-hidden rounded-[28px] bg-black">
                  <img src="/generated/hero-media-collage.png" alt="" className="h-full w-full object-cover opacity-95" />
                  <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-white/92 p-4 shadow-xl backdrop-blur">
                    <div className="section-label text-black/50">Output set</div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {["Chapters", "Transcript", "Cards"].map((item) => (
                        <div key={item} className="rounded-2xl bg-[var(--surface)] px-3 py-2 text-center text-xs font-black text-black">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ProcessingPanel
            stage={stage}
            progress={progress}
            elapsedSec={elapsedSec}
            estimated={estimated}
            selectedEpisode={selectedEpisode}
            jobId={jobId}
            error={selectedEpisode ? error : null}
          />
        </section>

        <section id="episodes" className="surface-panel p-4 md:p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>Episode picker</SectionLabel>
              <h2 className="mt-2 text-4xl font-black leading-tight text-black md:text-6xl">
                {feed ? feed.podcastTitle : "Load a feed to select an episode."}
              </h2>
            </div>
            <Badge className="rounded-full bg-black px-4 py-2 text-white">{feed?.episodes.length ?? 0} episodes</Badge>
          </div>

          {feed ? (
            <div className="mt-5 grid gap-3">
              {feed.episodes.map((episode, index) => {
              const isActive = selectedEpisode?.id === episode.id;
              const disabled = stage === "transcribing" || stage === "structuring";
              return (
                <article key={episode.id} className="grid grid-cols-[84px_minmax(0,1fr)] gap-4 rounded-3xl border border-black/10 bg-white p-3 md:grid-cols-[116px_1fr_auto] md:items-center">
                  <img src={TEXTURES[index % TEXTURES.length]} alt="" className="aspect-square w-[84px] rounded-2xl object-cover md:w-[116px]" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="section-label text-black/50">Episode {String(index + 1).padStart(2, "0")}</span>
                      {isActive ? <Badge className="rounded-full bg-[var(--accent-yellow)] text-black">Selected</Badge> : null}
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-2xl font-black leading-tight text-black">{episode.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-black/55">
                      <span>{formatDate(episode.publishedAt)}</span>
                      <span>/</span>
                      <span>{formatDuration(episode.durationSec)}</span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    className="col-span-2 h-12 rounded-2xl justify-between md:col-span-1 md:w-[220px]"
                    disabled={disabled}
                    onClick={() => startEpisode(episode)}
                  >
                    {disabled && isActive ? "Processing" : "Transcribe + structure"}
                    {disabled && isActive ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic2 className="h-4 w-4" />}
                  </Button>
                </article>
              );
              })}
            </div>
          ) : (
            <EmptyEpisodes />
          )}
        </section>

        <section id="workspace" className="surface-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 p-4 md:p-5">
            <div>
              <SectionLabel>Workspace</SectionLabel>
              <h2 className="mt-2 max-w-3xl text-3xl font-black leading-tight text-black md:text-5xl">
                {selectedEpisode?.title ?? "No episode selected"}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <Stat label="Chapters" value={String(structured?.chapters.length ?? 0).padStart(2, "0")} />
              <Stat label="Speakers" value={String(speakers.length).padStart(2, "0")} />
              <Stat label="Quotes" value={String(structured?.quotes.length ?? 0).padStart(2, "0")} />
              <Stat label="Words" value={String(transcript?.words.length ?? 0)} />
            </div>
          </div>

          {!transcript ? (
            <div className="grid min-h-[420px] place-items-center p-5 md:p-10">
              <div className="max-w-2xl text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--accent)] text-black">
                  <WandSparkles className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-4xl font-black leading-tight text-black md:text-6xl">Choose an episode to build the workspace.</h3>
                <p className="mt-4 text-base leading-7 text-black/62">
                  Chapters, speaker-labelled transcript, and quote cards will appear here after transcription and structuring.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_360px]">
              <aside className="border-b border-black/10 bg-[var(--panel)] p-3 lg:border-b-0 lg:border-r">
                <SectionLabel>Chapters</SectionLabel>
                <div className="mt-3 space-y-2">
                  {(structured?.chapters ?? []).map((chapter, index) => (
                    <button
                      key={`${chapter.startSec}-${chapter.title}`}
                      type="button"
                      className="w-full rounded-2xl border border-black/10 p-4 text-left hover:border-black"
                      style={{ background: index === activeChapterIndex ? CHAPTER_TONES[index % CHAPTER_TONES.length] : "white" }}
                      onClick={() => jumpToChapter(chapter, index)}
                    >
                      <div className="section-label text-black/55">
                        {formatTimestamp(chapter.startSec)} - {formatTimestamp(chapter.endSec)}
                      </div>
                      <div className="mt-2 text-xl font-black leading-tight">{chapter.title}</div>
                      <p className="mt-2 line-clamp-3 text-xs leading-5 text-black/62">{chapter.summary}</p>
                    </button>
                  ))}
                </div>
              </aside>

              <section className="max-h-[840px] min-h-[620px] overflow-auto bg-white">
                <div className="sticky top-0 z-10 border-b border-black/10 bg-white/90 p-4 backdrop-blur">
                  <SectionLabel>{activeChapter ? activeChapter.title : "Full transcript"}</SectionLabel>
                </div>
                <div className="space-y-2 p-3">
                  {turns.map((turn) => {
                    const highlighted = activeChapter ? turn.startSec >= activeChapter.startSec && turn.startSec <= activeChapter.endSec : false;
                    return (
                      <div
                        key={turn.id}
                        id={turn.id}
                        className="grid gap-3 rounded-2xl border border-black/10 px-4 py-4 text-sm leading-6 md:grid-cols-[160px_1fr]"
                        style={{ background: highlighted ? "var(--accent-soft)" : "var(--surface)" }}
                      >
                        <div>
                          <div className="font-black text-black">{speakerLabel(turn.speaker)}</div>
                          <div className="section-label mt-1 flex items-center gap-1 text-black/50">
                            <Clock3 className="h-3 w-3" /> {formatTimestamp(turn.startSec)}
                          </div>
                        </div>
                        <p className="text-black/76">{turn.text}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <aside className="border-t border-black/10 bg-[var(--panel)] p-3 xl:border-l xl:border-t-0">
                <SectionLabel>Quote cards</SectionLabel>
                <div className="mt-3 space-y-3">
                  {(structured?.quotes ?? []).map((quote, index) => {
                    const labelledQuote = { ...quote, speaker: speakerLabel(quote.speaker) };
                    return (
                      <article key={`${quote.timestampSec}-${quote.text}`} className="overflow-hidden rounded-2xl border border-black/10 bg-white">
                        <img alt={`Quote card ${index + 1}`} src={quoteImageUrl(labelledQuote, podcastTitle)} className="aspect-[1200/630] w-full object-cover" />
                        <div className="p-4">
                          <div className="flex items-center justify-between gap-3">
                            <Badge variant="secondary" className="rounded-full bg-[var(--accent-yellow)] text-black">
                              <Quote className="h-3 w-3" /> {formatTimestamp(quote.timestampSec)}
                            </Badge>
                            <span className="section-label text-black/50">{labelledQuote.speaker}</span>
                          </div>
                          <p className="mt-4 text-xl font-black leading-tight">"{quote.text}"</p>
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <Button nativeButton={false} render={<a href={quoteImageUrl(labelledQuote, podcastTitle, true)} download />} variant="outline" className="h-11 rounded-2xl justify-between">
                              PNG <Download className="h-4 w-4" />
                            </Button>
                            <Button nativeButton={false} render={<a href={tweetUrl(labelledQuote, podcastTitle)} target="_blank" rel="noreferrer" />} variant="outline" className="h-11 rounded-2xl justify-between">
                              Tweet <ExternalLink className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </aside>
            </div>
          )}
        </section>

        <section className="grid gap-5 rounded-3xl bg-black p-5 text-white md:grid-cols-[1fr_320px] md:p-7">
          <div>
            <div className="section-label text-white/50">Built by Anil</div>
            <h2 className="mt-3 max-w-4xl text-4xl font-black leading-tight md:text-6xl">Want this wired into your podcast pipeline?</h2>
          </div>
          <div className="flex flex-col justify-between gap-5">
            <p className="text-sm leading-6 text-white/65">Turn long-form audio into chapters, transcript search, clips, and quote-card assets for every episode.</p>
            <Button nativeButton={false} render={<a href="https://anilpervaiz.com/contact" target="_blank" rel="noreferrer" />} className="h-12 rounded-full bg-[var(--accent)] text-black hover:bg-[var(--accent-hover)]">
              Brief me <Sparkles className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
