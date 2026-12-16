# Twinlight Harbor — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ferdizi/best-spot-the-difference-game-20261215-0400-entry/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ferdizi/best-spot-the-difference-game-20261215-0400-entry/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Two near-identical painted pictures sit side by side — an ORIGINAL and its
TWIN. Somewhere between them, 13-14 details have quietly changed: a boat
repainted, a bird vanished, a sun shrunk, a snowman's scarf recoloured.
Click either picture where they differ and a green ring marks the find on
both panels while the REMAINING counter drops and the progress bar fills.
Ten dense scenes, a daily challenge with a day streak, a 75-second Blitz
time-attack, a 2.2x magnifier lens, combo multipliers, achievement
badges, stars and a level map keep the hunt going.

## How to play

- **Mouse:** click a difference on either picture to mark it.
- **Keyboard:** arrow keys move the crosshair, Enter marks, `H` uses a
  hint, `D` starts the daily challenge, `T` starts Blitz, `B` opens
  badges, `M` toggles the magnifier, `R` restarts, `1`–`9` and `0` jump
  to an unlocked scene, Esc opens the level map.
- Wrong clicks cost 5 seconds and 50 points and break your combo.
- Hints (3 per scene) pulse an amber ring around one unfound difference.
- Chain finds: every 3-combo step raises your points multiplier, up to
  5x. Earn up to three stars per scene (30 in total).
- **Daily challenge:** one scene picked by the date, the same for every
  player that day. Clear it for +500 points and grow your day streak.
- **Blitz time-attack:** a random scene, 75 seconds, every find buys
  +8 seconds and pays double multiplier points.
- **Magnifier:** a 2.2x brass lens follows your pointer over either
  picture (toggle with `M`).
- **Achievements:** eight badges from First Find to Harbor Master,
  tracked across sessions.

## The ten scenes

1. **Harbor Sunset** — boats, a lighthouse and a cat on the dock (13 differences)
2. **Street Market** — striped stalls and paper lanterns (13)
3. **Forest Camp** — moonlit pines, a tent and mushrooms (14)
4. **Night City** — lit towers, street lamps and balloons (14)
5. **Sunny Beach** — umbrellas, shells and a crab (14)
6. **Corner Bakery** — cakes, bunting lanterns and one big shopfront (14)
7. **Snowy Village** — snowmen, gifts and falling snow (14)
8. **Desert Oasis** — pyramids, cacti and a palm pond (14)
9. **Carnival Pier** — dusk stalls, cakes and prize balloons (14)
10. **Aurora Cabin** — green-sky cabins, snowmen and gifts (14)

Every scene is drawn procedurally on canvas at runtime — no image files,
no network requests — and every sound is synthesized with WebAudio.
Progress (unlocked scenes, stars, daily streak) is kept in local storage,
and the HUD always shows LEVEL, FOUND, REMAINING, TIME, SCORE, HINTS,
MISTAKES, total stars and your streak so a hunt is readable at a glance.

## Run it

Serve the `game/` folder with any static file server and open
`index.html`, or simply open the file in a desktop browser.

Entered in the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).
