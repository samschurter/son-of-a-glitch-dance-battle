# Son of a Glitch Dance Battle

A browser-based movie prop with a three-click sequence. The first click turns the TPS register into an off-gray field of layered spreadsheet formulas. Inside the wide, borderless START letters, the formulas flow in the opposite direction and the gray is slightly darker to help the word read on camera. The second click increases the speed and contrast. The third click starts the dance battle.

Open `index.html` in a browser to run it locally. No installation or build is required. Use `?scene=formulas` to open the formula effect directly, `?scene=formulas&reveal=strong` for the higher-contrast version, or `?scene=formulas&reveal=motion` for motion alone. Use `?scene=battle` to jump to the arcade. With reduced motion enabled, the formula field stays still and the word is visible through tone.

The arcade uses a black, 320×240 pixel canvas. Simulated hits turn cues gray, flash their lanes and add 100 points. Misses are labeled as the cues leave their lanes.

| Key | Cue |
| --- | --- |
| `1` | Start or restart the battle |
| `2` | Start the faster glitch combo |
| `Esc` | Reset the stage and scores |

The on-screen buttons run the same cues. The sprite PNGs are in `assets/`. In `game.js`, change the mode settings to adjust the dance beat, scroll speed and simulated hit rate.
