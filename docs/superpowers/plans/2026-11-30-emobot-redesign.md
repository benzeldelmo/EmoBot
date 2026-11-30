# EmoBot Redesign and Mascot Family — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle EmoBot into a white, Google-palette learning tool and add four live, recolourable SVG EmoBots that react to the pointer and to real app events, with a user-chosen companion.

**Architecture:** Pure-JS mascot logic (expressions, gaze maths, blink timing, a mood reducer) in `frontend/src/mascot/`, unit-tested with `node --test`. One React `Mascot` SVG component renders any colour, variant, mood and action from that logic. A `MascotProvider` context runs the reducer and exposes `emit(event)` so screens report events without knowing about animations. Styling stays in plain CSS with tokens on `:root`.

**Tech Stack:** React 19.3.1, Vite 8.3.8, lucide-react 1.74.0, plain CSS, SVG, native pointer events, `node --test` (Node 24). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-30-emobot-redesign-design.md`. Reference art: `docs/superpowers/specs/assets/mascot-ref-family.png` and `mascot-ref-interactive.png`.

## Global Constraints

- **Git:**
  - Work on branch `redesign`. Never commit to `main` during this plan.
  - Push `redesign` after each task so Vercel builds a preview.
- **Dependencies:**
  - No new runtime or dev dependencies. Forbidden: GSAP, MUI, `@material/web`, Lottie, Rive, testing libraries.
  - Animation uses only CSS, SVG, `requestAnimationFrame` and native pointer events.
- **Palette** (exact): Blue `#4285F4`, Red `#EA4335`, Yellow `#FBBC05`, Green `#34A853`.
  - Text and icons on surfaces must meet WCAG AA (4.5:1 for body text, 3:1 for large text and UI glyphs).
  - Never use `#FBBC05` as text on white.
- **Frozen behaviour:** no backend or API changes. The scheduling rules, metric formulas, tie-breaking, `LIMITS` in `data.js` and rate limits stay unchanged.
- **Per-viewer prefs:**
  - These go only through `prefs.js` `read` and `write`, which already have try/catch.
  - Storage key for the chosen bot: `emobot-bot`. Values: `blue`, `red`, `yellow` or `green`. Default: `blue`.
- **Robots and accessibility:**
  - Robots are decorative (`aria-hidden="true"`) and `pointer-events: none`, except where a task says otherwise: the picker buttons, the hero drag robot, and click reactions on the chat avatar and guide.
  - Robots never sit on top of a control, input, chart or text.
- **Reduced motion:**
  - With `prefers-reduced-motion: reduce`, nothing moves on its own: no float, blink, gaze, walk or cameo travel.
  - Expression changes still apply instantly.
- **Keep working:**
  - hash routing (`#app`), the welcome dialog once per session (`sessionStorage` `emobot-welcomed`)
  - typed-out chat replies, the Gemini data-use note, the theme and sound toggles
  - PDF export through `window.print()`
- **Dev-only gallery** at hash `#mascots`, rendered only when `import.meta.env.DEV`.
- **Verification commands:**
  - Frontend tests: `cd frontend && npm test`
  - Build: `cd frontend && npm run build`
  - Backend tests: `cd backend && .venv/bin/python -m unittest`

## Review Focus

1. **Stored bot value is missing, invalid (`"purple"`), or storage throws (private mode).** Expect a fallback to `blue` with no crash. Test in Task 5.
2. **Event spam.** Expect clicking "Add process" 20 times quickly, or double-firing chat events, to leave the robot in one sane state with no growing queue and no stuck animation. Test in Task 4 (one-shot replaces one-shot; the queue length stays at most 1).
3. **Tab hidden or the device asleep.** Expect the sleep timer to measure real elapsed time, not frame count. Coming back after 5 minutes shows a wake-up animation, not 300 queued blinks. Test in Task 4 (`tick` with a large time gap) and Task 3 (blink scheduler returns one delay, not a backlog).
4. **Print/PDF.** Expect robots, cameos, the bot menu and snackbars to be hidden in print, and the results grid to print as before. Checked in Task 7 and Task 10 with the browser's print-media emulation.
5. **Touch devices (no hover, no fine pointer).** Expect tap to give the click reaction, no hover-only information, and gaze to fall back to the centre after a touch ends. Test in Task 3 (`gazeTarget` returns centre for `null` pointer) and checked in Task 10.

---

### Task 1: Pin dependencies and add a test runner

**Files:**
- Modify: `frontend/package.json`
- Create: `frontend/src/mascot/smoke.test.js` (deleted in Task 2)

**Interfaces:**
- Produces: `npm test`, which runs `node --test "src/**/*.test.js"`.

- [ ] **Step 1:** In `frontend/package.json`, replace every `"latest"` with the installed version.
  - Exact versions: `react` `19.3.1`, `react-dom` `19.3.1`, `vite` `8.3.8`, `@vitejs/plugin-react` `6.3.0`, `lucide-react` `1.74.0`.
  - Move `vite` and `@vitejs/plugin-react` to `devDependencies`.
  - Add `"test": "node --test \"src/**/*.test.js\""` to `scripts`.
- [ ] **Step 2:** Create `src/mascot/smoke.test.js` with `test('runner works', () => assert.equal(1 + 1, 2))`, using `node:test` and `node:assert/strict`.
- [ ] **Step 3:** Run `npm install` (so the lockfile matches), then `npm test`. Expected: `pass 1`.
- [ ] **Step 4:** Run `npm run build`. Expected: `✓ built`.
- [ ] **Step 5:** Commit `chore: pin frontend dependencies, add node test runner`.

---

### Task 2: Google design tokens and type

**Files:**
- Modify: `frontend/src/styles.css`, mainly the `:root`, `:root[data-theme="dark"]` and print blocks plus the `@import` on line 1.
- Modify: `frontend/src/data.js` (`blockColors`) and `frontend/src/Landing.jsx` (`demoBlocks` colours).
- Create: `frontend/src/tokens.test.js`.
- Delete: `frontend/src/mascot/smoke.test.js`.

**Interfaces:**
- Produces these CSS custom properties, used by every later task:
  - `--g-blue`, `--g-red`, `--g-yellow`, `--g-green`: the raw palette.
  - `--g-blue-soft` and its siblings: tints for chip and background fills.
  - `--g-blue-ink` and its siblings: AA-safe text and icon colours on `--surface`.
  - Keep the existing names `--accent`, `--accent-hover`, `--accent-soft`, `--accent-ink`, `--err` and `--err-soft`, remapped to Blue and Red so current rules keep working.
  - Add `--ok` and `--ok-soft` (Green).
- `blockColors` becomes six Google-derived fills, each paired with a readable label colour through `colorOf(pid) -> { bg, ink }`. The shape is unchanged.

- [ ] **Step 1: Write the failing test** `src/tokens.test.js`.
  - It reads `styles.css`, extracts the custom properties from `:root` and from `:root[data-theme="dark"]`, and computes WCAG contrast.
  - Assertions:
    - `--ink` on `--surface` is at least 7 in both themes.
    - `--muted` on `--surface` is at least 4.5 in both themes.
    - Each of `--g-blue-ink`, `--g-red-ink`, `--g-yellow-ink` and `--g-green-ink` on `--surface` is at least 4.5 in both themes.
    - `#FFFFFF` on `--accent` is at least 4.5.
    - `--g-blue` is `#4285F4`, `--g-red` is `#EA4335`, `--g-yellow` is `#FBBC05` and `--g-green` is `#34A853`, all in light `:root`.
  - Second test, `blockColors` labels: import `colorOf` from `./data.js`. For `P1`–`P6`, contrast of `ink` on `bg` is at least 4.5.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, because the `--g-*` tokens are missing.
- [ ] **Step 3: Implement the tokens.**
  - Light theme:
    - `--bg` around `#F8F9FA`, `--surface` `#FFFFFF`, `--line` around `#DADCE0`.
    - `--ink` around `#1F1F1F`, `--muted` around `#5F6368`.
  - Dark theme: around `#121212` / `#1E1F20` surfaces, with lighter `*-ink` variants.
  - Font: replace the Nunito `@import` with Google Sans Flex from Google Fonts if it serves, otherwise Roboto. Update `font-family`.
  - Radii: cards `20px`, buttons and chips `999px`.
  - The print block keeps light values.
  - Replace the purple `blockColors` and `demoBlocks` with Google-derived fills.
- [ ] **Step 4:** Run `npm test`. Expected: all pass. Run `npm run build`. Expected: `✓ built`.
- [ ] **Step 5:** Commit `style: Google palette tokens, type and AA contrast test`.

---

### Task 3: Mascot drawing, expressions, gaze and blink

**Files:**
- Create: `frontend/src/mascot/model.js`: colours, variants, expression and action tables, and the pure maths.
- Create: `frontend/src/mascot/Mascot.jsx`: the SVG component.
- Create: `frontend/src/mascot/mascot.css`: keyframes and part transitions, imported by `Mascot.jsx`.
- Create: `frontend/src/mascot/useGaze.js`: one shared pointer listener.
- Create: `frontend/src/mascot/Gallery.jsx`: the dev-only `#mascots` page.
- Modify: `frontend/src/App.jsx`: render `Gallery` when `import.meta.env.DEV && location.hash === '#mascots'`.
- Test: `frontend/src/mascot/model.test.js`.

**Interfaces:**
- Produces, in `model.js`:
  - `COLORS: { blue|red|yellow|green: { body, rim, trim, foot } }`. `trim` and `foot` are the darker shade; `body` and `rim` are the light shades from the reference.
  - `VARIANTS = ['full', 'head', 'compact', 'icon']`.
  - `EXPRESSIONS`: an object keyed by `neutral, happy, thinking, focused, confused, worried, excited, celebrating, sleepy, surprised, sad, frustrated, curious, talking, loading`. Each value is `{ eyes: EyeShape, mouth: MouthShape|null, fx: FxName|null, tilt: number }`.
    - `EyeShape` is one of `pill`, `arc-up` (^ ^), `arc-down`, `half`, `wide`, `dot`, `closed`, `squint`.
    - `FxName` is one of `zzz`, `sweat`, `sparkle`, `question`, `exclaim`, `dots`.
  - `ACTIONS`: keyed by `wave, walk, jump, bounce, point-left, point-right, point-up, point-down, peek, sit, sleep, wake, present, celebrate`. Each value is `{ ms: number, arms: ArmPose|null }`.
  - `gazeTarget(eyeCenter: {x, y}, pointer: {x, y}|null, maxTravel: number) -> {dx, dy}`.
    - Returns `{0, 0}` when `pointer` is `null`.
    - The vector toward the pointer is clamped to `maxTravel`.
  - `headTilt(eyeCenter, pointer, maxDeg = 6) -> number` (degrees).
  - `nextBlinkDelay(rand: () => number) -> { delay: number, double: boolean }`.
    - `delay` is in `[2000, 6000]` ms.
    - `double` is true about 15% of the time (`rand() < 0.15`).
- Produces, in `Mascot.jsx`: `<Mascot color variant mood action track size onClick? className? />`.
  - Defaults: `color='blue'`, `variant='full'`, `mood='neutral'`, `action=null`, `track=true`, `size=120`.
  - The face screen, eyes and mouth keep fixed anchor positions across all expressions.
  - Blinking runs inside the component via `nextBlinkDelay` and `setTimeout`, cleared on unmount.
  - Under reduced motion there is no blink timer, and gaze is fixed at the centre.
- Produces, in `useGaze.js`: `useGaze() -> {x, y}|null`.
  - Module-level single `pointermove`/`pointerdown` listener, throttled with `requestAnimationFrame`.
  - Fan-out to subscribers.
  - After `pointerup` for touch, it resets to `null` after 1200 ms.
  - The listener is removed when the last subscriber unmounts.

- [ ] **Step 1: Write the failing tests** in `model.test.js`:
  - `COLORS` has exactly the keys `blue, red, yellow, green`.
  - `COLORS.blue.trim` is `#4285F4`, `COLORS.red.trim` is `#EA4335`, `COLORS.yellow.trim` is `#FBBC05` and `COLORS.green.trim` is `#34A853`.
  - All 15 expression names exist, and each has a valid `eyes` value from the `EyeShape` list.
  - All 14 action names exist, each with `ms > 0`.
  - `gazeTarget({x: 0, y: 0}, null, 4)` deep-equals `{dx: 0, dy: 0}`.
  - `gazeTarget({x: 0, y: 0}, {x: 100, y: 0}, 4)` gives `dx` of 4 (to 1e-9) and `dy` of 0.
  - `gazeTarget({x: 0, y: 0}, {x: 1, y: 1}, 4)` has length at most 4 and is in the same direction.
  - `headTilt` stays within ±6 for far pointers.
  - `nextBlinkDelay(() => 0)` gives `{delay: 2000, double: true}`.
  - `nextBlinkDelay(() => 0.999)` has `delay` at most 6000 and `double: false`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `model.js`.** Use the reference images for the shades:
  - Blue: light `#A8C7FA`-ish, trim `#4285F4`.
  - Red: light `#F8B4AC`-ish, trim `#EA4335`.
  - Yellow: light `#FDE293`-ish, trim `#FBBC05`.
  - Green: light `#A8DAB5`-ish, trim `#34A853`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Implement `Mascot.jsx`, `mascot.css` and `useGaze.js`.**
  - One `viewBox` (`0 0 200 220`).
  - Group order: shadow, feet, side and top pins, head (dark outline, `rim`, `body`), screen (dark `#202124`-ish rounded rect), glare stroke, `///` marks, eyes group (translated by gaze), mouth, arms, fx.
  - Variants:
    - `head` crops the `viewBox` to the head.
    - `compact` is `full` with simplified pins at sizes up to 48px.
    - `icon` is `head` with no glare or marks.
  - Colours are applied through CSS custom properties on the root `<svg>` (`--m-body` and its siblings) so recolouring needs no redraw.
  - Each action is a CSS class with keyframes.
    - Squash-and-stretch on `jump`, `bounce` and `celebrate`.
    - `walk` steps the feet; `wave`, `point-*` and `present` show an arm.
    - `peek` translates from an edge.
    - `sit` lowers the body onto the feet.
    - `sleep` is closed eyes plus `zzz`; `wake` is a stretch.
  - Idle float and breathing are a slow CSS loop on the root group.
  - Expression changes use transitions of 150–250 ms on the eye and mouth paths, swapping shapes without moving anchors.
- [ ] **Step 6: Implement `Gallery.jsx`** (dev-only).
  - A grid of the 4 colours × 4 variants.
  - A row with every expression and a row with every action, each a button that replays the action.
  - A reduced-motion note.
  - Wire it into `App.jsx` behind `import.meta.env.DEV`.
- [ ] **Step 7: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - Run `npm run dev`, open `http://localhost:5174/#mascots`, and check:
    - All 16 colour and variant cells render.
    - Every expression and action plays.
    - Eyes follow the cursor and blink.
    - With reduced motion emulated, nothing moves on its own.
  - Compare against `docs/superpowers/specs/assets/mascot-ref-family.png`.
- [ ] **Step 8:** Commit `feat: SVG EmoBot mascot with expressions, actions, gaze and blink`.

---

### Task 4: Mood controller

**Files:**
- Create: `frontend/src/mascot/controller.js`: the pure reducer.
- Create: `frontend/src/mascot/MascotProvider.jsx`: the React context, timers and activity listeners.
- Test: `frontend/src/mascot/controller.test.js`.

**Interfaces:**
- Consumes: `EXPRESSIONS` and `ACTIONS` from `model.js`.
- Produces, in `controller.js`:
  - `initialState(now: number) -> State`, where `State = { sustained: Mood, oneShot: {mood, action, until}|null, lastActive: number, asleep: boolean }`.
  - `reduce(state, event, now) -> State`. Events are `{type}` objects. The table is the single source of event-to-mood mapping:

    | `type` | Result |
    |---|---|
    | `algorithm-picked` | one-shot `curious` + `point-right` |
    | `process-added` | one-shot `happy` + `bounce` |
    | `process-removed` | one-shot `surprised` |
    | `process-limit` | one-shot `worried` |
    | `invalid-input` | sustained `worried` + action `point-down` |
    | `input-valid` | sustained back to `neutral` |
    | `run-start` | sustained `loading` |
    | `run-done` | one-shot `celebrating` + `celebrate`; sustained `neutral` |
    | `run-error` | one-shot `worried`, then sustained `sad` |
    | `idle-gap-seen` | one-shot `focused` + `point-left` |
    | `compare-shown` | one-shot `happy` + `present` |
    | `chat-sent` | sustained `thinking` |
    | `chat-typing` | sustained `talking` |
    | `chat-done` | one-shot `happy`; sustained `neutral` |
    | `chat-failed` | one-shot `worried` |
    | `chat-unclear` | one-shot `confused` |
    | `poke` | one-shot `happy` + `bounce` |
    | `double-poke` | one-shot `celebrating` + `celebrate` |
    | `hover` | one-shot `curious` |
    | `activity` | updates `lastActive`; if `asleep`, sets `asleep=false` + one-shot `wake` |

    Every event except `tick` counts as activity.
  - `tick(state, now) -> State`:
    - Clears an expired `oneShot`.
    - Sets `asleep=true` when `now - lastActive >= SLEEP_MS`.
  - `view(state) -> {mood, action}`. Priority: `oneShot` beats `asleep` (`sleepy`/`sleep`), which beats `sustained`.
  - `SLEEP_MS = 60000`.
  - A one-shot's `until` is `now + ACTIONS[action]?.ms ?? 900`.
  - A new one-shot replaces the current one; it never queues.
- Produces, in `MascotProvider.jsx`:
  - `<MascotProvider>` holds one state for the user's robot.
  - It runs `tick` on a 1 s `setInterval` while `document.visibilityState === 'visible'`. Elapsed time uses `performance.now()`.
  - It listens for `pointerdown`, `keydown`, `touchstart` and `visibilitychange` and emits `activity`.
  - `useMascot() -> { mood, action, emit(event) }`.
  - Everything is cleaned up on unmount.

- [ ] **Step 1: Write the failing tests** in `controller.test.js`:
  - `view(initialState(0))` is `{mood: 'neutral', action: null}`.
  - After `process-added` at t=0, `view` gives `{mood: 'happy', action: 'bounce'}`. After `tick` at t=5000, it gives `neutral`.
  - After `chat-sent` then `chat-typing`, the mood is `talking`. After `chat-done` plus a tick past the one-shot, it is `neutral`.
  - **Spam:** apply `process-added` 20 times at t=0..19. The state has exactly one `oneShot` and `view` gives `happy`. After a tick past its `until`, the mood is `neutral`. No array grows anywhere in the state.
  - **Sleep and the tab-hidden gap:** from `initialState(0)`, `tick(s, 59999)` is not asleep and `tick(s, 60000)` is asleep with `view.mood === 'sleepy'`. Then `tick(s, 300000)` is still a single asleep state. Then `reduce(s, {type: 'activity'}, 300001)` gives `asleep: false` and `view.action === 'wake'`.
  - **Priority:** `run-start` (sustained `loading`) then `poke` shows `happy`. After the poke expires, it shows `loading` again.
  - **Unknown event:** `{type: 'nope'}` returns a state where `view` is unchanged, without throwing.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `controller.js` per the interface.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Implement `MascotProvider.jsx`. Add a "fire event" select to `Gallery.jsx`, inside the provider, to drive it by hand.
- [ ] **Step 6:** Run `npm run build`. Expected: `✓ built`. In the gallery, check that events change the live robot and that 60 s idle sends it to sleep.
- [ ] **Step 7:** Commit `feat: mascot mood controller with sleep, priorities and one-shot replacement`.

---

### Task 5: Choose your EmoBot (prefs, welcome picker, top-bar menu)

**Files:**
- Modify: `frontend/src/prefs.js`.
- Create: `frontend/src/mascot/BotPicker.jsx`: four selectable live robots, used in the welcome dialog.
- Create: `frontend/src/mascot/BotMenu.jsx`: the avatar button plus a popover menu.
- Modify: `frontend/src/App.jsx`: hold `bot` state, wrap the app in `MascotProvider`, and pass `bot` and `setBot` down.
- Modify: `frontend/src/Simulator.jsx`: the `Welcome` component (lines about 44–72).
- Test: `frontend/src/prefs.test.js`.

**Interfaces:**
- Consumes: `Mascot` (Task 3) and `COLORS` keys.
- Produces:
  - `prefs.js`:
    - `BOTS = ['blue', 'red', 'yellow', 'green']`.
    - `initialBot() -> Bot`: reads `emobot-bot`, returns it if it's in `BOTS`, otherwise `'blue'`.
    - `saveBot(bot: Bot) -> void`: ignores values not in `BOTS`.
  - `<BotPicker value onChange />`: a radio group of four buttons.
    - Each button shows `<Mascot variant="full" color>` plus a name (Blue Bot, Red Bot, Yellow Bot, Green Bot) and a role line from the reference: Guide, Alerts, Thinking, Success.
    - The chosen robot plays `wave`.
    - The group is a 2×2 grid at widths of 480px and below.
  - `<BotMenu value onChange />`: a 40px head avatar button in the top bar.
    - It opens a menu with the four heads (`role="menu"`, arrow-key and Escape support).
    - The selection calls `onChange`.
- The `Welcome` dialog:
  - Title "Pick your EmoBot".
  - `BotPicker` first, then the existing tagline "“Ambot sa imo, EmoBot na ang bahala!”" and the three steps, unchanged.
  - The Continue button.
  - Still once per session through the existing `seenWelcome()`.

- [ ] **Step 1: Write the failing tests** in `prefs.test.js`. Stub `globalThis.localStorage` per test.
  - Missing key: `initialBot()` is `'blue'`.
  - Stored `'green'`: `initialBot()` is `'green'`.
  - Stored `'purple'`: `initialBot()` is `'blue'`.
  - A `localStorage` getter that throws: `initialBot()` is `'blue'` and nothing throws.
  - `saveBot('red')` stores `'red'`.
  - `saveBot('purple')` stores nothing.
  - `saveBot` with a throwing `setItem`: no throw.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the `prefs.js` additions with the existing `read` and `write` helpers. The module must import cleanly in Node: guard the `window` access in `initialTheme` and the audio code behind call time, not import time.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Implement `BotPicker`, `BotMenu`, the `App` wiring and the `Welcome` change.
- [ ] **Step 6: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - In dev, the first open of `#app` shows the picker. Choose Green, reload and open a new tab: Green persists, the welcome shows once per session, and the top-bar avatar is Green.
  - With localStorage disabled (private window), the picker still works for the session.
- [ ] **Step 7:** Commit `feat: choose your EmoBot (welcome picker, top-bar menu, saved preference)`.

---

### Task 6: Simulator shell and setup screen

**Files:**
- Modify: `frontend/src/Simulator.jsx`: the `sim-bar` header (about line 238), the setup view (about lines 263–330) and the event emits.
- Modify: `frontend/src/styles.css`: top app bar, chips or segmented control, outlined fields, guide slot.

**Interfaces:**
- Consumes: `useMascot().emit` (Task 4), `BotMenu` and `bot` (Task 5), `Mascot` (Task 3), `problemsFor` and `LIMITS` (existing).
- Produces:
  - The top app bar holds the logo (`Mascot variant="icon"` in the user's colour plus "EmoBot"), the step indicator, the theme and sound toggles, then `BotMenu` at the far right.
  - The guide robot: `<Mascot variant="compact" color={bot} {...useMascot()} />` in a fixed-size slot beside the Run bar (no layout shift). It is clickable: a click emits `poke`, a double-click emits `double-poke`, and `pointerenter` (mouse only, `e.pointerType === 'mouse'`) emits `hover`.

- [ ] **Step 1: Restyle.**
  - The algorithm picker becomes a chip or segmented row.
  - Priority options appear only for Priority (existing behaviour).
  - The process table uses outlined fields.
  - Run is the single filled primary button.
  - "Add process" is a tonal button.
- [ ] **Step 2: Emit events.**

  | Trigger | Event |
  |---|---|
  | `pickAlgorithm` | `algorithm-picked` |
  | `addProcess` succeeds | `process-added` |
  | `addProcess` at `LIMITS.processes` | `process-limit` |
  | `removeProcess` | `process-removed` |
  | `issues.length` goes from 0 to more than 0 | `invalid-input` |
  | `issues.length` goes from more than 0 to 0 | `input-valid` |

  Detect the `issues.length` changes with a `useEffect` on `issues.length > 0`.
- [ ] **Step 3: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - In dev at 360, 768 and 1280px widths:
    - Nothing overlaps.
    - Typing `101` as a burst makes the guide look worried and point, and the red message shows.
    - Fixing it returns the guide to neutral.
    - Adding to 20 processes disables the button and the guide looks worried.
    - Clicking "Add process" rapidly shows one bounce at a time.
- [ ] **Step 4:** Commit `feat: Workspace-style simulator setup with reacting guide EmoBot`.

---

### Task 7: Loading, results, comparison and cameos

**Files:**
- Modify: `frontend/src/Simulator.jsx`: the loading view, the results view, the `Gantt` component (lines about 11–40) and `runAll`.
- Create: `frontend/src/mascot/Cameo.jsx`: the other three robots pop in beside the user's robot, then leave.
- Modify: `frontend/src/styles.css`: cards, snackbar, print rules.

**Interfaces:**
- Consumes: `emit`, `Mascot`, `bot`, `BOTS`.
- Produces:
  - `<Cameo bot show />` renders the three `BOTS` other than `bot` as `compact` robots with `celebrate`.
    - It sits in the results header's reserved slot, `position: absolute` inside that slot, `pointer-events: none`.
    - It lasts 1800 ms, then unmounts. With reduced motion it is skipped entirely.
  - A snackbar: `role="status"`, bottom-left, auto-hides after 4 s. It shows "Simulation complete" or the error text.

- [ ] **Step 1:** In `runAll`, emit `run-start` before the fetch, `run-done` on success (plus a cameo and the snackbar), and `run-error` in the `catch`. The existing `say()` and `sfx` calls stay.
- [ ] **Step 2: Loading and results views.**
  - The loading view shows `<Mascot variant="full" mood="loading">` in the user's colour, replacing `bot-head.webp`.
  - The results header holds the user's robot. When a Gantt `IDLE` segment exists and the chart scrolls into view, emit `idle-gap-seen` once per run, using an `IntersectionObserver` on the chart.
  - The comparison card, on first view, emits `compare-shown`.
- [ ] **Step 3: Restyle.**
  - Results become cards (Gantt, averages, per-process table, comparison).
  - The Gantt chart uses `colorOf` from Task 2.
  - The per-process table sits in a `<details open>` that starts collapsed at 600px and below.
- [ ] **Step 4: Print rules.** Hide `.mascot`, `.cameo`, `.snackbar` and the bot menu in `@media print`. Keep the existing results grid.
- [ ] **Step 5: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - In dev:
    - Run FCFS on the default processes: loading robot, then results, the cameo trio, celebrate and the snackbar.
    - Stop the backend and run again: the robot looks worried then sad, and the error shows.
    - A run with an idle gap (P1 AT 0 BT 2, P2 AT 5 BT 1) makes the robot point once.
    - Print preview: no robots, and the layout is as before.
- [ ] **Step 6:** Commit `feat: results, loading and celebration cameos driven by run events`.

---

### Task 8: Chat panel avatar and reply classification

**Files:**
- Modify: `frontend/src/data.js`: add `classifyReply` and `isGenericAnswer`.
- Modify: `frontend/src/Simulator.jsx`: the `ask()` function (about lines 200–222), the `Typed` callbacks and the chat header (about line 420).
- Modify: `frontend/src/styles.css`: chat panel restyle. Remove the `.bot-avatar`, `float`, `ponder` and `chatter` rules.
- Test: `frontend/src/data.test.js`.

**Interfaces:**
- Produces, in `data.js`:
  - `isGenericAnswer(text: string) -> boolean`: true only for `answerFor`'s final fallback string.
  - `classifyReply({ ok: boolean, status: number|null, threw: boolean, usedGemini: boolean, ruleText: string }) -> 'gemini' | 'rate-limited' | 'failed' | 'unclear' | 'rule'`, checked in this order:

    | Condition | Result |
    |---|---|
    | `usedGemini && ok` | `'gemini'` |
    | `status === 429` | `'rate-limited'` |
    | `threw \|\| (usedGemini && !ok)` | `'failed'` |
    | `isGenericAnswer(ruleText)` | `'unclear'` |
    | otherwise | `'rule'` |

- [ ] **Step 1: Write the failing tests** in `data.test.js`:
  - `isGenericAnswer(answerFor('xyz'))` is `true`.
  - `isGenericAnswer(answerFor('waiting'))` is `false`.
  - Each `classifyReply` row above gives its result.
  - Gemini off and a specific rule answer gives `'rule'`.
  - Gemini off and the generic answer gives `'unclear'`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement both functions in `data.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Wire the chat.**
  - In `ask()`: emit `chat-sent` before the fetch. After the reply, map `classifyReply(...)`:
    - `'failed'` and `'rate-limited'` emit `chat-failed`.
    - `'unclear'` emits `chat-unclear`.
    - The others emit nothing yet.
  - `Typed` `onTick`, on the first tick, emits `chat-typing`. `onDone` emits `chat-done`.
  - The chat header avatar becomes `<Mascot variant="head" color={bot} {...useMascot()} size={40} />`, clickable (emits `poke`).
  - The `asking` and `answering` status text stays.
  - Keep the Gemini data-use note.
- [ ] **Step 6: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - In dev, ask "What is SRTF?": thinking, then talking while text types, then happy, then neutral.
  - Ask "asdf" with the backend stopped: confused.
  - Send 11 questions in a minute: the 11th looks worried with the rate-limit message.
- [ ] **Step 7:** Commit `feat: chat avatar reacts to thinking, talking, failure and unclear questions`.

---

### Task 9: Landing page, boot screen, favicon and old asset removal

**Files:**
- Modify: `frontend/src/Landing.jsx`: hero, the three sections' visuals and the call to action.
- Modify: `frontend/src/App.jsx`: the boot screen (about line 55).
- Create: `frontend/src/mascot/Family.jsx`: the four robots with family moments.
- Create: `frontend/src/mascot/useDrag.js`: pointer-event drag with spring-back.
- Replace: `frontend/public/favicon.png` with `frontend/public/favicon.svg` (the Blue `icon` variant, exported from the same paths), and update `index.html`.
- Delete: `frontend/public/bot/` (all six files), once `grep -rn "/bot/" frontend/src frontend/index.html` returns nothing.

**Interfaces:**
- Consumes: `Mascot`, `useGaze`, `BOTS`.
- Produces:
  - `<Family />` renders four `full` robots in a row.
    - Every 8–14 s, a random pair turns their gaze toward each other for 1.2 s. Alternatively, one plays `wave` while its neighbour plays `curious`.
    - Disabled under reduced motion.
  - `useDrag(ref) -> { dragging: boolean, style }`.
    - Pointer capture. While dragging, the robot moves with the pointer.
    - On release it squashes (`jump`) and springs back to its origin over 400 ms.
    - Touch is supported through pointer events.
  - On the landing hero, only the Blue robot is draggable.

- [ ] **Step 1: Restyle the landing page.**
  - White hero with the `Family`.
  - Feature tiles and FAQ as Material cards.
  - Google-colour demo Gantt (already re-coloured in Task 2).
  - One compact robot peeks from the right edge of the "Ready when you are" call to action, once, when it scrolls into view.
- [ ] **Step 2: Boot screen.** White, with the user's robot (`full`, `walk`) and a blue progress bar.
- [ ] **Step 3:** Favicon SVG and `index.html` link. Remove all `/bot/` references, then delete `public/bot/`.
- [ ] **Step 4: Verify.**
  - Run `npm run build`. Expected: `✓ built`. `grep -rn "/bot/" frontend/src frontend/index.html` returns no matches.
  - In dev:
    - The hero robots follow the cursor and blink, and family moments happen.
    - The Blue robot drags and springs back with mouse and with touch emulation.
    - The "Open simulator" button stays clickable while a robot is mid-drag nearby.
- [ ] **Step 5:** Commit `feat: landing family, boot screen and SVG favicon; drop old PNG robots`.

---

### Task 10: Whole-app check, preview and handoff

**Files:**
- Modify: only what the checks below expose.
- Modify: `README.md`, project-structure block only, to list the `frontend/src/mascot/` files.

- [ ] **Step 1:** Run `npm test` (all pass), `npm run build` (`✓ built`) and `cd ../backend && .venv/bin/python -m unittest` (`OK`).
- [ ] **Step 2: Checks at 360, 768 and 1280 widths,** in light and dark themes:
  - No robot overlaps a control.
  - Contrast tokens test still passing.
  - Every existing feature works:
    - all four algorithms, Priority options, compare, PDF export
    - chat with and without Gemini, theme and sound toggles
    - `#app` routing, and the welcome once per session
- [ ] **Step 3: Reduced motion** (browser emulation): nothing moves on its own, and expressions still change.
- [ ] **Step 4: Touch** (mobile emulation): tap gives the poke reaction, there's no hover-only information, and the gaze recentres after touch.
- [ ] **Step 5:** Push the branch: `git push -u origin redesign`. Note the Vercel preview URL from `npx vercel ls emobot-cpu-scheduler` (the `redesign` row) and give it to the owner.
- [ ] **Step 6:** Commit any fixes as `fix: redesign polish from whole-app check`. Merging to `main` waits for the owner's approval of the preview.
