# Podcast Summariser Design System

## Intent

Material 3 Expressive podcast studio: working tool first, playful media object
second. The interface should feel like a wall of modern phone music apps and
album cards: grey stage, thick black type, colorful modules, abstract records,
large controls, and clear user actions.

## Material 3 Expressive Rules

- Use color, shape, size, containment, and motion to create hierarchy.
- Keep familiar interaction patterns: form fields look editable, buttons look
  tappable, status states remain explicit.
- Prefer large high-contrast primary actions for the next workflow step.
- Use responsive containment: modules reflow, not shrink into unreadable cards.
- Motion should clarify state changes only; no decorative motion that competes
  with the tool.

## Palette

- Stage: `#b7b8b2`
- Ink: `#050505`
- Paper: `#eeefe8`
- Muted panel: `#d8d9d2`
- Coral: `#ff5538`
- Green: `#187c36`
- Purple: `#b866ff`
- Yellow: `#f4fb48`
- Blue: `#9eb0ff`
- Cream: `#fff0d2`

Use black on bright fills whenever possible. Text contrast must remain readable
on every generated texture.

## Typography

- Display: bold sans-serif feeling via `font-sans`, large, compact, no negative
  letter spacing.
- Supporting UI: Space Mono, uppercase only for short labels.
- Avoid serif hero styling; the reference is blunt, modern, and app-like.

## Shape & Components

- App shell: rounded 28-40px modules on the grey stage.
- Phone frames: rounded black outer frame, pale inner screen, dynamic island.
- Episode cards: square or near-square media tiles with generated textures.
- Primary action: oversized black or coral button with icon.
- Progress: media-player style timeline, ticks, large pause/play controls.
- Workspace: three responsive containers for chapters, transcript, quote cards.

## Generated Assets

- `public/generated/hero-media-collage.png`: abstract hero collage, no readable
  text.
- `public/generated/episode-texture-01..06.png`: episode tile textures.
- `public/generated/quote-card-texture.png`: quote-card and OG texture.

Generated assets are decorative. Critical text must be rendered in HTML or OG
markup for accessibility and reliability.

## Responsive Behavior

- Desktop: first viewport uses a 12-column studio with hero/tool and visual
  preview side-by-side.
- Tablet: modules stack in two-column bands; episode cards become a horizontal
  scroll row if needed.
- Mobile: single-column flow with the RSS tool first, then visual preview,
  episodes, status, and workspace. Buttons stay at least 48px high.

## Accessibility

- All controls use real buttons/links.
- Focus ring is visible and high contrast.
- Do not place body text over busy generated images without a solid overlay.
- Loading and error states must be textual, not color-only.
- Keep text inside cards from clipping by using responsive line limits and
  minimum card heights.

## QA Checklist

- `/` renders without console errors.
- Acquired feed loads five episodes.
- Missing API keys show clear styled errors.
- Quote PNG downloads at 1200 x 630 with attachment headers.
- No visible overlap at 375px, 768px, and desktop widths.
- `pnpm build` and `graphify update .` pass before commit.
