# EmoBot redesign and interactive mascot family — design

Date: 2026-11-30 · Status: draft for approval

## Intent

EmoBot is a CPU scheduling simulator (FCFS, SJF, SRTF, Priority) for PT 101 students at BatStateU. The professor and the public will see it at https://emobot-cpu-scheduler.vercel.app. The owner wants it to feel like a friendly, modern learning tool: a white-first, Gmail / Google Workspace look in Google's four colours, plus a family of four EmoBot robots that feel alive. They follow the cursor, blink, react to clicks and to what the student does, and act as the chat's face.

The scheduling engine, its numbers and the chatbot must keep working exactly as now. The look and the mascots are what change.

## Goals

1. Restyle every screen (landing page, welcome dialog, simulator setup, loading, results, chat, boot screen) to a white, Material-3-flavoured design in Google's colours:
   - Blue `#4285F4`
   - Red `#EA4335`
   - Yellow `#FBBC05`
   - Green `#34A853`
2. Replace the purple PNG/WebP robot images with one hand-drawn SVG mascot component. It is recolourable, has separate face and body parts, and comes in four colours.
3. Let each student pick their own EmoBot (Blue, Red, Yellow or Green). The choice is remembered in that browser and drives the chat avatar and the guide robot.
4. Make the robots react to the app's real events and to the pointer.
5. Keep everything accessible, responsive (phone to desktop) and free of layout shift. Respect reduced-motion settings.

## Non-goals

- **No new simulator features.** No step-by-step playback, pause, tutorial or quiz. The robots react only to what exists today (the owner decided this).
- No backend or API changes. `/api/simulate`, `/api/ask` and `/api/health` stay as they are.
- No change to scheduling rules, metric formulas, tie-breaking, validation limits or rate limits.

## Anti-goals (a failure even if it "works")

- A robot covers or blocks a control, input, chart or text, or steals focus or clicks from them.
- Animations feel noisy or constant, so the app looks like a toy rather than a learning tool.
- Any number shown to the student differs from what the engine returned.
- PDF export, dark mode, sound toggle or the chat stop working.
- Text or controls fail WCAG AA contrast. Yellow on white is the usual trap.

## Constraints

- **Stack:** React 19 + Vite, plain CSS in `frontend/src/styles.css`, and `lucide-react` icons. Keep it that way: **no new runtime dependencies** (no GSAP, MUI, Lottie or Rive). Use SVG, CSS animations, `requestAnimationFrame` and native pointer events.
- **Files:** the current frontend is small (`App.jsx`, `Landing.jsx`, `Simulator.jsx`, `Controls.jsx`, `data.js`, `prefs.js`, `styles.css`). New files are fine where they make the mascot reusable.
- **Preferences:** per-viewer settings go through `prefs.js`, which already wraps `localStorage` in try/catch. Add the chosen EmoBot there.
- **Deploy:** Vercel builds from `frontend/` on every push to `main`. The build must stay green.
- **Existing behaviour to keep:**
  - Hash routing (`#app`).
  - Welcome dialog shown once per session.
  - Typed-out chat replies with the "Thinking" state.
  - The Gemini data-use note under the chat.
  - Print/PDF layout.
  - Sound effects.
  - The theme toggle.

## Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | Restyle the current React app in place. Add one SVG `Mascot` component and one shared mood controller, animated with CSS and pointer events. | Hand-built Material look, but no new dependency and nothing fights the existing styles. | **Chosen by owner** |
| B | Rebuild the screens on a Material component library (`@mui/material` or `@material/web`). | Exact Google widgets, but a heavy dependency and a rewrite of every screen, with regression risk. It contradicts "no unnecessary dependencies". | Rejected |
| C | Make the mascot animations in Lottie or Rive. | Rich animation, but needs external authoring tools and asset files. It contradicts "create all assets in the project". | Rejected |

Owner's addition to A: **students can choose their EmoBot from the four.**

## Design decisions

### Visual system

- **Colour tokens** live on `:root` in `styles.css`.
  - The purple `--accent*` family becomes Google Blue as the primary action colour.
  - Add `--g-blue`, `--g-red`, `--g-yellow` and `--g-green`, each with soft tint and readable "ink" variants. Use the ink variants for text or icons on white wherever the raw colour fails AA. Yellow text on white never uses `#FBBC05` directly.
  - Red means errors and Green means success, in the interface itself. Yellow is for highlights and "thinking".
- **Surfaces:** white cards on a very light grey page (`#F8F9FA`-ish), 1px `#DADCE0`-style borders, minimal shadows, rounded corners (cards about 16–24px, pill-shaped buttons and chips), generous spacing.
- **Type:** a Google-style sans. Use Google Sans Flex from Google Fonts if available, otherwise Roboto. It replaces Nunito. Neutral dark grey text, not purple.
- **Patterns** that Workspace users already know:
  - A top app bar with the logo on the left, actions on the right and the user's EmoBot as the avatar button at the far right.
  - Filled primary buttons and tonal secondary buttons.
  - Chips or segmented buttons for the algorithm picker.
  - Outlined text fields in the process table.
  - Snackbar-style feedback.
- **Dark mode stays** as a secondary theme. The same tokens are redefined under `[data-theme="dark"]`.
- **Process colours:** Gantt and process colours use the four Google colours plus tints. Every label meets AA on its block.

### Mascot component (`Mascot.jsx` plus a small `mascot/` folder if helpful)

- **Reference images:** the owner's reference images are in `docs/superpowers/specs/assets/`.
  - `mascot-ref-family.png` shows the four colours and the happy `^ ^` face.
  - `mascot-ref-interactive.png` shows the neutral face, with white pill eyes, on a dark stage.
  - The current purple `frontend/public/bot/*` images are **not** the reference. They are replaced.
- **One SVG drawing** matching the owner's reference images:
  - rounded-square head with a lighter face rim and darker outline
  - dark rounded "screen" face with two white pill eyes
  - three bumps on top and two on each side, like CPU pins
  - a small glare stroke top-left and three "///" marks bottom-right of the screen
  - two rounded feet in the darker shade, and a soft oval shadow
- **Props:**
  - `color`: blue, red, yellow or green. Sets light body, dark trim and feet colours via CSS custom properties.
  - `variant`: `full` (body and feet), `head` (chat avatar), `compact` (small interface mascot) or `icon` (favicon / app icon).
  - `mood`: the current expression.
  - `action`: an optional one-shot motion.
  - `track`: follow the pointer, true or false.
  - `size`.
- **Separate parts:**
  - eyes (shape changes per expression, and the pupils move)
  - mouth (hidden on neutral, shown for talking, happy, sad and similar)
  - arms (small rounded limbs, hidden at rest, shown for wave, point, present and celebrate)
  - feet, shadow
  - an effects layer (Zzz, sweat drop, sparkles, "?", "!")
- **Expressions:** neutral, happy (^ ^ eyes as in the reference), thinking, focused, confused, worried, excited, celebrating, sleepy, surprised, sad, frustrated, curious, talking, loading, and blinking as an overlay.
  - Each is a set of part shapes and transforms within the same frame, so the face never shifts position.
  - Changes ease over about 150–250ms.
- **Actions:**
  - wave, walk, jump, bounce
  - point left, right, up or down
  - peek from an edge, sit, sleep, wake up, present, celebrate
- **Always on:**
  - idle breathing or float
  - randomized natural blinking (about every 2–6 s, with an occasional double blink)
  - squash-and-stretch on jumps, clicks and landings
- **Generated favicon and app icon:** made from the same SVG (the head variant in Blue), replacing `favicon.png`. Remove the old `public/bot/*` images once nothing references them.

### Mood controller (state machine)

- **One controller** (a `useMascot` hook or a React context) owns each visible robot's mood and action. Events go in, a resolved `{mood, action}` comes out. That stops two animations fighting.
  - Priorities: one-shot actions (celebrate, worried flash) beat sustained states (talking, thinking), which beat idle.
  - Each one-shot has a duration and falls back to the sustained state when it ends.
- **Sleep:** after about 60 s with no pointer, key or touch activity, the user's robot goes sleepy then asleep (Zzz). Any activity wakes it with a short wake-up animation.
- **Cleanup:** every timer, `requestAnimationFrame` loop and listener is cleaned up on unmount. Pointer tracking uses one shared listener throttled through `requestAnimationFrame`, not one per robot.

### Interaction

- **Pointer:** eyes follow the cursor in real time, and the head tilts slightly toward it (a few degrees).
- **Hover:** a curious look.
- **Click or tap:** a happy squash and bounce.
- **Double-click:** a celebration.
- **Drag:** the landing-page hero robot can be picked up and dropped with pointer events. It squashes on drop and springs back to its spot. Interface robots in the simulator are not draggable, so they never wander over controls.
- **Touch devices:** no hover. Tap gives the click reaction. Eyes follow the last touch point and drift back to centre.
- **Edge peeking:** a compact robot occasionally peeks in from the edge of an empty area (for example the empty results state or the side of the setup screen), never over controls.
- **Family moments:** on the landing page the four robots stand together. Now and then two of them look at each other, or one waves at another.
- **Keyboard and screen readers:** robots are decorative (`aria-hidden`), except the avatar picker buttons, which have proper labels and focus styles. Nothing important is shown only through a robot. The text and status messages already carry the meaning.
- **Reduced motion:** robots hold still poses with no floating, following or walking. Expression changes still happen instantly so feedback stays visible.

### Choosing your EmoBot

- **First visit:** the simulator's welcome dialog (shown once per session today) becomes "Pick your EmoBot", with the four robots live, blinking and following the cursor. Choosing one makes it wave. Default: Blue.
  - It keeps the tagline ("Ambot sa imo, EmoBot na ang bahala!") and the three how-to steps under the picker.
  - It still shows once per session (`sessionStorage`), as today. A returning student sees their saved robot already selected and just presses Continue.
  - On a 360px screen the four robots sit in a 2×2 grid so the dialog fits without scrolling past the Continue button. *(builder's call, settled from the review)*
- **Changing it later:** the top app bar shows the chosen robot's head as an avatar button. It opens a small menu with the four robots to switch.
- **Saved** in `prefs.js` as `emobot-bot`, using the same try/catch pattern.
- **The chosen robot** is the chat avatar and the guide robot in the simulator. It shows every emotion itself. Red does not take over for errors: the interface's red error colour carries that meaning, and the robot looks worried.
- **The other three** appear as the family on the landing page and as short cameos. For example, they pop in beside the user's robot to celebrate when a run finishes, then leave. They never cover content.

### Events the robots react to (all exist today)

| Event | User's robot | Notes |
|---|---|---|
| Algorithm picked | curious, then points at the algorithm description | existing chat note stays |
| Process added | happy bounce | |
| Process removed | small surprised blink | |
| Process limit (20) reached | worried | "Add process" already disables |
| Invalid input in the form | worried, points toward the message | message text stays the source of truth |
| Run pressed / loading | focused or loading (on the loading screen, full robot) | |
| Run finished | celebrate; other robots cameo | |
| Engine unreachable / API error | worried, then sad | |
| Results: an idle gap in the Gantt chart | the results robot can point at it when it's in view | static chart; no playback |
| Comparison shown | presents the comparison card; happy | |
| Chat: waiting | neutral, blinking | |
| Chat: request sent | thinking | |
| Chat: typing out the reply | talking (stops when typing ends) | |
| Chat: reply done | happy briefly, then neutral | |
| Chat: rate-limited or failed | worried | |
| Chat: question it can't map (rule-based fallback hit nothing specific) | confused | |

To tell the failed, rate-limited and can't-map chat cases apart, `ask()` in `Simulator.jsx` records which path produced the reply: Gemini, rate-limited, fell back after an error, or a generic rule answer. This is a small logic change, not a new feature. *(builder's call)*
| No activity for about 60 s | sleepy, then sleeps; wakes on return | |

### Screens

- **Landing:** same sections (hero, features, how it works, FAQ, call to action, footer), restyled.
  - The hero gets the full four-robot family with cursor-following eyes, and the Blue robot is draggable.
  - Replace the purple demo Gantt colours with Google colours.
- **Simulator setup:**
  - Top app bar.
  - Algorithm selection as chips or a segmented control. Priority options appear only when Priority is chosen (already true).
  - The process table uses outlined fields.
  - The Run button is the one filled primary action.
  - The user's robot sits in a fixed slot as guide (not floating over content).
- **Loading:** the full user robot in a loading pose. This replaces the PNG.
- **Results:**
  - Gantt chart, averages, per-process table and comparison, restyled as cards.
  - The success snackbar and robot celebration.
  - Advanced detail (the per-process table) can collapse on small screens.
- **Chat panel:** Workspace-style side panel.
  - The header avatar is the user's robot head, driven by the mood controller. This replaces the current CSS `.bot-avatar` animation.
  - Message bubbles are restyled, and the typed-out replies stay.
- **Boot screen** (landing → simulator): restyled white or blue, with the user's robot instead of the PNG.

## Rollout

- All redesign work happens on a branch, `redesign`, not on `main`. Vercel builds a preview URL for each push to that branch, so the professor's URL (`main`) never shows a half-finished mix of old and new.
- The branch merges into `main` once the "Done means" list holds. *(builder's call, settled from the review; the owner can override)*
- Frontend dependencies in `package.json` are all `"latest"`. The first step pins them to the versions in `package-lock.json`, so a surprise upstream release can't break the build mid-redesign. *(builder's call)*

## Left to the builder

- **SVG work:** exact path data, pupil travel distances, easing curves and timing values, within the ranges above.
- **Structure:** how to split the mascot into files, and whether the controller is a hook per robot or a context.
- **Visual details:** exact neutral greys, radii and spacing scale, within the Material-3 direction above.
- **Mascot placement:** which empty states get edge-peeking robots, provided the anti-goals hold.
- **Font:** Google Sans Flex or Roboto, depending on availability on Google Fonts.

## Done means

- Every existing feature works as before:
  - run all four algorithms, the compare view, validation messages and PDF export
  - the chat with Gemini and its fallback, the typed-out replies, the theme and sound toggles
  - the hash routing and the welcome dialog once per session
- **Robots:**
  - All four robots render in all four variants.
  - Every expression and action in the lists above can be triggered. A dev-only gallery page or hash (for example `#mascots`) shows them all for testing.
  - The chosen EmoBot persists across reloads and drives the chat avatar and guide robot.
- **Quality:**
  - No robot overlaps a control at 360px, 768px and 1280px widths.
  - AA contrast holds in light and dark themes.
  - With reduced motion on, nothing moves on its own.
- `npm run build` succeeds, backend tests still pass, and the Vercel deployment works.
