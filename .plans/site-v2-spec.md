# andrshin.com v2 — spec

Source of truth for the rebuild. Written from the interview on 2026-11-29.
Anything not covered here: ask, don't guess. Never invent claims, stats, quotes or experience.

## 0. Ground rules

- Clean start. Nothing from the old code/design is binding: no ASCII tree, tree.js, seasons,
  PRODUCT.md, DESIGN.md, .impeccable/, old .plans/, or the v2 branch's Astro/three.js concepts
  (pill, telescope, visor, pendulum concepts and `assets/generated/*` on v2 are discarded).
- Branch: `rebuild`, cut from `main`. First commit wipes the old site; then copy in only:
  - real assets from the `modern` branch: `assets/work/*` (screenshots, GPT Plus mp4 + poster,
    harmonization.pdf/jpg), `assets/logos/*`, `assets/photos/{museums,travel,friends}/*`,
    `favicon.png`, `apple-touch-icon.png`
  - `wrangler.jsonc` (updated for the Worker route, §9)
- Copy comes from `modern:modern/index.html` (most up to date), word for word, plus the
  LinkedIn additions approved below. Ask before deleting content or changing what copy means.
- Commit after every chunk the user approves. Build with placeholders first; lock hero + work
  section with the user before generating any media or building the rest.
- No vibe-coded tells: no Inter, no purple/blue gradients, no generic side tabs, no emoji icons,
  no stock-SaaS cards.

## 1. Content (verbatim unless noted)

### Hero
- Line: `hey! i’m andrew, and ever since watching the matrix i’ve been charmed by new things.`
- Meta: `● {weather in words} · {time} · {city}` + `cs & ee at columbia, class of 2030`
  (e.g. `● light rain · 2:14 pm · new york`).

### about
- `i like the movie serendipity: it’s pretty boggling (and invaluable in a way) to think that the
  tiniest changes in the past could have meant such a varying future. so i enjoy going out to cafes
  on a whim, stargazing in the park, or yapping with friends at nighttime.`
  ("serendipity" is emphasized as in the old page.)
- Facts: `nostalgic for` san diego, south korea · `exploring the nooks & crannies of` nyc ·
  `school` columbia, 1 train passenger
- No LinkedIn extras (languages, Canyon Crest, YYGS, "fortuitous") — user declined.

### work
| Card | Role | Line | Artifact | Link |
|---|---|---|---|---|
| InPhO | Research Assistant | Restored in the Stanford Encyclopedia of Philosophy for 300,000 weekly readers; incoming P&D Journal for a study on AI substitution for human judgment | inpho.jpg | inphoproject.org |
| Brown University | Student Researcher | 1st place in Computer Science and Systems Software at the 71st GSDSEF | harmonization.jpg | harmonization.pdf |
| Columbia Space Initiative | Navigation Lead | AR navigation for astronauts on simulated lunar retrieval missions; routes planned around terrain and oxygen supply, built in Unity with headset hardware | columbia-space-initiative.jpg | — |
| Logic @ Stanford | Fellow | p => q | (none yet — ask user for a real artifact; clay icon only until then) | — |
| Project GPT Plus | AI Team Lead | Engineered storybook AIs for 2000 students at Camp Lapu-lapu Elementary School; w/ director of Northwestern's MS in Data Science | project-gpt-plus.mp4 + poster | — |

"Restored" is intentional — keep it. Columbia Alpha Partners is NOT added.

### side quests
| Card | Line | Artifact | Link |
|---|---|---|---|
| Double Pendulums | Visualizing the butterfly effect by mapping double pendulums in Next.js; designed after Dieter Rams' principles | double-pendulums-front.jpg | doublependulums.vercel.app |
| Philodom | RAG for conversing with philosophers; accepted to the Philosophy Data Project | philodom-banner.jpg | philosophydata.com |
| Columbia Undergraduate Trading Competition | Algo Trading; server-side & logistics under development | cutc.jpg | — |

### wins
- International Logic Olympiad — 2nd and 4th worldwide; hosted by Stanford, sponsored by Jane Street
- American Computer Science League — Gold Medalist using C++ (keep site wording, not LinkedIn's)
- Conrad Innovator — YOLOv8 glasses for hazards

### off the clock
- Museum traipsing — `what is this earth without art? just a rock.` (32 photos)
- Traveling and cooking — `should use beli more` (travel photos)
- Friends — `wouldn't be here without these people` (40 photos)
- Alt text: reuse any from modern/; for unlabeled photos write plain descriptive alt from the image
  (never guess names of people — friends photos get "andrew with friends" style alt).

### say hi
- To `andrew.shin@columbia.edu` + copy button; Subject + Message fields + Send (really sends, §8).
- GitHub (github.com/terreConan), LinkedIn (linkedin.com/in/andshin), Instagram
  (instagram.com/s.hin.a) icon links next to the form.
- Footer: `Copyright © 2026 Andrew Shin` · `Made in New York` · `Set in Geist` (from modern/).

## 2. Page structure

One page. Order: **hero → about → work → side quests → wins → off the clock → say hi**.
Section headings lowercase, no period: `about`, `work`, `side quests`, `wins`, `off the clock`, `say hi`.

Nav: floating liquid-glass pill. Left `andrew shin`; right `work · about · say hi`. Compacts on
scroll. Anchor links, keyboard reachable, visible focus.

## 3. Hero

- Framed wide scene (Mo's pattern, my execution): a **clay diorama** filling a rounded frame, with
  a liquid-glass caption card holding the hero line + meta line.
- Two scenes: **Bow Bridge in Central Park** (new york, ET) and **a Torrey pine on the bluff over
  the ocean** (san diego, PT).
- Small `new york / san diego` toggle pill in the caption swaps scene (crossfade), clock time zone,
  weather and place. Reduced motion: instant swap.
- Default scene by visitor's coast: Pacific time zones (`America/Los_Angeles`, `Vancouver`,
  `Tijuana`) open on san diego; everyone else new york. No persistence.
- Clock: `Intl.DateTimeFormat`, lowercase `2:14 pm`, ticks every 20s.
- Weather: Open-Meteo current `weather_code` for the selected city (NYC 40.71,-74.01;
  SD 32.72,-117.16), mapped to lowercase words ("clear", "partly cloudy", "light rain"…). Fetched
  after load; on failure the weather segment is omitted, never a placeholder.
- The hero scene image is the LCP element: preload, `fetchpriority="high"`, AVIF ≤ 120KB at 1x.

## 4. Clay objects (the signature)

### Style guide (every asset must match)
Claymation/plasticine: soft matte clay, subtle fingerprint and tool marks, rounded chunky
proportions, slightly imperfect handmade edges. Soft studio light from top-left, gentle contact
shadow, no harsh specular. One shared limited palette tuned to the site's warm-light palette.
Objects: same 3/4 camera, same scale, centered, transparent background. Scenes: same clay
material and light, wide framing.

### Asset list
| Name | Kind | Where | Reference |
|---|---|---|---|
| `icon-stanford-tree` | **anchor object** (generate first, 2 models compared) | Logic @ Stanford card; reused on Logic Olympiad win | text prompt |
| `icon-inpho-sep` | logo in clay | InPhO card | assets/logos/sep.png + anchor |
| `icon-brown` | logo in clay | Brown card | assets/logos/brown.png + anchor |
| `icon-csi` | logo in clay | CSI card | assets/logos/columbia-space-initiative.png + anchor |
| `icon-camp-lapulapu` | logo in clay | GPT Plus card | assets/logos/camp-lapulapu.png + anchor |
| `icon-double-pendulum` | object | Double Pendulums card | anchor |
| `icon-philosopher-bust` | object | Philodom card | anchor |
| `icon-candlestick-chart` | object | CUTC card | anchor |
| `icon-medal` | object | ACSL win | anchor |
| `icon-yolo-glasses` | object | Conrad win | anchor |
| `scene-bow-bridge` | wide diorama | hero (NYC) | anchor + travel/06.jpg for composition |
| `scene-torrey-pine` | wide diorama | hero (SD) | anchor |
| `scene-park-night` | small vignette (bench/telescope under stars) | about | anchor |

Anchor choice: the Stanford tree — the user named the Stanford logo first and logo-in-clay is the
most common icon type, so it's the best style test. Generated media is decoration only; it never
replaces a real photo of work.

### Behavior
- Icons sit inline next to each card's name (Mo-style) — tied to their section, never free-floating.
- Pop in once on scroll (scale/opacity, spring), then tilt toward the cursor (≤ 8°).
- Phones: no gyro prompt. Tilt is scroll-driven (gentle bob/tilt from scroll position), wobble on
  tap. Android may use `deviceorientation` without a prompt; iOS never asks.
- `prefers-reduced-motion`: objects sit still, no pop-in, no tilt, no crossfade.
- Decorative: `aria-hidden="true"`, `alt=""`, `pointer-events: none` — never block clicks.
- Static clay images are the shipping version. Real 3D (image-to-3D GLB in one shared three.js
  canvas) and turntable video are **optional, asked after clay images are approved, cost quoted
  first**; static images stay as fallback.

## 5. Cards

- Work and side-quest cards: real artifact (screenshot/video/poster) + `Name, role` caption with the
  clay icon. Work cards larger than side quests. Wins: compact rows with icon + monospace metadata.
- Click/Enter **expands in place**: a sheet (desktop: centered glass panel; mobile: bottom sheet)
  with the bigger artifact, the full line, and the link out. Esc/close button/backdrop closes;
  focus trapped inside and returned to the card. URL hash per card (`#inpho`) so it's linkable.
- GPT Plus video: poster + play button, never autoplays; controls on play. Compressed mp4 (H.264)
  + WebM, poster AVIF.

## 6. off the clock

Three fanned photo stacks (museums / travel & cooking / friends) with captions. Tap/Enter a stack
to open a swipeable viewer (arrow keys, swipe, Esc, counter `3 / 32` in mono). Photos lazy-loaded,
AVIF/WebP 1x/2x via Astro image pipeline. Reduced motion: no fan animation.

## 7. Visual direction

- Warm light only. Off-white paper background, ink text, accents pulled from the clay palette.
  Contrast ≥ 4.5:1 for text.
- Type: Geist (UI/body/headlines) + Geist Mono (metadata, clocks, counters). Self-hosted woff2,
  subset, `font-display: swap`.
- References, principles only (study each with screenshots before designing; don't clone layouts):
  johnathanmo.com (framed hero scene + glass caption, artifact cards, logo by each name),
  apple.com (confident type, liquid glass, one idea at a time on scroll, whitespace, purposeful
  motion), thisisask.com (tactile texture, one repeated motif = clay, mono metadata, live-status dot,
  restrained playful copy).
- Voice: lowercase, offhand. Proper nouns keep caps. Keep the user's wording.

## 8. Stack & services

- **Astro** (static output, zero JS by default, image pipeline) + vanilla TS islands.
  three.js only if 3D is approved later: one shared canvas, lazy-loaded after hero renders,
  paused off-screen.
- **Contact form really sends**: Worker route `POST /api/hi` → Cloudflare Email Routing
  `send_email` binding to `andrew.shin@columbia.edu` (must be a verified destination), guarded by
  **Turnstile** (server-side verify) + length limits + honeypot. Success/failure states inline;
  without JS the form falls back to `mailto:`.
- **Cloudflare Web Analytics** beacon, loaded after idle.
- Polish phase: Agentation as a dev-only React island (never shipped to prod).

## 9. Deploy

Cloudflare Workers static assets; andrshin.com is already on Cloudflare and attached to the
`croissant` Worker. wrangler.jsonc gains a `main` Worker script for `/api/hi`, the `send_email`
binding, and the Turnstile secret (`wrangler secret put`). Walk the user through: verify
destination email, create Turnstile widget, set secret, `npm run build && npx wrangler deploy`.

## 10. Accessibility

Keyboard nav for nav, cards, sheet, viewer, toggle, form; visible focus rings; real alt text;
contrast; `prefers-reduced-motion` honored everywhere; decorative objects aria-hidden and
non-interactive; form labels and live-region status.

## 11. Performance budget (balanced, mid-range phone on 4G)

LCP < 2.5s · CLS < 0.1 · INP < 200ms · JS ≤ 80KB gz before interaction · Lighthouse mobile ≥ 90
on all four categories. All media lazy except hero scene; AVIF/WebP 1x/2x; posters for video;
compressed GLBs (meshopt/Draco) if 3D is used.

## 12. Higgsfield budget & process

1. Check balance; show the full asset list (§4) with per-item cost and total; wait for OK.
2. Generate anchor (`icon-stanford-tree`) on 2 image models suited to clay + transparent
   background; show both; user picks model + approves anchor.
3. Generate the rest with the anchor as image reference. Save to `assets/generated/` with the names
   above. No throwaway test batches. Hard cap ~400 credits total without asking again.
4. After approval, ask about 3D and video with quotes.

## 13. Process & done criteria

1. Branch `rebuild`, scaffold, copy assets/content. Placeholders for all clay media.
2. Study references (screenshots at 375/768/1440). Design direction via frontend-design,
   Impeccable, Hallmark (read each SKILL.md first); surfaces/icons/motion via better-ui and animate.
3. Build hero + work with placeholders → **user locks the design** → commit.
4. Higgsfield generation (§12) → approval → commit.
5. Build remaining sections (subagents in parallel per section) → commit per approved chunk.
6. /goal loop: side-by-side screenshots vs references at 375 / 768 / 1440 until quality matches.
7. Agentation polish pass with the user.
8. Dedicated mobile pass. Push. Deploy walkthrough.

Done = comparison passes at all three widths, perf budget and a11y checks pass (Playwright),
user approves.

## Open items (ask when reached)
- Logic @ Stanford: any real artifact (photo, certificate, problem set) for its card?
- Which clay image models Higgsfield offers today (decided at step 12.2 with both shown).
