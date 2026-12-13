# Design tokens — measured from the Capy web app

Source of truth for the client's spacing, type, colour and motion. Every value here is a
measurement, not an import: no Capy CSS, font file or asset is vendored into this repo.

## How each group was obtained

| Group | Method |
| --- | --- |
| Colour, radius, font families, type sizes, weights, durations, easings | Read from the public stylesheet bundles the app ships (`/assets/styles-*.css`, `/assets/index-*.css`) served to anonymous visitors, then converted to sRGB. |
| Theme surfaces (bg / panel / card / popover) | The `.dark` and `:root` theme blocks in the same bundle. |
| Shell metrics (rail width, tab strip, composer, message measure, row heights) | Pixel-measured on `capy-desktop.png` (1742×1076) with the window width normalised to 1440 CSS px (scale 1.21). |
| Type in use (14 px body, 22 px page title, 21 px line height) | Computed styles from the live sign-in route `https://capy.ai/threads`. |
| Signed-in shell (rail sections, tab strip, message cards, composer) | **Screenshot only** — the app is behind Clerk sign-in, so the rail, tabs and composer were measured from `capy-desktop.png`, not captured live. |

Live capture was possible for: page background, panel colour, base font stack, body type
size and line height, heading size, and the full token tables in the CSS bundle. Everything
about the authenticated layout (rail widths, tab strip height, composer height, row heights)
is derived from the reference screenshot.

## Type

| Token | Value | Notes |
| --- | --- | --- |
| `--font-ui` | `"Inter", ui-sans-serif, system-ui, …` | The app sets `--font-inter: "Inter", "Inter Fallback", ui-sans-serif, system-ui, sans-serif`. We use the same stack, not the font file. |
| `--font-code` | `"Geist Mono", ui-monospace, "SF Mono", …` | App uses Geist Mono for code (`--font-mono`). |
| `--text-2xs` … `--text-3xl` | 11 / 12 / 13 / 14 / 16 / 18 / 22 / 26 | App's responsive scale is 12/13/14/18/22 in compact density, 14/15/16/20/24 in comfortable. Body is 14, chat text 15 by default (`--chat-font-size: 15`). |
| Weights | 400 / **500** / **560** / 700 | The app uses 560 for semibold — slightly heavier than the usual 600. |
| Line heights | 1.25 / 1.35 / **1.5** / 1.6 | Body copy is 1.5 (21 px at 14 px), measured live. |

## Colour

Dark (default). Converted from `oklch()`:

| Token | Value | Derived from |
| --- | --- | --- |
| bg | `#09090a` | `oklch(14.03% .0022 286.1)` |
| panel | `#121213` | `oklch(18.26% .002 286.2)` |
| card | `#1a1a1b` | `oklch(21.82% .0019 286.2)` |
| card hover | `#1f1f20` | `oklch(23.97% .0019 286.3)` |
| popover | `#222223` | `oklch(25.24% .0019 286.3)` |
| text | `#ebebec` | `oklch(94.04% .0013 286.4)` |
| muted 1 / 2 / 3 | `#a3a3a4` / `#7a7a7b` / `#5d5d5e` | text mixed 68% / ~50% / ~37% over bg |
| border 1 / 2 / 3 | white 8% / 12% / 16% | `--border-1..3` |
| accent | `#5871ef` | app `--primary` (blue), presence gradient `#7d97ff → #3b5cf0` |
| success / warning / destructive / info | `#00a20a` / `#eccd40` / `#c7332f` / `#0081f1` | `--success`, `--warning`, `--destructive`, `--info` |

Light theme: bg `#f2f2f4`, panel `#fafafb`, card `#ffffff`, text `#1e1e20`, borders black
8/11/15%.

## Radius, motion, spacing

- Radii: 3 / 4 / 6 / 8 / 12 px (`--radius-sm` 3px, `--radius` 6px, `--radius-lg` 8px in the app).
- Motion: `--duration-fast: .15s`, `--ease-out: cubic-bezier(0, 0, .2, 1)`. The app also ships a
  `skeleton-pulse` at `2.4s ease-in-out infinite`, which we match at 1.4s for a slightly
  snappier feel.
- Spacing: 8 px rhythm with 4 px half-steps. The app's sidebar tokens use 4 px gaps inside
  sections, 12 px between sections and a 28 px section header — our rail follows that.

## Shell metrics (from `capy-desktop.png`, scale 1.21)

| Band | Image px | CSS px | Our token |
| --- | --- | --- | --- |
| Left rail width | 290 | 240 | `--shell-rail: 240px` |
| Tab strip height | ~48 | 40 | `--shell-tabs: 40px` |
| Composer field | ~68 | 56 | `--shell-composer: 56px` |
| Row height (thread list) | ~36 | 30 | `--shell-row: 30px` |
| Message measure | ~990 | 820 | `--shell-measure: 820px` |
| Chat text | ~19 | 15–16 | `--fs-md: 15px` |
