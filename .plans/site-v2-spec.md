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

One page. Order: **hero → about → education → work → side quests → wins → off the clock → say hi**.
Section headings lowercase, no period, modest size (Apple/ASK restraint, not poster-sized).

**Changed 2026-11-29:** work, side quests, wins and education are quiet **list rows** (hairline
separators, clay icon on the left, name + role), not cards. Work and side-quest rows expand in place
(`<details>`) to show the line, the artifact and the link; education and wins rows are static.
Education: Columbia University, `B.S. Computer Science, Minor in EE` (LinkedIn), `class of 2030, 1 train
passenger` (modern/), with a clay Columbia crown. The about `school` fact moved here.

Nav: floating liquid-glass pill. Left `andrew shin`; right `work · about · say hi`. Compacts on
scroll. Anchor links, keyboard reachable, visible focus.

## 3. Hero

- Framed wide scene (Mo's pattern, my execution) with a liquid-glass caption card holding the hero
  line + meta line.
- **Changed again 2026-11-29:** sources are Unsplash-licensed photos (free commercial use, no
  attribution required): NYC https://unsplash.com/photos/OSaPnIE_IW8 , SD
  https://unsplash.com/photos/a-lifeguard-tower-on-the-beach-at-sunset (photo-1635810305256), animated at
  1080p; desktop gets the 1080p loop, tall screens a 720p encode of the same loop cropped on the
  subject. The live dot is removed from the meta line.
- **Changed 2026-11-29:** the scenes are **not clay**. Each city is a silent, seamless 5s video loop
  (Seedance 2.5, 720p) over a poster image (frame 0, AVIF/WebP, the LCP). NYC animates the owner's
  own Bow Bridge photo; SD animates the earlier photoreal La Jolla still. Wide loop for landscape
  viewports, vertical loop for tall ones. Video loads after `load`, plays only for the active city,
  pauses off-screen, never plays under reduced motion (poster only). The clay dioramas stay in
  assets/generated as unused originals.
- Two scenes: **Bow Bridge in Central Park** (new york, ET) and **the San Diego coast**
  (san diego, PT).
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
- **Changed 2026-11-29: every clay object is real 3D.** Tripo H3.1 image-to-3D GLBs (compressed with
  `scripts/compress-3d.sh`: meshopt + 512px WebP, ~50–70KB each) drawn in one shared, fixed,
  click-through three.js canvas (scissor viewports per slot), lazy-loaded at idle after `load`,
  paused when nothing is on screen. Hovering a card (or the about section) spins its object one full
  turn on a spring with a small lift; touch devices get one turn as the object arrives. Static clay
  images stay as the fallback (no WebGL, reduced motion, and inside sheets). No turntable videos.

## 5. Cards

- Work and side-quest cards: real artifact (screenshot/video/poster) + `Name, role` caption with the
  clay icon. Work cards larger than side quests. Wins: compact rows with icon + monospace metadata.
- Click/Enter **expands in place**: a sheet (desktop: centered glass panel; mobile: bottom sheet)
  with the bigger artifact, the full line, and the link out. Esc/close button/backdrop closes;
  focus trapped inside and returned to the card. URL hash per card (`#inpho`) so it's linkable.
- GPT Plus video: poster + play button, never autoplays; controls on play. Compressed mp4 (H.264)
  + WebM, poster AVIF.

## 6. off the clock

Three photo stacks (museums / travel & cooking / friends) with captions. Each stack is itself
scrollable: a native scroll-snap track dressed as a pile of prints (swipe, trackpad, arrow keys,
prev/next buttons, mono counter `3 / 32`). Photos lazy-loaded, AVIF/WebP via Astro. Every photo has
descriptive alt text (src/data/photos.ts); people are never named.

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

## Round 4 changes (2026-11-30) — these supersede earlier sections where they conflict

- **Palette:** warm paper `#fcf8f5` with blush light pooling at the edges (owner's johnathanmo
  reference); colour comes from the paintings and the clay; accent teal `#2c7a86` for the wire and focus.
- **Type:** Raveo (Jakub Foglar, OFL-1.1, self-hosted variable woff2 + license in public/fonts).
  The earlier "no Inter" rule is waived by request (Raveo is an Inter fork). Geist removed.
- **Nav:** Apple-style full-width translucent bar, 52px, hairline below, contents aligned to the
  page grid: name left; about · work · life · say hi right.
- **Hero:** static impressionist paintings (Higgsfield GPT Image 2.6) of Bow Bridge and Torrey Pines,
  wide + portrait each; reeded-glass caption with white type; the `cs & ee` line is removed;
  no video.
- **About:** facts add `favorite food: sukiyaki` with a clay + 3D sukiyaki.
- **Work / side quests:** a branching list. Choosing a row draws a live, gently undulating wire to
  a detail card in the open space on the right (line, image linked to the project, link). Phones:
  the card opens under the tapped row. Education and wins are static rows beside their headings.
- **Off the clock:** three horizontally scrolling rows of photos at natural aspect (not stacks).
- **Say hi:** Mo-style form (To + copy, From, Subject, Message, Send) that really sends through
  `worker/index.ts` → Email Routing `send_email`, Turnstile-verified, honeypot, length limits,
  header-injection safe. Footer: copyright, made in New York, set in Raveo, GitHub / LinkedIn /
  Instagram icon links. Deploy needs: Email Routing on andrshin.com, `andrew.shin@columbia.edu`
  verified as a destination, a Turnstile widget (site key as `PUBLIC_TURNSTILE_SITE_KEY` at build,
  secret via `wrangler secret put TURNSTILE_SECRET`).

## Round 5 changes (2026-11-30)

- Education line is `class of 2030` (`1 train passenger` removed by request).
- Hero meta: `weather · time` only (city name removed; the dot is by request).
- Branch: the card is centred beside the list; the link sits right after the line (before the
  image); the wire is a bundle of pale white veins with small capillaries, soft shadow, slow drift.
- Clay: about uses `scene-park-walk` (previous `scene-park-night` kept for revert). CSI, Brown and
  Camp Lapu-lapu re-made as freestanding sculptures; the flat originals are kept as `*-flat`
  (src/assets/clay, public/clay3d) for revert.
- Apple-style pass: larger, heavier section headlines; 48px nav with small links; borderless
  white cards with soft depth; Apple-blue link colour; small grey footer.

## Round 6 changes (2026-11-30)

- Branch wire: a bundle of 26 fine light fibres (owner's light-trail reference) that fray apart at
  the row, cross mid-way and gather at the card; tips fade in, a few strands are softly blurred for
  depth, two glints glide along. Deterministic layout, drifts only while on screen, static under
  reduced motion.
- Clay: Double Pendulums is a modern Rams-style desk toy (`icon-double-pendulum`; previous kept as
  `icon-double-pendulum-v1`); CUTC is three friends at laptops (`icon-cutc-team`; previous
  `icon-candlestick-chart` kept).
- Spacing: section headlines up to 5rem with one shared `--section-space`; education and wins
  rows centre on their headline. Reference added: kazumah1.github.io (confident display type, air).

## Round 7 changes (2026-11-30)

- Copy button is an icon (two squares) that cross-fades to a check; aria-label switches to "copied".
- CSI links to https://columbiaspace.org/.
- Wire: a twisting ribbon of ~36 dotted graphite strands (owner's second reference): narrow at both
  ends, twists so strands pinch and fan, slow drift, reveal on select; static under reduced motion.
- Backgrounds, switchable with `?bg=` (default `paper` until the owner picks):
  `paper` = generated illegible newsprint at 3.5% multiply (public/bg/newsprint.webp, 84KB);
  `mesh` = faint wireframe rolling terrain on a 2D canvas at ~15fps (src/scripts/backdrop.ts);
  `none` = plain paper with blush light.
- (round 7b) Ribbon now lands on the middle of the card, so its angle varies by row. Added
  `?bg=collage` (generated broadsheet-style clipping collage, illegible text, no real mastheads,
  5% multiply, 110KB; current default). Mesh made softer and smoother (finer grid, curved strokes,
  lower alpha, slower drift).

## Round 8 changes (2026-11-30)

- Backgrounds are procedural only (no image downloads), one fixed canvas, `?bg=` switch, default
  `mesh`: `mesh` (wireframe terrain), `particles` (dotted wave field), `topo` (static contour lines),
  `none`. The newsprint and collage images were removed.
- Branch: all cards share one grid cell, so the layout never resizes when switching; cards
  cross-fade (opacity + 6px rise) instead of popping in. Inactive cards are `inert` + aria-hidden.
  Phones still show only the active card under its row.
- Park walk figure now has black hair (edited render + new 3D); previous kept as
  `scene-park-walk-v1`.

## Round 9 changes (2026-11-30)

- Background settled: mesh only (particles/topo/collage/newsprint removed; no `?bg=` switch).
- Logic @ Stanford card: "Practice PSET creator!" (owner's words), link logicolympiad.org, and the
  International Logic Olympiad video (YouTube 3RK-x66EQqc) as a lite embed: thumbnail until played,
  then youtube-nocookie.com; switching cards stops it.
- Fix: clay in an inactive (hidden) branch card no longer renders in 3D on top of the active card.

## Mobile pass (2026-11-30)

- Touch: every small control gets an invisible 44×44 hit area under `(pointer: coarse)` (`.hit`),
  form inputs 44px tall; email breaks after the @ on narrow screens.
- Performance: background starts at idle, lighter grid at ~12 fps on desktop, drawn once on phones
  and under reduced motion; three.js loads only when a clay object nears the viewport; hero encodes
  at quality 55; video poster as WebP.
- Lighthouse (production build, simulated mobile slow 4G): performance 91–95, accessibility 100,
  best practices 100, SEO 100; TBT 0 ms, CLS 0.001, FCP 1.1 s, LCP 2.9–3.5 s (over the 2.5 s target
  on this harsh profile; the painted hero is the LCP). Desktop: 99, LCP 0.9 s.
- Web Analytics: enable Cloudflare's automatic setup for andrshin.com in the dashboard (no code).

## Deploy notes (2026-11-30)

- Live on andrshin.com (Worker `croissant`). Turnstile site key lives in `.env.production` (public);
  the secret must be a Worker secret named exactly `TURNSTILE_SECRET`.
- The Worker now returns JSON for every failure (missing secret → "the form isn’t set up yet",
  crashes → logged + "something broke on my end"); observability logs are on.
- Favicon and apple-touch icon are a Columbia-blue clay "A". Mesh colour runs taupe-rose (near) to
  blush (far) with depth-graded opacity.

## Round 10 (2026-11-30): interaction pass

- Background: drifts faster (~20 fps, t += 0.045) and swells toward the cursor (gaussian lift, radius
  170 px, brighter under the pointer). Two versions to compare: mesh (default) and `?bg=particles`.
  Phones and reduced motion draw it once, still.
- Hero: night paintings of both scenes (same compositions). The painting follows the city's real day
  or night (Open-Meteo `is_day`, local hour until it arrives; `?time=day|night` forces one).
  Desktop: gentle cursor parallax. `?hero=reveal` adds a soft lens that shows the other time of day
  around the cursor. Nothing moves on touch or under reduced motion.
- Weather line gets a small line icon (sun/moon, partly, cloud, fog, rain, snow, storm).
- ACSL win uses a clay ACSL logo (`icon-acsl`, previous `icon-medal`); a clay waving hand sits next
  to "say hi". Both have 3D models.

- Decided: mesh only, at the faster pace, with no cursor swell (particles and the `?bg=` switch removed).
- Decided: the hero opens on the night paintings. `?time=day` shows the day ones, `?time=auto` follows
  each city's real day and night. The reveal lens (`?hero=reveal`, showing day through night) stays
  opt-in while the user decides.
- Clay cursors (Higgsfield): a cream arrow with a charcoal rim and a pointing clay hand with the blue
  cuff for links and buttons, 28/30 px with 2x copies in `public/cursor/`, mouse only.

## Round 11 (2026-11-30)

- Hero follows each city's real day and night by default (`?time=day|night` forces one; the night
  painting is the server-rendered first paint).
- Images can't be dragged off the page (`-webkit-user-drag: none` plus a dragstart guard for Firefox).
- Cursors redone in tangerine-orange clay with more volume and a baked soft shadow; the pointing hand
  (orange cuff) stays for links and buttons. The first pair is kept as `public/cursor/*-flat*.png`.
- "serendipity" in the about text opens a films list (native popover, `src/data/films.ts`, the user's
  order and wording) with a clay clapperboard-and-popcorn (`icon-films`, static: clay3d skips dialogs).

## Round 12 (2026-11-30)

- Cursors redone as solid 3D clay with no outline (the dark rim read as a flat sticker): arrow in
  four colours to compare (`?cursor=cream|teal|ink`, tangerine by default) and a matching 3D pointing
  hand with an orange cuff. Earlier versions kept: `arrow.png`, `hand-v2*.png`, `*-flat*.png`.
- github / linkedin / instagram moved from the footer to labelled pills right under "say hi".
- Follow-up: social links back to plain icons (position under "say hi" kept). Cursors redone again as
  thick extruded clay (visible side walls, stronger shading), exported at ~34 px with a contrast lift;
  orange pair by default, `?cursor=teal` for the teal pair (arrow and hand cuff match). Cream and ink
  dropped.

## Round 13 (2026-11-30)

- Real 3D clay cursor (`src/scripts/cursor3d.ts`): GLBs from the thick renders (Tripo, ~40–50 KB
  each) drawn on a 72 px transparent canvas pinned to the pointer, orthographic, hotspot at the
  origin so it swings around its tip with the motion, squishes on press, and pops into the pointing
  hand over anything clickable. Arrow ~22 px, hand ~24 px. Mouse + motion + WebGL only, loaded after
  the page settles; it steps aside over text fields, while a popover is open, and off the window, and
  the smaller image cursors (~24 px) take over then and for everyone else. Orange by default,
  `?cursor=teal` for teal.
- Mesh now redraws every frame with clock-based time (same pace), instead of ~20 fps steps.
- Social icons: ink (not grey), 20 px glyphs aligned to the heading's left edge, teal on hover.
- Follow-up: teal chosen. The 3D cursor is now teal only and larger (arrow ~28 px, hand ~31 px, on
  an 88 px canvas); image fallbacks ~27/28 px; the `?cursor=` switch and orange files are gone.
- Follow-up: 3D cursor a touch larger (arrow ~32 px, hand ~35 px). It now lives in the top layer
  (a manual popover, re-raised whenever another popup opens), so the films list no longer swaps it
  for the image cursor; scrolling under a still pointer re-checks arrow vs hand. Image fallbacks
  smaller (~20/22 px).

## Round 14 (2026-11-30)

- Work now goes straight to `main` (rebuild merged in; no more PRs).
- Fix: the native cursor is hidden only once the 3D cursor has loaded and is in the top layer; a
  failed model download or a lost GPU context leaves the image cursors in place (before, moving the
  mouse while the models downloaded could leave no cursor at all). The lean is capped so it never
  turns edge-on.
- Clay 3D no longer uses a fixed overlay canvas: one offscreen renderer copies each object into a 2D
  canvas inside its own slot, so objects scroll with the page exactly (no lag or flicker on fast
  scrolls). Models load 150% of a screen ahead; the picture swaps out only after the first 3D draw;
  on touch the objects no longer re-render while scrolling.
- Phone pass (390 px): no overflow, no text under 12 px, rows open inline; footer facts stack.

## Round 15 (2026-11-30)

- Hero first paint: an inline script (right after the paintings) picks the coast and that city's day
  or night from the sun's position before the first paint, loads only that painting (eager, high
  priority); the other three stay display:none until the page is idle, then preload. A painting fades
  in only once it has loaded, so two never show half-drawn together. Each painting carries a 24 px
  inline preview (LQIP) behind it. Day/night now always comes from the sun calculation (no flip when
  the weather arrives).
- The caption is now a sibling laid over the frame. Desktop layouts were tried and dropped; the original stays:
  `?layout=compact` (smaller glass caption, taller painting) and `?layout=below` (painting uncovered,
  headline and controls under it). Phones keep the overlay.
- Films clay loads with the page and skips the pop-in (`<Clay eager>`).
- Cursor: image fallbacks are now stills of the 3D models in their resting pose (`clay-arrow`,
  `clay-hand`, made with the dev-only `cursorStill()`), and the 3D cursor loads on page load with its
  models preloaded on mouse devices, so the handover is seamless.

## Round 16 (2026-11-30)

- Education now reads `B.A. in Computer Science, Minor in Physics` (the user's wording; replaces the
  LinkedIn `B.S. Computer Science, Minor in EE`).
- Cloudflare's Git build now passes and deploys every push to main: `wrangler.jsonc` runs
  `npm run build` before deploying, and the lockfile lists the Linux binaries.
