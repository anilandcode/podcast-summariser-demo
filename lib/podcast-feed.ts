import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import type { Episode, FeedResponse } from "@/lib/types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
  parseTagValue: false,
});

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (Array.isArray(value)) return value;
  return value == null ? [] : [value];
}

function textValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (value && typeof value === "object" && "#text" in value) return textValue((value as { "#text": unknown })["#text"]);
  return "";
}

function stripHtml(value: string) {
  return value
    .replace(/<!\[CDATA\[/g, "")
    .replace(/\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function attr(value: unknown, name: string): string {
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  return textValue(record[`@_${name}`] ?? record[name]);
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    const text = textValue(value);
    if (text) return text;
  }
  return "";
}

export function parseDurationSec(value: unknown): number | null {
  const raw = textValue(value);
  if (!raw) return null;

  if (/^\d+$/.test(raw)) return Number(raw);

  const parts = raw.split(":").map((part) => Number(part));
  if (parts.some((part) => Number.isNaN(part))) return null;

  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return null;
}

function parseDate(value: unknown): string | null {
  const raw = textValue(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function idForEpisode(title: string, audioUrl: string, publishedAt: string | null) {
  return createHash("sha1").update(`${title}:${audioUrl}:${publishedAt ?? ""}`).digest("hex").slice(0, 16);
}

function findAudioUrl(item: Record<string, unknown>) {
  const enclosure = asArray(item.enclosure)[0];
  const mediaContent = asArray(item["media:content"])[0];
  const mediaUrl = attr(mediaContent, "url");
  const enclosureUrl = attr(enclosure, "url");
  const link = firstString(item.link);

  if (enclosureUrl) return enclosureUrl;
  if (mediaUrl) return mediaUrl;
  if (/\.(mp3|m4a|aac|wav|ogg|mpeg|mp4|flac)(\?|#|$)/i.test(link)) return link;
  return "";
}

function feedImage(channel: Record<string, unknown>) {
  const image = channel.image as Record<string, unknown> | undefined;
  return firstString(attr(channel["itunes:image"], "href"), image?.url);
}

export function parsePodcastFeed(xml: string): FeedResponse {
  const parsed = parser.parse(xml) as Record<string, unknown>;
  const channel = ((parsed.rss as Record<string, unknown> | undefined)?.channel ??
    (parsed.feed as Record<string, unknown> | undefined)) as Record<string, unknown> | undefined;

  if (!channel) throw new Error("This does not look like a podcast RSS feed.");

  const rawItems = asArray(channel.item ?? channel.entry);
  const podcastTitle = firstString(channel.title, parsed.title) || "Podcast";
  const podcastImage = feedImage(channel) || null;

  const episodes: Episode[] = rawItems
    .map((raw) => raw as Record<string, unknown>)
    .map((item) => {
      const audioUrl = findAudioUrl(item);
      const title = stripHtml(firstString(item.title) || "Untitled episode");
      const publishedAt = parseDate(item.pubDate ?? item.published ?? item.updated);

      return {
        id: idForEpisode(title, audioUrl, publishedAt),
        title,
        audioUrl,
        durationSec: parseDurationSec(item["itunes:duration"] ?? item.duration),
        publishedAt,
        description: stripHtml(firstString(item["itunes:summary"], item.description, item.summary)).slice(0, 280),
      };
    })
    .filter((episode) => episode.audioUrl)
    .slice(0, 5);

  if (!episodes.length) throw new Error("No playable audio episodes were found in this feed.");

  return { podcastTitle: stripHtml(podcastTitle), podcastImage, episodes };
}
