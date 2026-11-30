# EmoBot Brand Round Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the four EmoBots the brand: redraw them like the owner's samples, rebuild the landing page around them, add an interactive "Meet the EmoBots" stage, add a fly-through-smoke "Start simulating" transition, and redesign the modals, all with no roles on the robots.

**Architecture:** The existing SVG `Mascot` keeps its props and gains arms, poses, new eye shapes and effects. Pose and transition data live in pure modules that `node --test` covers; React components only render them. The landing page is rebuilt section by section on the existing tokens.

**Tech Stack:** React 19.3.1, Vite 8.3.8, plain CSS, SVG, `node --test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-30-emobot-brand-round-design.md`. It builds on `docs/superpowers/specs/2026-11-30-emobot-redesign-design.md`. Reference art lives in `docs/superpowers/specs/assets/brand-*.png`.

## Global Constraints

- **Git:**
  - Work on branch `redesign`; never commit to `main`.
  - Push `redesign` only at the end (Task 6).
- **Dependencies:** none new. Use only CSS, SVG, `requestAnimationFrame`, pointer events and timers.
- **Palette:** exact Google colours `#4285F4`, `#EA4335`, `#FBBC05`, `#34A853`. Outline `#202124`.
  - Text must meet WCAG AA; `src/tokens.test.js` must stay green.
- **No robot roles anywhere in the UI:**
  - The words "Guide", "Alerts", "Thinking" and "Success" never appear as labels for a bot.
  - Names are "Blue Bot", "Red Bot", "Yellow Bot" and "Green Bot".
- **Mascot API stays compatible.** Every existing call site keeps working: `color`, `variant`, `mood`, `action`, `seq`, `track`, `lookAt`, `size`, and the handlers.
- **Robots and accessibility:**
  - Robots stay `aria-hidden`.
  - Interactive bits are real buttons or radios with labels.
  - Robots never cover controls or text. The overlap check from the previous plan (Task 10) must pass at 360, 768 and 1280px.
- **Reduced motion:** nothing moves on its own; the launch transition becomes a 200 ms fade.
- **Verification commands:**
  - `cd frontend && npm test`
  - `npm run build`
  - Screenshots via `/private/tmp/claude-501/-Users-benzeldelmo/3c48cb84-fd78-4021-8b60-cbf7418b63e5/scratchpad/shot.mjs`

## Review Focus

1. **Launch transition triggered twice** (double-click "Start simulating", or Back during the smoke). Expect one transition, the app ending on the hash's page, and no stuck overlay. Test in Task 3.
2. **"Make this my EmoBot" with blocked storage.** Expect the in-memory choice to still apply for the session, with no crash. Already covered by the `prefs` tests; Task 5 wires `setBot`, not `saveBot` directly.
3. **Keyboard-only visitor on the Meet stage and in the welcome dialog.**
   - Every colour and action is reachable by keyboard.
   - Tab never leaves an open dialog; Escape closes it.
   - Test the focus-cycle helper in Task 2.
4. **Phone (360px):** the hero cluster, Meet stage and welcome dialog fit with no horizontal scroll, and Continue/Start stay visible. Checked in Task 6.
5. **Dark mode:** robots, stage backgrounds and smoke stay visible, and the smoke must not flash white text on white. Checked in Task 6.

---

### Task 1: EmoBot v2 drawing (arms, poses, faces, effects)

**Files:** modify `frontend/src/mascot/model.js`, `Mascot.jsx`, `mascot.css` and `Gallery.jsx`; test `frontend/src/mascot/model.test.js`.

**Interfaces:**
- Produces, in `model.js`:
  - `EYE_SHAPES` gains `'wink'` (left `>`, right pill) and `'smirk'` (both half-lidded, angled).
  - `POSES = ['rest', 'wave', 'cheer', 'point-left', 'point-right', 'point-up', 'point-down', 'hold', 'cross', 'fly']`.
  - `ACTIONS[*].arms` is now a `POSES` member (rest replaces `null`):

    | Action | Arms |
    |---|---|
    | `wave` | `wave` |
    | `jump`, `celebrate`, `wake` | `cheer` |
    | `point-*` | the matching `point-*` |
    | `present` | `hold` |
    | all others | `rest` |

  - Add action `fly` (`{ ms: 1400, arms: 'fly' }`).
  - FX names gain `'trail'`, `'dust'` and `'smoke'`.
- Produces, in `Mascot.jsx`: a new optional `pose` prop (a `POSES` member) that overrides the action's arms. It's used for static group art.
  - Arms are always drawn on `full` and `compact` (rest pose at the sides).
  - The `head` and `icon` variants still have no arms.
- Drawing:
  - Saturated body: the mid tone is `COLORS[c].body`, made more saturated than v1.
  - Highlight, the lower band in the exact Google colour, and a 6px outline.
  - Three chunky rounded top pins (about 22×30), two rounded side pins per side.
  - Mitten arms: a rounded capsule plus a round mitt.
  - Stubby feet.

- [ ] **Step 1: Write the failing tests** in `model.test.js`:
  - `EYE_SHAPES` includes `'wink'` and `'smirk'`.
  - `POSES` deep-equals the list above.
  - Every `ACTIONS[a].arms` is in `POSES`.
  - `ACTIONS.fly.ms > 0`.
  - `ACTIONS.wave.arms === 'wave'`.
  - `ACTIONS.bounce.arms === 'rest'`.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Update `model.js`. Saturate `COLORS` (Blue body `#7BAAF7`, Red `#F28B82`, Yellow `#FDD663`, Green `#81C995`; `trim` stays the exact Google colour).
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Then update the `COLORS` assertions only if the hex format test needs it (it shouldn't).
- [ ] **Step 5:** Redraw `Mascot.jsx` and `mascot.css`.
  - Arm poses are CSS classes `pose-<name>` on the root.
  - Add the `wink` and `smirk` eyes.
  - Add `trail` (a swoosh path in the trim colour), `dust` (two grey cloud puffs under the feet) and `smoke` (white puffs).
  - Keep `transform-box: fill-box` and the action keyframes.
- [ ] **Step 6:** In `Gallery.jsx`, add a "Poses" row (all `POSES` for blue). Screenshot `#mascots` at 1280px and compare against `docs/superpowers/specs/assets/brand-pose-*.png`. Expected: arms visible, chunky pins, saturated bodies.
- [ ] **Step 7:** Run `npm run build`. Expected: `✓ built`. Commit `feat: EmoBot v2 drawing with arms, poses, new faces and effects`.

### Task 2: No roles, and the modals (welcome stage, menu, focus)

**Files:** modify `frontend/src/mascot/BotPicker.jsx`, `BotMenu.jsx`, `frontend/src/Simulator.jsx` (`Welcome`), `styles.css`, and `Controls.jsx` (theme toggle `aria-pressed`). Create `frontend/src/focus.js` and test `frontend/src/focus.test.js`.

**Interfaces:**
- `focus.js`:
  - `nextFocus(count: number, current: number, back: boolean) -> number` wraps around. With `current === -1` it goes to 0, or to `count - 1` when `back` is true.
  - `trapTab(e: KeyboardEvent, container: HTMLElement) -> void` keeps Tab inside `container` using `nextFocus` over its focusable elements.
- `BOT_INFO` becomes `{ blue: { name: 'Blue Bot' }, ... }`, with no `role`.
- `BotPicker`:
  - The stage shows all four `full` bots side by side, about 96px, in a 2×2 grid at 480px and below.
  - The picked bot gets `action="wave"`, `mood="happy"` and a `translateY(-6px)` step-forward; the others get `lookAt` pointed toward it.
  - Name labels sit under each bot. It's still a radio group with arrow keys.
- `Welcome`:
  - Title "Pick your EmoBot", one intro line, the picker, the tagline, the three steps, and Continue.
  - The duplicate "Your learning assistant…" line is removed.
  - It traps Tab via `trapTab` and returns focus to the previously focused element on close.
- `BotMenu`:
  - The menu title moves outside `role="menu"` (rendered as the menu's `aria-label` only).
  - The menu closes on Tab out (`onBlur` when `relatedTarget` is outside the wrapper).
- `ThemeToggle` gets `aria-pressed={dark}`.

- [ ] **Step 1: Write the failing tests:**
  - `focus.test.js`:
    - `nextFocus(3, 2, false) === 0`
    - `nextFocus(3, 0, true) === 2`
    - `nextFocus(3, -1, false) === 0`
    - `nextFocus(3, -1, true) === 2`
  - `roles.test.js` (create it): read `BotPicker.jsx` and `BotMenu.jsx` as text and assert that neither matches `/\b(Guide|Alerts|Thinking|Success)\b/`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, because the module is missing and the role words are present.
- [ ] **Step 3:** Implement `focus.js`, remove the roles, and redo `BotPicker`, `BotMenu`, `Welcome` and `ThemeToggle` as above.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Screenshot the welcome dialog at 1280 and 360 (360 via the 360px viewport in `shot.mjs`).
  - Expected: four bots, names only, Continue visible at 360×800.
  - Tab from Continue wraps to the first bot (check via `--js` dispatching Tab and reading `document.activeElement`).
- [ ] **Step 6:** Commit `feat: role-free EmoBot picker stage, menu and dialog focus trap`.

### Task 3: "Start simulating" launch transition

**Files:** create `frontend/src/mascot/launch.js`, `frontend/src/mascot/LaunchTransition.jsx` and test `frontend/src/mascot/launch.test.js`; modify `frontend/src/App.jsx` (replaces the boot screen) and `styles.css` (removes the `.boot*` rules).

**Interfaces:**
- `launch.js`:
  - `launchTimeline(reduced: boolean) -> { swapAt: number, endAt: number }`.
    - Reduced motion: `{ swapAt: 100, endAt: 200 }`.
    - Otherwise: `{ swapAt: 1100, endAt: 1700 }`.
  - `canLaunch(phase: 'idle' | 'running') -> boolean` is true only for `'idle'`.
- `LaunchTransition`, given `{ bot, reduced }`:
  - Renders the four bots: the user's bot first, all `pose="fly"`, with `trail` effects. They fly up off the top of the viewport over 300–1100 ms.
  - About 14 white smoke puffs (SVG circles, light theme `#FFFFFF`, dark theme `var(--surface)`) rise from below and cover the screen by 1100 ms, then keep rising and fade out by 1700 ms.
  - A full-screen, `pointer-events: all` overlay with `role="status"` and the text "Starting EmoBot…" (visually hidden).
- `App`:
  - On the `#app` hashchange, it starts only if `canLaunch(phase)`.
  - It swaps the page at `swapAt` and unmounts the overlay at `endAt`.
  - If the hash returns to the landing page mid-transition, the swap target follows the current hash at `swapAt`. No stuck overlay: the overlay always unmounts at `endAt`.

- [ ] **Step 1: Write the failing tests** in `launch.test.js`:
  - the two `launchTimeline` results above
  - `canLaunch('idle') === true`
  - `canLaunch('running') === false`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `launch.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Implement `LaunchTransition.jsx`, the CSS keyframes and the `App` wiring.
- [ ] **Step 6: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - With motion on, capture the landing → `#app` transition at 400 ms (bots mid-flight), 1000 ms (smoke covering) and 1600 ms (simulator revealing).
  - Click "Start simulating" twice within 100 ms: only one overlay exists (`document.querySelectorAll('.launch').length <= 1`).
  - With reduced motion: a fade, no flying.
- [ ] **Step 7:** Commit `feat: EmoBots fly up through rising smoke when starting the simulator`.

### Task 4: Landing page rebuild

**Files:** modify `frontend/src/Landing.jsx` and `styles.css` (the landing section); remove `Family.jsx` only if it ends up unused (it shouldn't; the hero cluster reuses it).

**Interfaces:**
- Consumes `Mascot` (`pose`, `lookAt`), `useDrag`, `BOTS`, and the `bot` prop.
- `Family` gains a `layout="cluster"` mode: overlapping and posed.

  | Bot | Size | Pose | Mood | Notes |
  |---|---|---|---|---|
  | blue | 180 | wave | happy | front |
  | red | 140 | point-right | — | wink face |
  | yellow | 140 | cheer | — | sparks, jumping loop when motion is on |
  | green | 140 | hold | — | — |

  - Hover makes a bot curious; click makes it jump.
  - The wrapper has `role="img"` and `aria-label="The four EmoBots: Blue, Red, Yellow and Green"`. The visual hint is `aria-hidden`.
- Sections and copy follow spec §3 exactly:
  - The nav CTA is "Start simulating". Nav links are Simulator, How it works and FAQ.
  - Hero badge "CPU scheduling learning buddy".
  - H1 "CPU scheduling, made <span>visible</span>." with the span in `--g-blue-ink`.
  - Feature strip: "Simulate four algorithms", "Compare them side by side", "Export a one-page PDF".
  - "See it in action" demo window, without traffic-light dots.
  - A `<MeetStage />` placeholder slot, filled in Task 5.
  - How it works: three steps with arrows, a bot beside each step (Blue, Red, Yellow) and numbers coloured in Google ink colours.
  - FAQ unchanged.
  - Closer "Ready to start?" with the four bots waving (`Family` row, `pose="wave"`).
  - The footer drops "PT 101 Topic 1".
- **Type scale tokens** on `:root`: `--fs-12`, `--fs-14`, `--fs-16`, `--fs-18`, `--fs-22`, `--fs-28`, `--fs-40`, and `--fs-hero: clamp(40px, 6vw, 72px)`. The landing uses only these.
- Nav toggles and CTA are at least 44px tall.

- [ ] **Step 1:** Rebuild `Landing.jsx` and the CSS.
- [ ] **Step 2: Verify.**
  - Run `npm test` (PASS) and `npm run build` (`✓ built`).
  - Take full-page screenshots at 1280 and 390 and compare against `brand-landing-sample.png`.
  - Run the overlap check and the font-size count from the previous plan's Task 10.
  - Expected: no overlaps, at most 9 distinct landing font sizes, and no horizontal scroll at 360.
- [ ] **Step 3:** Commit `feat: landing page built around the EmoBot family`.

### Task 5: Meet the EmoBots interactive stage

**Files:** create `frontend/src/mascot/MeetStage.jsx`; modify `Landing.jsx` (to render it), `App.jsx` (to pass `onBot` to `Landing`) and `styles.css`.

**Interfaces:**
- `<MeetStage bot onBot />`:
  - Local `color` state starts at `bot`.
  - One `full` `Mascot` at 200px, using `useDrag` (springs back, jumps on drop), with the eyes tracking.
  - Click pokes (happy bounce); double-click celebrates.
  - Colour swatches: a `role="radiogroup"` with four `role="radio"` buttons (accessible names "Blue", "Red", "Yellow", "Green"). Changing the colour plays a `bounce` (seq bump).
  - Action buttons:

    | Button | Mood | Action |
    |---|---|---|
    | Wave | — | `wave` |
    | Jump | — | `jump` |
    | Dance | `celebrating` | `celebrate` |
    | Think | `thinking` | (none) |
    | Sleep | `sleepy` | `sleep` |

  - "Make this my EmoBot" calls `onBot(color)`. It shows "Saved as your EmoBot" for 2 s and plays happy + `jump`. When `color === bot`, the button reads "This is your EmoBot" and is disabled.
- Section heading "Meet the EmoBots", with the subline "Pick a colour, then play. Your pick follows you into the simulator."

- [ ] **Step 1:** Implement it and wire `onBot` through `App` → `Landing` → `MeetStage`.
- [ ] **Step 2: Verify.**
  - Run `npm run build`. Expected: `✓ built`.
  - Screenshot the section.
  - Via `--js`: click the Red swatch, and the stage bot's class contains `--m-trim:#EA4335` (or its style does). Click "Make this my EmoBot", and `localStorage['emobot-bot'] === 'red'`.
  - Keyboard: Tab reaches the swatches and the actions.
- [ ] **Step 3:** Commit `feat: interactive Meet the EmoBots stage`.

### Task 6: Whole-round check, review, preview

- [ ] **Step 1:** Run `npm test`, `npm run build`, and the backend `unittest`. Expected: all green.
- [ ] **Step 2: Checks at 360, 768 and 1280px, in light and dark:**
  - landing, welcome dialog, simulator setup and results
  - the overlap check
  - a role-word grep across `src` (only unrelated hits)
  - reduced motion: no self-motion, and the launch is a fade
- [ ] **Step 3:** Run the final whole-branch review: a fresh reviewer on the most capable model, given this plan's Review Focus. Then one fix pass.
- [ ] **Step 4:** Push `redesign` and report the preview URL `https://emobot-cpu-scheduler-git-redesign-juan-codes.vercel.app`.
