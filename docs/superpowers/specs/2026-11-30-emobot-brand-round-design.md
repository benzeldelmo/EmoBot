# EmoBot brand round — design

Date: 2026-11-30 · Status: draft for approval · Builds on `2026-11-30-emobot-redesign-design.md` (branch `redesign`)

## Intent

The four EmoBots become the brand, not decoration. This round follows the landing-page critique (23/32; top issues: the bots aren't the brand, and the drawing is stiff next to the owner's samples) and the owner's requests:

- No roles on the robots: they are just EmoBots.
- EmoBots are the main brand.
- Better modal windows.
- A "Start simulating" transition where the bots fly off through smoke rising upward.
- An interactive "Meet the EmoBots" section where you can change colours and play with them.

**Reference art** (owner's samples), in `docs/superpowers/specs/assets/`:
- `brand-landing-sample.png`: the landing layout.
- `brand-pose-group.png`, `brand-pose-action.png`, `brand-pose-flying.png`: the poses.

## Owner decisions (from the critique questions)

1. **Robot art:** match the samples.
2. **Hero:** laid out like the landing sample.
3. **Scope:** all critique issues (P0–P3) plus every request above.

## Approaches

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | Redraw the existing SVG `Mascot` (one component, four colours, same props) and rebuild the landing page, welcome dialog and transition on top of it | Every screen upgrades at once; the props, controller and tests stay | **My call** |
| B | Ship the sample PNGs as static images | Fast, but no expressions, no recolouring, no reaction to events, and no "change colours". It fails the request and the earlier spec ("no static assets when animation can do it") | Rejected |
| C | Add an animation runtime (Lottie or Rive) for the flying and smoke scenes | Richer motion, but a new dependency and external authoring, against the earlier spec | Rejected |

## Design

### 1. EmoBot v2 drawing (`mascot/Mascot.jsx`, `model.js`, `mascot.css`)

- **Body:** saturated, like the samples.
  - The body uses a mid tone of each Google colour, with a lighter top-left highlight and a darker lower band in the exact Google hex.
  - Thick dark outline (`#202124`).
- **Pins:** three chunky rounded pins on top, two rounded side pins per side.
- **Arms:** always-visible mitten arms with a rest pose at the sides. Poses: wave, cheer (both up), point (four directions), hold (in front, can carry a small card), cross (arms folded), fly (both forward). The current actions map onto these.
- **Feet:** stubby rounded feet in the darker shade.
- **Face:** the same expression set. Add `wink` (> ▮) and `smirk` eye shapes so the group poses can match the samples.
- **Effects layer:** sparks (existing), plus:
  - motion trail (curved swoosh in the bot's colour)
  - dust puff (ground clouds)
  - smoke puffs (for the transition)
- **API unchanged** (`color`, `variant`, `mood`, `action`, `seq`, `track`, `lookAt`), plus an optional `pose` for static group art.

### 2. No roles anywhere

- Remove the Guide / Alerts / Thinking / Success lines from `BotPicker` and `BotMenu`.
- Names stay: Blue, Red, Yellow, Green.

### 3. Landing page (`Landing.jsx`)

Order, following the landing sample:

1. **Nav:** EmoBot mark + "EmoBot", links (Simulator, How it works, FAQ), theme and sound toggles, and one CTA, "Start simulating".
   - All tap targets are at least 44px.
2. **Hero, left:**
   - a small badge: "CPU scheduling learning buddy"
   - H1 "CPU scheduling, made **visible**." ("visible" in blue)
   - a subtitle
   - two buttons, "Start simulating" (primary) and "See how it works"
   - the "Ambot sa imo, EmoBot na ang bahala!" tagline, given more weight (not small grey italic)
3. **Hero, right:** a large overlapping cluster of all four bots, about 45% of the width.
   - Each bot has its own pose and face: blue waving in front, red pointing, yellow jumping with sparks, green holding a mini Gantt card.
   - The eyes follow the cursor. Hovering a bot makes it curious; clicking makes it jump.
   - The whole cluster is labelled once for screen readers ("The four EmoBots: Blue, Red, Yellow and Green"), and the visual hint is hidden from them.
4. **Feature strip:** three cards with icons.
   - "Simulate four algorithms"
   - "Compare them side by side"
   - "Export a one-page PDF"
5. **"See it in action":** the existing demo window, with the cliché traffic-light dots removed.
6. **"Meet the EmoBots"** (interactive; see section 4).
7. **How it works:** three steps with arrows, a different bot beside each step, and step numbers in the four colours.
8. **FAQ:** unchanged content.
9. **Closer:** "Ready to start?", with the whole family waving and a primary "Start simulating" button.
10. **Footer:** drops "PT 101 Topic 1" from the visible strapline and keeps the group name.

**Copy changes:**
- "Everything the project asks for." becomes a student-gain heading.
- One CTA label, "Start simulating", everywhere.

**Type:** consolidate to one scale of about 8 sizes (12, 14, 16, 18, 22, 28, 40, and clamp up to 72).

### 4. Meet the EmoBots (interactive)

- **Stage:** one large bot on a light stage.
- **Colour swatches:** four swatches (Blue / Red / Yellow / Green) recolour it live, with a quick squash-and-pop on change.
- **Action buttons:** Wave, Jump, Dance (celebrate), Think, Sleep. Each plays on the stage bot.
- **Direct play:** the eyes follow the cursor, a click pokes it, a double-click celebrates, and the bot can be dragged and springs back.
- **"Make this my EmoBot":** saves the colour through `saveBot`, the same preference the simulator uses, and confirms with a happy bounce.
- **Accessibility:**
  - The swatches are a radio group, and the actions are buttons.
  - Everything is reachable by keyboard, so playing doesn't depend on a pointer.
  - Under reduced motion the actions show the end pose with no movement.

### 5. "Start simulating" transition (`App.jsx`, new `mascot/LaunchTransition.jsx`)

Replaces the current boot screen.

1. **0–300 ms:** the four bots jump into a flying pose from the page.
2. **300–1100 ms:** they fly up and out of the top of the viewport, with coloured motion trails. White smoke puffs billow up from the bottom and cover the screen.
3. **About 1100 ms:** behind full smoke, the app swaps to the simulator.
4. **1100–1700 ms:** the smoke keeps rising and thins out, revealing the simulator.

- Under reduced motion: a 200 ms cross-fade instead.
- Built with CSS keyframes on absolutely positioned SVG puffs and bots; nothing new to install.
- Pointer events are blocked during the transition, and it can't run twice.

### 6. Modals

- **Welcome dialog ("Pick your EmoBot"):**
  - A stage where all four bots stand together.
  - Click (or arrow-key) a bot to pick it. The picked bot waves and steps forward, and the others turn to look at it.
  - Names only, no roles.
  - The duplicate intro line is removed: one line of copy, the tagline, then the three steps.
  - Continue stays the primary button.
- **Focus:** focus moves into the dialog, Tab stays inside it, Escape closes it, and focus returns afterwards. This also fixes the focus trap the earlier review flagged.
- **Phone:** the four bots sit in a 2×2 grid; the dialog fits at 360×800 without scrolling past Continue.
- **Your EmoBot menu (top bar):**
  - Same stage look in mini, names only.
  - Closes on Tab-out.
  - Its title is no longer inside the menu list (fixes the review's accessibility minor).

### 7. Critique smaller fixes

- The sound and theme toggles get visible on/off state (`aria-pressed`, plus a tooltip label).
- The step track line no longer shows as a stray divider when motion is off.

## Not changing

- The simulator screens' layout (already redesigned).
- The backend, the scheduling logic and the API.
- The mood controller's event table.

## Done means

- Landing, welcome, menu and transition match this doc at 360, 768 and 1280px, in light and dark.
- No role text remains anywhere (`grep -ri "Alerts\|Success\|Guide\|Thinking" src` finds only unrelated strings).
- Robots never cover controls (the overlap check passes).
- Reduced motion: nothing moves on its own, and the transition becomes a fade.
- All tests pass, the build succeeds, and the preview is deployed.
- `PRODUCT.md` still says "not from a generative AI service". I'm reporting that, not changing it unless asked.
