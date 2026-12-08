# Son of a Glitch Dance Battle

A browser-based movie prop with two dancers and six scrolling cue lanes. The demo loops with simulated hits and misses. Hits flash white and turn the icon gray. Misses are labeled as the icon leaves the screen.

Open `index.html` in a browser to run it locally. No installation or build is required. The battle starts automatically unless the browser requests reduced motion.

| Key | Cue |
| --- | --- |
| `1` | Start or restart the battle |
| `2` | Start the faster glitch combo |
| `Esc` | Reset to idle |

The on-screen buttons run the same cues. The 64×64 PNGs live in `assets/`. In `game.js`, change the mode settings to adjust the dance beat, scroll speed and simulated hit rate.
