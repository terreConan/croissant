# Four seasons spec

Add spring and autumn scenes next to the existing winter (Christmas tree) and summer (beach umbrella) scenes. Replace the two-way season toggle with four season symbols in the top-left. Open on the visitor's current season.

## Season switcher

- Four buttons in the top-left, in place of the current `#season` toggle. Order from left to right: spring, summer, autumn, winter.
- Each symbol is a small inline SVG (about 16px) drawn in `currentColor`: a blossom, a sun, a leaf and a snowflake. Do not use Unicode or emoji glyphs, because iOS and some Android fonts draw them as colour emoji.
- The current season uses `--strong`. The other three sit at about 45% opacity and brighten on hover and on keyboard focus.
- Remove the "A little breeze?" label and its `data-summer` text. Each button gets `aria-label` and `title` set to the season name ("spring", "summer", "autumn", "winter"), and `aria-pressed` on the current one.
- The buttons are focusable and work with the keyboard (native `<button>`s).
- Phones: the same row of buttons, each with a tap target of at least 32px.

## Default season

- Pick the season from the visitor's local month, with northern-hemisphere seasons: Mar–May spring, Jun–Aug summer, Sep–Nov autumn, Dec–Feb winter.
- Every visit opens on the current season. Stop reading and writing `localStorage('season')`. A click changes the season for that visit only.
- `?season=spring|summer|autumn|winter` still overrides the default, for testing and for sharing a link.

## Switching

- A click rebuilds the new scene from scratch up to the current scroll position, as `setSeason(name, true)` does today.
- `setSeason` sets `data-theme`, the `theme-color` meta, the per-season wording and the button states.

## Build cost

- At load, build only the current season's scene.
- Build each other scene the first time someone selects it, and cache it in `scenes`. A short stall on that first click is acceptable.

## Per-season wording

Generalise the `data-summer` mechanism to `data-spring`, `data-summer` and `data-autumn`. The element's own text stays the winter wording, as it is today. I write the first drafts below in lowercase, in the site's voice, and Andrew edits them by hand.

| Element | winter (current) | spring | summer (current) | autumn |
|---|---|---|---|---|
| hero hint | scroll to decorate the tree. | scroll to let it bloom. | scroll to set up the beach. | scroll to fill the field. |
| about key | (the lights) | (the fireflies) | (the lights) | (the candles) |
| school key | (blue ornaments) | (blue lanterns) | (blue flags) | (blue crows) |
| work key | (red ornaments) | (red lanterns) | (red flags) | (red crows) |
| wins key | (gold ornaments) | (gold lanterns) | (yellow flags) | (gold crows) |
| side quests key | (presents) | (flower pots) | (beach balls) | (pumpkins) |
| hobbies key | (the polaroids) | (the polaroids) | (the polaroids) | (the polaroids) |
| say hi key | (the star) | (the bird) | (the sun) | (the jack-o'-lantern) |

The about key is currently the same in both seasons and has no `data-summer`. It needs per-season attributes now.

## Themes (CSS variables)

The new themes stay dark, like winter, so the existing text colours keep working. Starting values, to tune by eye:

- **spring**: `--bg` deep sage/forest green (about `#1f3326`), with text, dim, strong, tip and veil colours tinted green. `theme-color` matches `--bg`.
- **autumn**: `--bg` dark plum/aubergine (about `#2e1a2b`), with text, dim, strong, tip and veil colours tinted plum. `theme-color` matches `--bg`.

## Spring scene: cherry blossom tree

Reuse the winter tree's geometry (trunk, branches, the occluder cone) with a wider, rounder, pink-white canopy. Keep the needle glyphs from the letters of "andrew shin".

| Page section | Object |
|---|---|
| about (lights) | fireflies: soft blinking glows that drift around the canopy, using the `LIGHT` kind with a slow wander |
| school / work / wins | paper lanterns hanging from the branches in blue, red and gold (reuse `ornaments()` with a lantern shape) |
| side quests | flower pots (tulips) around the base, one per project, built in the same slots as the presents |
| hobbies | polaroids leaning in a picnic basket at the base (reuse summer's basket and `card()`) |
| say hi | a small songbird perched on the top branch, glowing when linked (the `STAR` kind, a new shape) |

- **Particles:** pink petals that fall slowly and drift sideways. Reuse the snow buffer with a pink colour and a horizontal sway.
- **Ground:** green stippled grass with a few fallen petals. Reuse the ground disc with new colours.

## Autumn scene: scarecrow in a pumpkin patch

New geometry. A scarecrow on a post (hat, straw head, coat, arms out along a crossbar) stands in the middle, in the place of the tree.

| Page section | Object |
|---|---|
| about (lights) | candle lanterns: small flickering candles along the ground and on the scarecrow's post |
| school / work / wins | crows perched along the arms and hat, tinted blue, red and gold |
| side quests | pumpkins on the ground around the post, one per project (built in the same slots as the presents) |
| hobbies | polaroids fanned on a hay bale beside the scarecrow (reuse `card()`) |
| say hi | a lit jack-o'-lantern on top of the post, glowing when linked |

- **Particles:** orange and red leaves that tumble down with some sway. Reuse the snow buffer with leaf colours and a slight spin or sway.
- **Ground:** straw and dirt with fallen leaves. Reuse the ground disc with new colours.

## Behaviour to keep in every season

- Each `[data-tree]` element still gets exactly one linked object. Clicking the object scrolls to its entry, and hovering the entry highlights the object.
- The polaroid photos are still painted from the real images (`photoJobs`).
- Timeline, scroll-driven building, catch-up speed, drag-to-rotate, the `?t=` and `?a=` debug parameters and reduced-motion handling all work as they do now.
- Hover tooltips on objects use the current season's object names.

## Implementation notes

- Add `buildSpring` and `buildAutumn` next to `buildWinter` and `buildSummer`, and call them through the existing `make()`. Share helpers (`ornaments`, `card`, `bulb`, the basket) rather than copying them.
- Replace the boolean `summer` with a `season` string. The snow, ground and particle colour branches in `render()` read a small per-season lookup (particle colour, direction, sway, ground colours).
- `setSeason(name, replay)` builds the scene if it is missing, swaps `P`, `N`, `objects` and `lightTimes`, sets the wording from `data-<season>` (winter falls back to the stored original text) and updates `aria-pressed`.
- Remove `.season-dot` and its rotate rule. Add a `.seasons` row style.

## Delivery

- One branch with the switcher, the calendar default and both scenes, reviewed in a browser before it is merged to `main`.
- No Claude attribution in commits or the PR. Commits are authored by terreConan.

## Done when

- A visit in November (no query) opens on autumn, in December on winter, in April on spring and in July on summer.
- The four symbols switch scenes, show the current one, work with the keyboard and look the same on iOS Safari, Android Chrome and desktop.
- Spring and autumn build in as the page is scrolled, every entry has its linked object, and polaroids show real photos.
- The first paint is no slower than it is today on a phone, because only one scene is built at load.

## Out of scope

- Detecting the southern hemisphere.
- A crossfade between scenes.
- Remembering a visitor's chosen season between visits.
