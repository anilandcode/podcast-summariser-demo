# Podcast Summariser Demo

Paste a podcast RSS feed, load the latest episodes, transcribe one with
Speechmatics Batch, then use Kimi through Featherless to generate chapters and
shareable quote-card PNGs.

This app is a fork of DotChat, but the original document workflow has been
replaced with a media workflow and a Material 3 Expressive front page:

1. `POST /api/feed` parses RSS and returns the latest 5 playable episodes.
2. `POST /api/transcribe` submits an episode audio URL to Speechmatics.
3. `GET /api/transcribe/[jobId]` polls the job and normalizes `json-v2` words.
4. `POST /api/structure` calls Featherless Kimi JSON mode for chapters/quotes.
5. `GET /api/og/quote` renders a 1200 x 630 quote-card PNG.

## Stack

- Next.js 16 App Router
- React 19
- Tailwind v4
- Material 3 Expressive-inspired interface system
- Speechmatics Batch API with speaker diarization
- `openai` npm package pointed at Featherless
- `moonshotai/Kimi-K2-Instruct`
- `fast-xml-parser`
- `@vercel/og`

## Design Assets

Generated bitmap assets live in `public/generated/`:

- `hero-media-collage.png`
- `episode-texture-01.png` through `episode-texture-06.png`
- `quote-card-texture.png`

These are decorative; critical labels and actions are rendered in HTML or OG
markup.

## Environment

Set these in Vercel:

```bash
SPEECHMATICS_API_KEY=
SPEECHMATICS_BASE_URL=https://asr.api.speechmatics.com/v2
FEATHERLESS_API_KEY=
FEATHERLESS_BASE_URL=https://api.featherless.ai/v1
FEATHERLESS_MODEL=moonshotai/Kimi-K2-Instruct
```

The current build keeps transcripts in browser memory for demo safety. Supabase
can be reintroduced later for persistence if needed.

## Local Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

Without API keys, feed loading and quote-card rendering still work. Protected
routes return a clear missing-env error when transcription or structuring is
started.

## Smoke Test

- Paste `https://feeds.transistor.fm/acquired`; five episodes should load.
- Pick an episode; the UI should show `Transcribing...` and a progress estimate.
- When transcription finishes, the workspace should show 3-8 chapters.
- Transcript speaker labels should display Host/Guest-style aliases over the
  Speechmatics speaker IDs.
- Three quote cards should render.
- `PNG` should download a real 1200 x 630 image with `anilpervaiz.com`
  watermark.
