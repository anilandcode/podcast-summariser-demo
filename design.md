# Podcast Summariser Design Notes

## Direction

The product is a dense media workspace, not a marketing landing page. The first
viewport combines the product promise with the working RSS input so the demo is
usable immediately.

## Layout

- Framed full-page shell with a sticky header.
- Hero/feed input in the first viewport.
- Episode picker as a five-column scan surface.
- Workspace as three columns: chapters, transcript, quote cards.
- Mobile stacks each major column in source order.

## Visual System

- Neutral off-white surfaces with black structural borders.
- Primary accent: `#ff5a3c`.
- Supporting accents: cyan and green for contrast only.
- Square controls and cards, matching the inherited DotChat geometry.
- Geist-like mono interface tone via Space Mono and serif display headings.
- Letter spacing is kept at `0`.

## Interaction

- Feed chips prefill the RSS input.
- Episode actions start the full transcription and structuring pipeline.
- Chapter clicks highlight and scroll the transcript.
- Quote cards use the same `/api/og/quote` route for preview and download.
