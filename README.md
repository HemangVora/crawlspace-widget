# Crawlspace

A first-person dungeon crawler that lives in a Home Screen widget. No game to install: Claude builds the widget from one prompt.

![The iPhone widget in its four sizes](preview/ios.png)

![Six views from the dungeon of 15 December 2026](preview/views.png)

![The Android widget in its four sizes](preview/android.png)

The first and third pictures are the check sheets that Claude's widget checker drew for the code in this repo. The second one was drawn by a small script from the same scene code as the iPhone widget. None of them is a screenshot from a phone.

## Get it

You need:

- Claude Pro, Max or Ultra
- an iPhone or iPad on iOS 26.4 or later, or a phone on Android 12 or later
- the newest Claude app

Open a new chat in the Claude app on that phone and paste this prompt (it is also in [PROMPT.md](PROMPT.md)):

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

Claude writes the widget anew each time, so yours will differ in details from the code here. You can also hand Claude the `widget.js` of your platform along with the prompt and ask it to keep that code. That route was not tested.

## How to play

- Three keys: turn left, step forward, turn right. A step burns 1 of the torch, a turn burns nothing. The step key is dim while a wall is in front of you.
- You start each floor looking down its longest corridor, with 70 in the torch.
- Somewhere on the floor is the way down: a marigold arch with steps, on a marigold floor. Step onto it and you are one floor deeper, in a new maze, with 20 more in the torch (never more than 70).
- When the torch is out, the run ends. "New run" starts again at depth 1 in the same dungeon. Your best depth of the day stays, and so does the map of what you have seen.
- The map (in the larger sizes): white is you, bright teal is where you walked, dim teal is what you saw from afar, marigold is the way down once you have seen it.
- At local midnight a new dungeon begins.

The dungeon comes from the local date alone, so everybody on the same date walks the same floors. Both files in this repo make the same maze: 720 of 720 pairs of date and floor matched (60 days, 12 floors each) when both were run in Node. A widget that Claude builds fresh from the prompt follows the same written rule, but whether it lands on the very same mazes was not tested and is not guaranteed.

## How the view is drawn

There is no 3D engine and no picture file. Each cell ahead of you is a ring between two rectangles around the vanishing point, split into a roof, a floor and two sides. A side is either a slanted wall or an opening, which shows the roof, the floor and the wall of the passage behind it. Distance is opacity on the dark ground, so a far cell is dimmer and no shape lies over another one. The left walls are a little darker than the right ones, as if the torch were in your right hand. All faces of one tone go into one path, a thin dark line marks the edges, and the whole view dims in the last 12 steps of the torch. On iPhone the faces are `Path` nodes, on Android one `Canvas`.

## Honest limits

- Turn-based. Nothing moves between taps, and there are no monsters, items or fights: only the maze, the torch and the way down.
- A tap takes a moment. A widget is a still picture: the phone runs the code and draws the next one.
- No sound and no animation.
- The eye reaches 5 cells.
- Your run and your best depth live in the widget on your phone. There is no leaderboard, and nothing is sent anywhere: the widget has no network access.
- The dungeon changes at your local midnight, so people in other time zones are on another dungeon for a part of the day. The first tap after midnight always starts the new one. The picture itself changes by a timeline, which on Android can come late on a phone that saves battery.
- Both widgets passed Claude's widget checker in every size. Nothing here was measured on a phone.
- The tallest iPhone size in the first picture is one that the widget builder lists for iOS 27 and later.
- The checker's taps never ran a torch down to 0. The "Torch out" picture with its "New run" key was checked in scratch copies that start with an empty torch.

## What is here

| Path | What |
| --- | --- |
| `ios/widget.js`, `ios/widget.json` | the iPhone and iPad widget |
| `android/widget.js`, `android/widget.json` | the Android widget, its own layout around the same game |
| `ios/look.json`, `android/look.json` | the art direction notes that each build started from |
| `PROMPT.md` | the prompt |
| `preview/` | the pictures above, and `android-sizes.png` with the smallest and highest Android cells |

The game and the maze are the same code in both files: `maze`, `fresh`, `game`, `ahead`, `marks`, `act` and the four actions.

## License

MIT, see [LICENSE](LICENSE). Made by [HemangVora](https://github.com/HemangVora) with Claude. Original work: no name, art, level or look of an existing game.
