# Endless Ride

A three-lane cycling game built with HTML Canvas and Web Audio. Open `index.html` in a modern browser to play. All assets are bundled locally. No build or package installation is required.

## Riding

| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lanes | Left / Right or A / D | Swipe left / right |
| Bunny hop | Space, Up or W | Tap or swipe up |
| Pause | P or Escape | Pause button |

Earn one point per metre and 25 for each coin. Hop over cones and striped barriers, and steer around vans. Yellow arrows suggest a direction or signal a good time to jump. Coins can lead you to a safe lane, but they also speed up the ride.

Every 350 metres the course changes, cycling through Sunset Pass, Coral Coast, Cactus Canyon and Midnight Summit. Speed and obstacle density increase with score, reaching maximum difficulty at 3,400 points. Best score and sound preference stay in the current browser.

## Development

- `ride.js` handles physics, scoring and procedural obstacle placement.
- `scenery.js` draws the course and cyclist.
- `game.js` manages input, audio, screens and the animation loop.
- Run `node ride.test.js` with Node 20+ for collision, scoring and course tests.
- Jersey 10 is bundled under the [SIL Open Font License](assets/Jersey-LICENSE.txt).

The previous [Dinosaur Dash](dinosaur.html) game remains playable with its own saved progress.
