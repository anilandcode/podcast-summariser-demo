# Podcast Summariser Design System

## Intent

Build a practical podcast workspace with a confident media-product feel. The
reference image informs the palette, square artwork, rounded controls, and bold
type, but the page should remain a clear working tool: RSS input first, episode
choice second, processing state third, workspace output last.

## Design Principles

- Tool-first: every first-viewport element must help load, select, or process an
  episode.
- Expressive, not noisy: use strong accent color and generated artwork as
  hierarchy cues, never as a substitute for clear layout.
- Familiar controls: inputs, buttons, links, status badges, and download actions
  must read as standard interactive UI.
- Responsive containment: panels stack and reflow; text must not shrink into
  unreadable or overlapping layouts.
- Motion only for state: spinner/progress movement is allowed for loading and
  processing feedback.

## Palette

- Background: `#f3f3ee`
- Ink: `#070707`
- Panel: `#e7e7df`
- Surface: `#ffffff`
- Coral: `#ff5538`
- Green: `#187c36`
- Purple: `#aa66f5`
- Yellow: `#f4fb48`
- Blue: `#b9c8ff`
- Cream: `#fff4d8`

Use bright colors as accents and status support. Long text should sit on white
or pale panel surfaces with black text.

## Typography

- Primary UI: system sans-serif, heavy weights for headings and media-card
  titles.
- Labels: Space Mono, uppercase, short, 11px, letter spacing `0`.
- No negative letter spacing and no viewport-scaled font sizes.

## Components

- Header: compact sticky bar with product identity and direct navigation.
- Hero/workflow: two-column desktop layout with RSS form, quick feed chips, and
  processing status visible immediately.
- Generated artwork: use `hero-media-collage.png` as a restrained preview panel
  and `episode-texture-01..06.png` as episode thumbnails.
- Episode picker: list-style media rows on desktop, single-column cards on
  mobile, with clear disabled processing states.
- Processing panel: status badge, progress bar, active step rows, job id, and
  styled error block.
- Workspace: chapters, transcript, and quote cards remain the dominant
  production output once data is available.
- OG quote cards: keep `1200 x 630`, bold black typography, generated texture,
  accent shapes, Anil watermark, and download attachment support.

## Responsive Rules

- Desktop: hero input and processing panel sit side-by-side; episode rows use
  thumbnail, content, and action columns.
- Tablet: panels stack with generous gaps and no horizontal scroll.
- Mobile: single-column flow, 44px minimum interactive targets, line-clamped
  titles, and solid backgrounds behind all body text.

## Accessibility

- Use real buttons and anchors for every action.
- Focus rings are black, visible, and offset from the control.
- Loading and error states are textual, not color-only.
- Decorative generated images use empty alt text.
- Quote-card previews have descriptive alt text.

## QA Checklist

- `/` renders without console errors.
- Acquired feed loads five episodes.
- Episode rows are clickable and disable correctly during processing.
- Missing `SPEECHMATICS_API_KEY` and `FEATHERLESS_API_KEY` errors are visible
  and styled in the workflow area.
- `/api/og/quote?...&download=1` returns `image/png`, `1200 x 630`, and
  `Content-Disposition: attachment`.
- 375px, 768px, and 1280px widths show no overlapping text or controls.
- `pnpm build` and `graphify update .` pass before commit.
