# Twinlight Harbor — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ferdizi/best-spot-the-difference-game-20261215-0400-entry/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ferdizi/best-spot-the-difference-game-20261215-0400-entry/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Two near-identical painted pictures sit side by side — an ORIGINAL and its
TWIN. Somewhere between them, a handful of details have quietly changed: a
boat repainted, a bird vanished, a sun shrunk, an awning striped. Click
either picture where they differ and a green ring marks the find on both
panels while the REMAINING counter drops.

## How to play

- **Mouse:** click a difference on either picture to mark it.
- **Keyboard:** arrow keys move the crosshair, Enter marks, `H` uses a
  hint, `R` restarts, `1`–`6` jump to an unlocked scene, Esc opens levels.
- Wrong clicks cost 5 seconds and 50 points and break your combo.
- Hints (3 per scene) pulse an amber ring around one unfound difference.
- Chain finds for combo points, beat the countdown, and earn up to
  three stars per scene.

## The six scenes

1. **Harbor Sunset** — boats, a lighthouse and a cat on the dock (8 differences)
2. **Street Market** — striped stalls and paper lanterns (8)
3. **Forest Camp** — moonlit pines, a tent and mushrooms (9)
4. **Night City** — lit towers, street lamps and balloons (9)
5. **Sunny Beach** — umbrellas, shells and a crab (9)
6. **Corner Bakery** — cakes, bunting lanterns and one big shopfront (10)

Every scene is drawn procedurally on canvas at runtime — no image files,
no network requests — and every sound is synthesized with WebAudio.
Progress (unlocked scenes and stars) is kept in local storage, and the
HUD always shows FOUND, REMAINING, TIME, SCORE, HINTS and MISTAKES so a
hunt is readable at a glance.

## Run it

Serve the `game/` folder with any static file server and open
`index.html`, or simply open the file in a desktop browser.

Entered in the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).
