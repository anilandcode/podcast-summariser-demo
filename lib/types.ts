export type Episode = {
  id: string;
  title: string;
  audioUrl: string;
  durationSec: number | null;
  publishedAt: string | null;
  description?: string;
};

export type FeedResponse = {
  podcastTitle: string;
  podcastImage?: string | null;
  episodes: Episode[];
};

export type TranscriptWord = {
  text: string;
  start_time: number;
  end_time: number;
  speaker: string;
};

export type Transcript = {
  words: TranscriptWord[];
  durationSec: number | null;
};

export type Chapter = {
  startSec: number;
  endSec: number;
  title: string;
  summary: string;
};

export type Quote = {
  speaker: string;
  text: string;
  timestampSec: number;
};

export type StructuredEpisode = {
  chapters: Chapter[];
  quotes: Quote[];
};
