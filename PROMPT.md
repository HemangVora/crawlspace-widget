# The prompt

Paste this into a new chat in the Claude app on your phone. It works for an iPhone, an iPad and an Android phone: Claude builds the widget for the device you are on.

```text
Make me a Home Screen widget called Crawlspace: a first-person dungeon crawler that runs inside the widget itself. I care most about good UI. It should look striking in a screenshot at phone size.

How it plays:
- Turn-based on a 7 by 7 grid maze. Three controls in every size, the smallest too: turn left, step forward, turn right. Each tap redraws the view.
- The view is the hero: first person, looking down the corridor, drawn from flat shapes only (floor, ceiling, side walls, openings to the side, the wall ahead), each cell further away dimmer, 5 cells deep. It must read as 3D at a glance.
- A torch starts at 70 and burns 1 per step. Turning is free. At 0 the run ends: say "Torch out" and show a real "New run" button, which starts again at depth 1 in the same dungeon.
- One cell of each floor is the way down, drawn as a glowing arch with steps that I can spot from afar. Stepping onto it takes me one floor deeper, into a new maze, and gives 20 torch back (never more than 70).
- Depth is the score. Keep my best depth of the day, also after a run ends.
- Larger sizes add a minimap of the cells I have seen and walked, which way I face, depth, torch left and best today. The largest may add runs and steps today and my best depth of the last 7 days.

The daily dungeon, the same for everyone. Please follow this exactly:
- Seed text: the local date and the floor as "YYYY-MM-DD#F", like "2026-12-15#1". Floors count from 1.
- Hash: FNV-1a, 32 bit. h = 2166136261, then for each character h = Math.imul(h ^ code, 16777619). The seed is a = h >>> 0.
- Random numbers: mulberry32. a = (a + 0x6D2B79F5) | 0; t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; the number is ((t ^ (t >>> 14)) >>> 0) / 4294967296.
- Cells are numbered 0 to 48, row by row from the north-west. Directions go north, east, south, west.
- Carve by depth-first search with a stack: begin at cell floor(rnd() * 49). At the newest cell list the unvisited neighbours in the order north, east, south, west and take free[floor(rnd() * free.length)]. With none, step back.
- I start in the cell and direction with the longest straight open corridor: try cells 0 to 48, each to the north, east, south, west, and keep the first longest. So my first step is always open.
- The way down is the cell with the longest walk from the start, the lowest number on a tie.
- A new dungeon begins at local midnight.

No network and no accounts. Make the look your own: a deep teal dungeon, a marigold torch, nothing borrowed from any existing game.
```
