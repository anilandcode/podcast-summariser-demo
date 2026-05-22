"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  CheckCircle2,
  Clock3,
  Disc3,
  Download,
  ExternalLink,
  ListMusic,
  Loader2,
  Mic2,
  Pause,
  Play,
  Podcast,
  Quote,
  Radio,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Chapter, Episode, FeedResponse, Quote as QuoteType, StructuredEpisode, Transcript } from "@/lib/types";

const QUICK_FEEDS = [
  { label: "Acquired", url: "https://feeds.transistor.fm/acquired", tone: "var(--accent-yellow)" },
  { label: "Lex Fridman", url: "https://lexfridman.com/feed/podcast/", tone: "var(--accent-blue)" },
  { label: "My First Million", url: "https://feeds.megaphone.fm/HSW2650899714", tone: "var(--accent-tertiary)" },
];

const TEXTURES = [
  "/generated/episode-texture-01.png",
  "/generated/episode-texture-02.png",
  "/generated/episode-texture-03.png",
  "/generated/episode-texture-04.png",
  "/generated/episode-texture-05.png",
  "/generated/episode-texture-06.png",
];

const TILE_TONES = [
  "var(--accent)",
  "var(--accent-secondary)",
  "var(--accent-tertiary)",
  "var(--accent-yellow)",
  "var(--accent-blue)",
  "var(--cream)",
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

function stageLabel(stage: Stage) {
  if (stage === "loading-feed") return "Loading feed";
  if (stage === "transcribing") return "Transcribing";
  if (stage === "structuring") return "Structuring";
  if (stage === "ready") return "Ready";
  if (stage === "error") return "Needs attention";
  return "Ready for RSS";
}

function SectionLabel({ children, dark = false }: { children: string; dark?: boolean }) {
  return <div className={`editorial-label ${dark ? "text-black/70" : "text-[var(--muted)]"}`}>{children}</div>;
}

function MetricPill({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-[24px] border border-black/15 px-4 py-3" style={{ background: tone }}>
      <div className="editorial-label text-black/65">{label}</div>
      <div className="studio-title mt-1 text-[26px] leading-none text-black">{value}</div>
    </div>
  );
}

function ProgressStudio({
  stage,
  progress,
  elapsedSec,
  estimated,
  selectedEpisode,
  jobId,
}: {
  stage: Stage;
  progress: number;
  elapsedSec: number;
  estimated: number;
  selectedEpisode: Episode | null;
  jobId: string | null;
}) {
  const isMoving = stage === "loading-feed" || stage === "transcribing" || stage === "structuring";
  const Icon = isMoving ? Pause : Play;

  return (
    <div className="rounded-[34px] border border-black/15 bg-[var(--surface)] p-4 shadow-[0_14px_32px_rgba(0,0,0,0.16)] md:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <SectionLabel>Media engine</SectionLabel>
          <div className="studio-title mt-2 text-[30px] leading-[0.92] md:text-[38px]">
            {selectedEpisode ? selectedEpisode.title : "Load, transcribe, structure."}
          </div>
        </div>
        <Badge variant={stage === "error" ? "destructive" : stage === "ready" ? "default" : "secondary"}>
          {stageLabel(stage)}
        </Badge>
      </div>

      <div className="mt-6 flex items-end justify-between gap-4 text-[12px] text-[var(--muted)]">
        <span>{formatTimestamp(elapsedSec)}</span>
        <span>{stage === "transcribing" ? `~${Math.ceil(estimated / 60)} min estimate` : "Speechmatics + Kimi"}</span>
      </div>
      <div className="timeline-ticks mt-2 h-12 rounded-[18px] border border-black/10 bg-[var(--panel)]">
        <div className="h-full rounded-[18px] bg-black/80 transition-all" style={{ width: `${Math.max(4, progress)}%` }} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <button type="button" className="flex h-20 items-center justify-center rounded-[22px] bg-[var(--panel)] text-black">
          <SkipBack className="h-8 w-8" />
        </button>
        <button type="button" className="flex h-20 items-center justify-center rounded-[22px] bg-[var(--accent)] text-black">
          <Icon className="h-8 w-8" />
        </button>
        <button type="button" className="flex h-20 items-center justify-center rounded-[22px] bg-[var(--panel)] text-black">
          <SkipForward className="h-8 w-8" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-[12px] text-[var(--muted)]">
        <span className="rounded-full bg-black px-3 py-1 text-white">Browser memory demo</span>
        {jobId ? <span className="rounded-full bg-[var(--accent-yellow)] px-3 py-1 text-black">Job {jobId}</span> : null}
      </div>
    </div>
  );
}

function PhonePreview({ progress, stage }: { progress: number; stage: Stage }) {
  return (
    <div className="phone-frame mx-auto w-full max-w-[360px]">
      <div className="phone-screen">
        <div className="flex items-center justify-between px-5 pt-4 text-[11px] font-bold">
          <span>9:41</span>
          <div className="dynamic-island" />
          <span>RSS</span>
        </div>
        <div className="p-5">
          <div className="studio-title max-w-[220px] text-[34px] leading-[0.9]">
            Discover podcasts
          </div>
          <div className="relative mx-auto mt-6 aspect-square max-w-[240px] rounded-full bg-white/70">
            <div className="absolute inset-[22%] rounded-full bg-[var(--panel)]" />
            <div className="absolute right-[16%] top-[47%] h-4 w-4 rounded-full bg-black" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="texture-noise rounded-[20px] bg-[var(--cream)] p-3">
              <div className="studio-title text-[17px] leading-none">Quick</div>
              <div className="text-[12px] text-black/55">Chat insights</div>
              <div className="mt-12 text-[11px] text-black/55">00:42:20</div>
            </div>
            <div className="rounded-[20px] bg-[var(--panel)] p-3">
              <div className="studio-title text-[17px] leading-none">Brief</div>
              <div className="text-[12px] text-black/55">Thoughts</div>
              <div className="mt-8 flex h-16 items-center justify-center">
                <Disc3 className="h-14 w-14 text-black/35" />
              </div>
            </div>
          </div>
          <div className="mt-5 h-2 rounded-full bg-black/10">
            <div className="h-full rounded-full bg-black transition-all" style={{ width: `${Math.max(progress, stage === "idle" ? 18 : 8)}%` }} />
          </div>
        </div>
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
    <div className="studio-stage min-h-screen text-[var(--foreground)]">
      <header className="sticky top-0 z-40 border-b border-black/15 bg-[rgba(183,184,178,0.86)] px-3 py-3 backdrop-blur-xl md:px-5">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-3 rounded-full border border-black/15 bg-[var(--surface)] px-3 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.12)]">
          <a href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
              <Podcast className="h-5 w-5" />
            </span>
            <span className="studio-title truncate text-[18px] leading-none md:text-[24px]">Podcast Summariser</span>
          </a>
          <nav className="hidden items-center gap-2 md:flex">
            {["Feed", "Episodes", "Workspace"].map((item) => (
              <a key={item} href={`#${item.toLowerCase()}`} className="editorial-label rounded-full px-4 py-3.5 text-black/65 hover:bg-black hover:text-white">
                {item}
              </a>
            ))}
          </nav>
          <Button nativeButton={false} render={<a href="https://anilpervaiz.com/contact" target="_blank" rel="noreferrer" />} className="h-11 rounded-full px-5">
            Brief me <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-[1480px] px-3 py-4 md:px-5 md:py-6">
        <section id="feed" className="grid min-h-[calc(100vh-104px)] gap-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)]">
          <div className="studio-module overflow-hidden p-4 md:p-6 lg:p-8">
            <div className="grid h-full gap-5 2xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="flex min-h-[560px] flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="rounded-full bg-[var(--accent-yellow)] text-black">MEDIA</Badge>
                    <Badge variant="outline" className="rounded-full bg-white/55">Material 3 Expressive</Badge>
                  </div>
                  <h1 className="studio-title mt-6 max-w-[860px] text-[58px] leading-[0.86] sm:text-[80px] md:text-[104px] xl:text-[124px]">
                    Paste a podcast feed.
                    <span className="block text-black/35">Get share-ready clips.</span>
                  </h1>
                  <p className="mt-6 max-w-[620px] text-[16px] leading-7 text-black/68 md:text-[18px]">
                    Speechmatics transcribes with speakers. Kimi turns long episodes into chapters, transcript jumps, and quote-card PNGs.
                  </p>
                </div>

                <form className="mt-8 rounded-[32px] border border-black/15 bg-white p-3 shadow-[0_16px_36px_rgba(0,0,0,0.14)]" onSubmit={loadFeed}>
                  <label className="block">
                    <span className="editorial-label px-2 text-black/60">RSS feed URL</span>
                    <input
                      value={feedUrl}
                      onChange={(event) => setFeedUrl(event.target.value)}
                      className="mt-2 h-16 w-full rounded-[24px] border border-black/15 bg-[var(--surface)] px-5 text-[14px] text-black outline-none transition-colors focus:border-black md:text-[16px]"
                      placeholder="https://feeds.transistor.fm/acquired"
                    />
                  </label>
                  <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]">
                    <Button type="submit" disabled={stage === "loading-feed"} className="h-16 rounded-[24px] bg-black px-6 text-[14px] text-white md:text-[16px]">
                      {stage === "loading-feed" ? "Loading latest episodes" : "Load latest 5 episodes"}
                      {stage === "loading-feed" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
                    </Button>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_FEEDS.map((feedOption) => (
                        <button
                          key={feedOption.label}
                          type="button"
                          className="editorial-label min-h-12 rounded-full border border-black/15 px-4 py-3 text-black transition-transform hover:-translate-y-0.5"
                          style={{ background: feedOption.tone }}
                          onClick={() => setFeedUrl(feedOption.url)}
                        >
                          {feedOption.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {error ? (
                    <div className="mt-3 flex items-start gap-3 rounded-[22px] border border-red-950/20 bg-red-100 px-4 py-3 text-[13px] leading-5 text-red-950">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  ) : null}
                </form>
              </div>

              <div className="grid gap-4">
                <ProgressStudio stage={stage} progress={progress} elapsedSec={elapsedSec} estimated={estimated} selectedEpisode={selectedEpisode} jobId={jobId} />
                <div className="grid grid-cols-2 gap-3">
                  <MetricPill label="Episodes" value={String(feed?.episodes.length ?? 0).padStart(2, "0")} tone="var(--accent-blue)" />
                  <MetricPill label="Status" value={stage === "idle" ? "RSS" : stage === "error" ? "Fix" : "Run"} tone="var(--accent-yellow)" />
                </div>
              </div>
            </div>
          </div>

          <div className="studio-module relative min-h-[660px] overflow-hidden bg-[var(--panel)] p-4 md:p-6">
            <img
              src="/generated/hero-media-collage.png"
              alt="Abstract phone and podcast card collage"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(183,184,178,0.16),rgba(183,184,178,0.78))]" />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div className="flex items-center justify-between">
                <Badge className="rounded-full bg-black text-white">Studio Preview</Badge>
                <div className="flex gap-2">
                  <span className="h-4 w-4 rounded-full bg-[var(--accent)]" />
                  <span className="h-4 w-4 rounded-full bg-[var(--accent-yellow)]" />
                  <span className="h-4 w-4 rounded-full bg-[var(--accent-secondary)]" />
                </div>
              </div>
              <PhonePreview progress={progress} stage={stage} />
            </div>
          </div>
        </section>

        <section id="episodes" className="mt-4 rounded-[36px] border border-black/15 bg-[rgba(238,239,232,0.82)] p-3 shadow-[0_18px_50px_rgba(0,0,0,0.16)] md:p-5">
          <div className="flex flex-wrap items-end justify-between gap-4 px-1 py-3 md:px-3">
            <div>
              <SectionLabel>Episode picker</SectionLabel>
              <h2 className="studio-title mt-2 text-[42px] leading-[0.88] md:text-[74px]">
                {feed ? feed.podcastTitle : "Load a feed to pick an episode."}
              </h2>
            </div>
            <Badge className="rounded-full bg-black px-4 py-2 text-white">{feed?.episodes.length ?? 0} episodes</Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {(feed?.episodes ?? []).map((episode, index) => {
              const isActive = selectedEpisode?.id === episode.id;
              const disabled = stage === "transcribing" || stage === "structuring";
              return (
                <article
                  key={episode.id}
                  className="group overflow-hidden rounded-[32px] border border-black/15 bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)] transition-transform hover:-translate-y-1"
                >
                  <div className="relative aspect-square overflow-hidden">
                    <img src={TEXTURES[index % TEXTURES.length]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(0,0,0,0.22))]" />
                    <div className="relative z-10 flex h-full flex-col justify-between p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="studio-title text-[30px] leading-none text-black">0{index + 1}</div>
                        {isActive ? <Badge className="rounded-full bg-black text-white">Selected</Badge> : null}
                      </div>
                      <div>
                        <h3 className="studio-title line-clamp-3 text-[27px] leading-[0.9] text-black">{episode.title}</h3>
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-black/70">
                          <span className="rounded-full bg-white/65 px-3 py-1">{formatDate(episode.publishedAt)}</span>
                          <span className="rounded-full bg-white/65 px-3 py-1">{formatDuration(episode.durationSec)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-3">
                    <Button
                      type="button"
                      className="h-14 w-full rounded-[22px] justify-between"
                      disabled={disabled}
                      onClick={() => startEpisode(episode)}
                    >
                      {disabled && isActive ? "Processing" : "Transcribe + structure"}
                      {disabled && isActive ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic2 className="h-4 w-4" />}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section id="workspace" className="mt-4 overflow-hidden rounded-[36px] border border-black/15 bg-[var(--surface)] shadow-[0_18px_50px_rgba(0,0,0,0.16)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/15 p-4 md:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[22px] bg-[var(--accent)] text-black">
                <Radio className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <SectionLabel>Workspace</SectionLabel>
                <div className="studio-title mt-1 truncate text-[26px] leading-none md:text-[38px]">{selectedEpisode?.title ?? "No episode selected"}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <MetricPill label="Chapters" value={String(structured?.chapters.length ?? 0).padStart(2, "0")} tone="var(--accent-yellow)" />
              <MetricPill label="Speakers" value={String(speakers.length).padStart(2, "0")} tone="var(--accent-blue)" />
              <MetricPill label="Quotes" value={String(structured?.quotes.length ?? 0).padStart(2, "0")} tone="var(--accent-tertiary)" />
              <MetricPill label="Words" value={String(transcript?.words.length ?? 0)} tone="var(--cream)" />
            </div>
          </div>

          {!transcript ? (
            <div className="grid min-h-[520px] place-items-center p-4 md:p-8">
              <div className="grid w-full max-w-[980px] gap-4 md:grid-cols-[1fr_320px]">
                <div className="rounded-[36px] bg-[var(--panel)] p-6 md:p-8">
                  <SectionLabel>Transcript empty</SectionLabel>
                  <div className="studio-title mt-4 max-w-[620px] text-[48px] leading-[0.88] md:text-[76px]">
                    Pick an episode to build the studio.
                  </div>
                  <p className="mt-5 max-w-[560px] text-[15px] leading-7 text-black/65">
                    The demo keeps transcripts in browser memory. Add your Vercel environment variables and the full Speechmatics to Kimi workflow runs here.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Badge className="rounded-full bg-black text-white"><ListMusic className="h-3 w-3" /> Chapters</Badge>
                    <Badge className="rounded-full bg-[var(--accent-yellow)] text-black"><AudioLines className="h-3 w-3" /> Speakers</Badge>
                    <Badge className="rounded-full bg-[var(--accent-tertiary)] text-black"><WandSparkles className="h-3 w-3" /> Quotes</Badge>
                  </div>
                </div>
                <PhonePreview progress={progress} stage={stage} />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)_390px]">
              <aside className="border-b border-black/15 bg-[var(--panel)] p-3 xl:border-b-0 xl:border-r">
                <div className="rounded-[28px] bg-[var(--surface)] p-4">
                  <SectionLabel>Chapters</SectionLabel>
                  <div className="mt-3 space-y-2">
                    {(structured?.chapters ?? []).map((chapter, index) => (
                      <button
                        key={`${chapter.startSec}-${chapter.title}`}
                        type="button"
                        className="w-full rounded-[24px] border border-black/10 p-4 text-left transition-transform hover:-translate-y-0.5"
                        style={{ background: index === activeChapterIndex ? TILE_TONES[index % TILE_TONES.length] : "white" }}
                        onClick={() => jumpToChapter(chapter, index)}
                      >
                        <div className="editorial-label text-black/62">
                          {formatTimestamp(chapter.startSec)} - {formatTimestamp(chapter.endSec)}
                        </div>
                        <div className="studio-title mt-2 text-[24px] leading-[0.95]">{chapter.title}</div>
                        <p className="mt-3 line-clamp-3 text-[12px] leading-5 text-black/68">{chapter.summary}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              <section className="max-h-[900px] min-h-[640px] overflow-auto bg-white">
                <div className="sticky top-0 z-10 border-b border-black/15 bg-white/90 p-4 backdrop-blur-xl">
                  <SectionLabel>{activeChapter ? activeChapter.title : "Full transcript"}</SectionLabel>
                </div>
                <div className="space-y-2 p-3">
                  {turns.map((turn) => {
                    const highlighted = activeChapter ? turn.startSec >= activeChapter.startSec && turn.startSec <= activeChapter.endSec : false;
                    return (
                      <div
                        key={turn.id}
                        id={turn.id}
                        className="grid gap-3 rounded-[24px] border border-black/10 px-4 py-4 text-[13px] leading-6 md:grid-cols-[170px_1fr]"
                        style={{ background: highlighted ? "var(--accent-soft)" : "var(--surface)" }}
                      >
                        <div>
                          <div className="studio-title text-[18px] leading-none">{speakerLabel(turn.speaker)}</div>
                          <div className="editorial-label mt-2 flex items-center gap-1 text-black/55">
                            <Clock3 className="h-3 w-3" /> {formatTimestamp(turn.startSec)}
                          </div>
                        </div>
                        <p className="text-black/78">{turn.text}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <aside className="border-t border-black/15 bg-[var(--panel)] p-3 xl:border-l xl:border-t-0">
                <div className="rounded-[28px] bg-[var(--surface)] p-4">
                  <SectionLabel>Quote cards</SectionLabel>
                  <div className="mt-3 space-y-4">
                    {(structured?.quotes ?? []).map((quote, index) => {
                      const labelledQuote = { ...quote, speaker: speakerLabel(quote.speaker) };
                      return (
                        <article key={`${quote.timestampSec}-${quote.text}`} className="overflow-hidden rounded-[28px] border border-black/15 bg-white">
                          <img alt={`Quote card ${index + 1}`} src={quoteImageUrl(labelledQuote, podcastTitle)} className="aspect-[1200/630] w-full object-cover" />
                          <div className="p-4">
                            <div className="flex items-center justify-between gap-3">
                              <Badge variant="secondary" className="rounded-full bg-[var(--accent-yellow)] text-black">
                                <Quote className="h-3 w-3" /> {formatTimestamp(quote.timestampSec)}
                              </Badge>
                              <span className="editorial-label text-black/55">{labelledQuote.speaker}</span>
                            </div>
                            <p className="studio-title mt-4 text-[25px] leading-[0.98]">"{quote.text}"</p>
                            <div className="mt-4 grid grid-cols-2 gap-2">
                              <Button nativeButton={false} render={<a href={quoteImageUrl(labelledQuote, podcastTitle, true)} download />} variant="outline" className="h-12 rounded-[18px] justify-between">
                                PNG <Download className="h-4 w-4" />
                              </Button>
                              <Button nativeButton={false} render={<a href={tweetUrl(labelledQuote, podcastTitle)} target="_blank" rel="noreferrer" />} variant="outline" className="h-12 rounded-[18px] justify-between">
                                Tweet <ExternalLink className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </aside>
            </div>
          )}
        </section>

        <section className="mt-4 grid gap-4 rounded-[36px] border border-black/15 bg-black p-4 text-white shadow-[0_18px_50px_rgba(0,0,0,0.2)] md:grid-cols-[1fr_auto] md:p-6">
          <div>
            <SectionLabel dark>Built by Anil</SectionLabel>
            <h2 className="studio-title mt-3 max-w-[860px] text-[42px] leading-[0.9] md:text-[76px]">
              Want this wired into your podcast pipeline?
            </h2>
          </div>
          <div className="flex flex-col justify-between gap-6 md:max-w-[360px]">
            <p className="text-[14px] leading-6 text-white/68">
              Turn long-form audio into chapters, transcript search, clips, and visual quote assets for every episode.
            </p>
            <Button nativeButton={false} render={<a href="https://anilpervaiz.com/contact" target="_blank" rel="noreferrer" />} className="h-14 rounded-full bg-[var(--accent)] text-black hover:bg-[var(--accent-hover)]">
              Brief me <Sparkles className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
