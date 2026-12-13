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

## Where the tokens lose, and why it matters

`app/tokens.css` binds our component tokens (`--bg`, `--surface`, `--dim`, …) to the derived
`--app-*` values. Two things can beat a plain `:root` there, so both are handled explicitly:

1. **Bundler order.** `globals.css` declares the same properties on `:root`, and Next emits it
   after `tokens.css` in the merged stylesheet. Equal specificity plus later order means globals
   wins, so `tokens.css` uses `html:root` (0,1,1) and re-declares the light mapping under
   `html[data-base='light']`.
2. **Inline theme tokens.** `applyTheme` used to write a full palette as an inline `style` on
   `<html>`, which no stylesheet can override. Themes now carry an accent and a base only, so
   there is one palette and it lives in the token sheet.

With both fixed, `getComputedStyle(document.documentElement)` reports the derived values
(`--bg: #09090a`, `--dim: #b6b6b8`, `--surface: color-mix(#121213 88%, transparent)`); before
them it silently reported the pre-parity fallbacks (`#0b0c0f`, `#a2a9b6`).

## Text ramp, measured against the surfaces it renders on

Secondary and tertiary copy was raised off the literal reference greys, which sat at 4.1–4.4:1 and
2.6–3.0:1 on these surfaces. Ratios below are sampled from rendered pixels (`uishtools/contrast-live.mjs`
crops each element, takes the modal background colour, then computes WCAG contrast against the
computed text colour), so they include the scene glow behind translucent panels.

Dark:

| Token | Value | Surfaces | Measured |
| --- | --- | --- | --- |
| `--app-fg` | `#ebebec` | bg/panel/card/popover | 15.4–12.7:1 |
| `--app-fg-muted-1` (secondary) | `#b6b6b8` | same | 9.8–7.9:1 |
| `--app-fg-muted-2` (tertiary) | `#96969a` | same | 6.8–5.4:1 |
| `--app-fg-muted-3` (quaternary) | `#7b7b7f` | same | 4.7–3.8:1 |

Light: `#5f5f62` secondary (5.7–6.4:1), `#6a6a6e` tertiary (4.8:1 on `#f2f2f4`), `#8a8a8e`
quaternary (3.1:1).

Status and accent text get their own tints, because the fill colours are tuned for dots and bars,
not for reading: `--app-accent-text #8494ff`, `--app-success-text #3fbf4a`, `--app-warning-text
#e5c94f`, `--app-destructive-text #f2776f`, with dark variants `#3348bd` / `#146c2e` / `#8a5c00` /
`#b03029` in light. Fills keep Capy's `#5871ef` / `#00a20a` / `#eccd40` / `#c7332f`.

Sampled on the running build, dark then light (element: worst surface it sits on):

| Element | Dark | Light |
| --- | --- | --- |
| rail thread secondary line | 6.12:1 | 4.88:1 |
| rail thread timestamp | 6.11:1 | 4.84:1 |
| section count | 5.10:1 | 4.84:1 |
| status idle | 9.33:1 | 6.26:1 |
| status failed | 6.84:1 | 6.30:1 |
| page subtitle | 7.47:1 | 5.88:1 |
| stat card label / foot | 6.46:1 | 5.16:1 |
| transcript message meta | 6.30:1 | 4.57:1 |
| tool row summary | 6.45:1 | 5.16:1 |
| inspector key | 5.88:1 | 4.79:1 |
| composer hint | 6.02:1 | 5.39:1 |

Nothing measured below 4.57:1, and every status is legible from its colour alone — the dot is
reinforcement, not the signal.

## The scene behind the glass

The reference keeps a soft scenic blur behind translucent panels. Ours is `body::before`: five
radial washes plus an accent glow, blurred 56 px and scaled, painted once on a fixed layer;
`body::after` adds a vignette at 12% instead of the earlier 28%. `.centre` carries a 30% veil so
prose keeps its contrast, and panels are translucent (`--surface` at 88%, `--surface-2` at 92%)
rather than opaque. No per-message filter anywhere.

Cost, measured on the 5,000-message thread with the scene toggled on the same build:
scroll avg 16.88 ms with the scene vs 17.09 ms without (p95 20.7 vs 19.7 ms), i.e. inside the
run-to-run noise — the fixed layer is composited once and never re-blurred while the transcript
scrolls.
