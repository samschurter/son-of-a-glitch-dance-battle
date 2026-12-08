# Son of a Glitch Dance Battle

A browser-based movie prop. The game renders on a black, 320×240 pixel canvas. The demo loops with simulated hits and misses. A hit turns the cue gray, flashes its lane and adds 100 points to that player's score. Misses are labeled as the cue leaves the lane.

Open `index.html` in a browser to run it locally. No installation or build is required. The battle starts automatically unless the browser requests reduced motion.

| Key | Cue |
| --- | --- |
| `1` | Start or restart the battle |
| `2` | Start the faster glitch combo |
| `Esc` | Reset the stage and scores |

The on-screen buttons run the same cues. The sprite PNGs are in `assets/`. In `game.js`, change the mode settings to adjust the dance beat, scroll speed and simulated hit rate.
