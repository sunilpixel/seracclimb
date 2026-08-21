# SERAC

A single-page site for a high-altitude expedition outfitter running guided climbs
in the Himalaya. Motion is the product here, not decoration: the whole page is
directed as one continuous ascent from sea level to the summit of Everest.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

```bash
pnpm build && pnpm start   # production
```

`npm` works too — the lockfile is pnpm's, but nothing depends on the client.

## Stack

| | |
|---|---|
| Framework | Next.js 16, App Router, JavaScript (`.jsx`), `@/*` → `src/*` |
| Styling | Tailwind CSS v4 — `@import "tailwindcss"` plus an `@theme` block. No `tailwind.config.js`. Signature styling lives in `@layer components`. |
| Motion | GSAP 3.15 — ScrollTrigger, SplitText, Draggable, InertiaPlugin, Observer. All animation runs inside `useGSAP()`. |
| Smooth scroll | Lenis, driven by the GSAP ticker |
| Type | `next/font/local` with self-hosted variable `.woff2`. No network font request. |

Plugins are registered once in [`src/lib/gsap.js`](src/lib/gsap.js); every component
imports GSAP from there.

> The scaffold shipped Next **16**, not 15. Everything used here (App Router,
> `next/font/local`, `next/image`, `remotePatterns`) is identical across both, so
> it was left at 16 rather than downgrading a fresh lockfile.

## The altitude system

This is the one bold idea, and everything else on the page is deliberately quiet
around it.

[`AltitudeSystem.jsx`](src/components/AltitudeSystem.jsx) puts a single
ScrollTrigger across the whole document and writes one custom property —
`--alt`, from `0` to `1` — onto `documentElement` on every scroll frame. It is
registered with `@property` as a real `<number>` so `color-mix()` can do
arithmetic on it and so it inherits down the tree:

```css
@property --alt { syntax: "<number>"; inherits: true; initial-value: 0; }

:root {
  --accent: color-mix(in oklab, var(--color-ice), var(--color-oxygen) calc(var(--alt) * 100%));
  --glow:   color-mix(in oklab, transparent, var(--accent) calc(14% + var(--alt) * 26%));
}
```

Every warm value on the page derives from `--alt` and nothing else. Scroll down
and the accent leaves ice blue for oxygen orange — the camp markers, the eyebrow
dots, the hot words in the briefing, the CTA border, the focus rings, the text
selection. None of them are told to change; they all just reference `--accent`.

Past `0.72` the component sets `data-zone="death"` on the root. That is the death
zone, around 8000 m: grain intensity roughly doubles, the vignette deepens, and
the readout starts a slow pulse. The page gets harder to be in.

**Scroll maps to altitude through a real ascent profile, not linearly.** You gain
height fast on the approach and then grind — the last 900 m of Everest takes as
long as the first 5000. The readout interpolates through waypoints at Base Camp
and Camps I–IV, which means the readout behaves like an altimeter rather than a
percentage counter, and Camp IV lands exactly on the `0.72` threshold the accent
uses. A linear map would have put `0.72` at 6371 m, which is not the death zone.

The readout is written with direct DOM writes (`ref.textContent`) and a light
per-frame lerp. It never touches React state — it updates sixty times a second.

## Structure

Sections are labelled with camp numbers and elevations rather than `01 / 02 / 03`,
because the page genuinely is an ascent.

| Section | Camp | Move |
|---|---|---|
| `Preloader` | — | Counter climbs to 8849, then the overlay parts vertically like a crevasse opening |
| `Hero` | 0000 M | Lines rise out of masked wrappers; on exit the full-bleed frame closes into a centred plate via `clip-path` |
| `Marquee` | — | Scroll velocity drives both `timeScale` and a `skewX` lean; scrolling up reverses it |
| `Briefing` | C1 · 6065 M | Words scrubbed from `0.12` to full opacity; three key words stay hot |
| `Range` | C2 · 6400 M | Pinned horizontal track, per-card `containerAnimation` parallax. Never pinned below 768px |
| `Expeditions` | C3 · 7200 M | Sticky cards settling back into a stack as each is covered |
| `Ridge` | C4 · 7950 M | Three parallax layers with the headline between layers 2 and 3, so the foreground rock takes its lower edge |
| `Log` | 8849 M | Draggable strip with inertia and card snapping; also answers the wheel and the arrow keys |
| `Numbers` | — | Season record as a ruled ledger, figures counting up on enter |
| `Outro` | 8849 M | Line-masked headline, magnetic CTA, live Kathmandu clock |

## Engineering notes

- Every GSAP call is inside `useGSAP(() => …, { scope: ref })`.
- Breakpoints and motion preference are `gsap.matchMedia()` **conditions**, never
  `if` checks, so everything reverts automatically.
- Only `transform`, `opacity`, `clip-path` and CSS variables are animated.
- Anything depending on viewport size is a function plus `invalidateOnRefresh`.
- `ScrollTrigger.refresh()` runs once fonts and above-the-fold images resolve, and
  again on preloader handoff — otherwise pinned sections compute the wrong height.
- Nothing animates until `document.fonts.ready`, or SplitText measures line boxes
  against the fallback face.

**Counter-scaling.** Wherever an image is parallaxed inside a fixed frame, it is
counter-scaled by enough to cover the excursion, or the frame background shows
through. The hero scales about its **bottom** edge, not its centre: the exit
drifts the image downward, so all the headroom is needed at the top. That turns a
required `1.42` into `1.24` and keeps the climber inside the plate instead of
zooming past them into empty sky.

**`font-stretch`.** `next/font/local` will not emit a width range on its own, and
without one the `wdth` axis is dead — every headline silently renders at width
100. The `declarations` array in [`layout.jsx`](src/app/layout.jsx) is what puts
it into the `@font-face`.

## Measured

Checked in headless Edge against `next start`, with a warmed image cache and
real wheel input rather than teleported scroll positions:

| | desktop 1440×900 | mobile 390×800 |
|---|---|---|
| CLS | 0.0004 | 0.006 |
| LCP | ~400 ms | ~244 ms |

Two things that mattered getting there:

- **ScrollTrigger pinning reports phantom CLS.** Switching a pinned element to
  `position: fixed` made Chrome's layout-instability API record a full-viewport
  shift on every pin, scoring **3.27** — even though probing the element's rect
  in 40px scroll steps showed it was geometrically continuous and nothing moved
  on screen. `pinType: "transform"` pins by translating instead, and takes it
  to 0.0004.
- **The pinned frame is triggered on itself**, not on the section. Triggering on
  the section pinned a 100svh frame wherever it sat under the heading — 154px
  down — so it overhung the fold and clipped the last line off every card at
  every viewport height.

## Reduced motion

`prefers-reduced-motion: reduce` is a first-class path, not a fallback. Lenis
never initialises, no scrub or reveal is created, the custom cursor is disabled
and the native one is handed back under the identical media query, and every
element renders in its final state — hero lines, briefing words, range captions
and ledger figures are all authored visible and only hidden by JS when an
animation is actually going to run. The altitude system keeps running, because a
readout is information rather than motion; it just updates without the lerp.

## Images

Photography is from Unsplash via `next/image`. The set was chosen by measuring
mean luminance, saturation and warmth across ~200 candidates and rejecting
anything sunny or saturated, then reviewing the survivors on a contact sheet.
Blur placeholders are 16px renders of the actual frames, so nothing lays out
against an empty box. The hero is `priority`; everything else is lazy.

## What was cut

**Flip is not registered.** The brief scopes it to the hero handoff, "use Flip
if it changes parent" — this implementation keeps the image in the same parent
and closes the frame with `clip-path`, which is more robust across viewports
than a scrubbed layout swap. Registering a plugin nothing calls is bundle weight
for a checkbox, so it was dropped rather than given a made-up job.

The Range section had a progress bar under the pinned track. It duplicated the
`01 / 06` counter sitting a few hundred pixels above it, and the card positions
already tell you where you are in a horizontal scroll. It was the effect doing
the least work, so it is gone.
# seracclimb
