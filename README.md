# Endless Ride

A three-lane cycling game built with HTML Canvas and Web Audio. Open `index.html` in a modern browser to play. All assets are bundled locally. No build or package installation is required.

## Riding

| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lanes or turn | Left / Right or A / D | Swipe left / right or tap a turn sign |
| Bunny hop | Space, Up or W | Tap or swipe up |
| Pause | P or Escape | Pause button |

On a gamepad, steer and choose turns with the left stick or D-pad. Press A to hop. Release before hopping again.

Earn one point per metre and 25 for each coin. Hop over cones and striped barriers, and steer around vans. Yellow arrows suggest a direction or signal a good time to jump. Coins can lead you to a safe lane, but they also speed up the ride.

## Upgrade shop

Open **Shop** beside your best score or after a ride. Each pickup adds a coin to your wallet immediately. Purchases use only in-game coins.

| Upgrade | Coins | Effect |
| --- | ---: | --- |
| Long Hop | 72 | Permanently increases air time from 0.88 to 1.10 seconds. |
| Coin Magnet | 180 | Permanently collects coins one lane away. |
| Crash Shield | 12 | Absorbs the first obstacle hit on the next ride. Turns still require steering. |
| Double Coins | 20 | Doubles wallet earnings on the next ride. Each pickup still scores 25 points. |

Both temporary upgrades can be equipped together. They activate automatically when you start a fresh ride, even if you close and reopen the shop first. Pausing and resuming keeps your active upgrades.

The wallet and upgrades are saved in local browser storage. Use the same browser and address (or offline file) to keep progress. Private browsing and storage restrictions can limit saving.

## Turns and forks

The first turn is at 120 metres. When the yellow sign appears, steer in the indicated direction, even if you're already in that lane. The sign turns green when selected. You can change your choice until the chequered line. A missed or incorrect turn ends the ride.

Every third junction is a fork. Both routes are safe, and the signs show which landscape you'll enter. The first fork, at 350 metres, leads to Coral Coast on the left or Cactus Canyon on the right. Later forks lead through Midnight Summit, Aurora Ice, Lantern Vale and Spore Grove before looping back. The little dinosaurs follow you for fun and cannot hurt you.

The signs appear 34 metres ahead, giving you less time to react at higher speeds. Speed and obstacle density increase with score, reaching maximum difficulty at 3,400 points. Best score and sound preference stay in the current browser.

## Development

- `shop.js` defines prices, purchases and equipment for each ride.
- `ride.js` handles physics, scoring and procedural obstacle placement.
- `scenery.js` draws the course and cyclist.
- `game.js` manages input, audio, screens and the animation loop.
- Run `node ride.test.js` with Node 20+ for shop, collision, scoring, turn and course tests.
- Jersey 10 is bundled under the [SIL Open Font License](assets/Jersey-LICENSE.txt).

The previous [Dinosaur Dash](dinosaur.html) game remains playable with its own saved progress.
