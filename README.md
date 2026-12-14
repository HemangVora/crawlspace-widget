# Crawlspace

A first-person dungeon crawler that lives in a Home Screen widget. No game to install: Claude builds the widget from one prompt.

![The iPhone widget in its four sizes](preview/ios.png)

![Six views from the dungeon of 15 December 2026](preview/views.png)

![The Android widget in its four sizes](preview/android.png)

The first and third pictures are the check sheets that Claude's widget checker drew for the code in this repo. The second one was drawn by a small script from the same scene code as the iPhone widget. None of them is a screenshot from a phone.

## Get it

**[Open in Claude with the prompt ready](https://claude.ai/new?q=Make%20me%20a%20Home%20Screen%20widget%20called%20Crawlspace%3A%20a%20first-person%20dungeon%20crawler%20that%20runs%20inside%20the%20widget%20itself.%20I%20care%20most%20about%20good%20UI.%20It%20should%20look%20striking%20in%20a%20screenshot%20at%20phone%20size.%0A%0AHow%20it%20plays%3A%0A-%20Turn-based%20on%20a%207%20by%207%20grid%20maze.%20Three%20controls%20in%20every%20size%2C%20the%20smallest%20too%3A%20turn%20left%2C%20step%20forward%2C%20turn%20right.%20Each%20tap%20redraws%20the%20view.%0A-%20The%20view%20is%20the%20hero%3A%20first%20person%2C%20looking%20down%20the%20corridor%2C%20drawn%20from%20flat%20shapes%20only%20%28floor%2C%20ceiling%2C%20side%20walls%2C%20openings%20to%20the%20side%2C%20the%20wall%20ahead%29%2C%20each%20cell%20further%20away%20dimmer%2C%205%20cells%20deep.%20It%20must%20read%20as%203D%20at%20a%20glance.%0A-%20A%20torch%20starts%20at%2070%20and%20burns%201%20per%20step.%20Turning%20is%20free.%20At%200%20the%20run%20ends%3A%20say%20%22Torch%20out%22%20and%20show%20a%20real%20%22New%20run%22%20button%2C%20which%20starts%20again%20at%20depth%201%20in%20the%20same%20dungeon.%0A-%20One%20cell%20of%20each%20floor%20is%20the%20way%20down%2C%20drawn%20as%20a%20glowing%20arch%20with%20steps%20that%20I%20can%20spot%20from%20afar.%20Stepping%20onto%20it%20takes%20me%20one%20floor%20deeper%2C%20into%20a%20new%20maze%2C%20and%20gives%2020%20torch%20back%20%28never%20more%20than%2070%29.%0A-%20Depth%20is%20the%20score.%20Keep%20my%20best%20depth%20of%20the%20day%2C%20also%20after%20a%20run%20ends.%0A-%20Larger%20sizes%20add%20a%20minimap%20of%20the%20cells%20I%20have%20seen%20and%20walked%2C%20which%20way%20I%20face%2C%20depth%2C%20torch%20left%20and%20best%20today.%20The%20largest%20may%20add%20runs%20and%20steps%20today%20and%20my%20best%20depth%20of%20the%20last%207%20days.%0A%0AThe%20daily%20dungeon%2C%20the%20same%20for%20everyone.%20Please%20follow%20this%20exactly%3A%0A-%20Seed%20text%3A%20the%20local%20date%20and%20the%20floor%20as%20%22YYYY-MM-DD%23F%22%2C%20like%20%222026-12-15%231%22.%20Floors%20count%20from%201.%0A-%20Hash%3A%20FNV-1a%2C%2032%20bit.%20h%20%3D%202166136261%2C%20then%20for%20each%20character%20h%20%3D%20Math.imul%28h%20%5E%20code%2C%2016777619%29.%20The%20seed%20is%20a%20%3D%20h%20%3E%3E%3E%200.%0A-%20Random%20numbers%3A%20mulberry32.%20a%20%3D%20%28a%20%2B%200x6D2B79F5%29%20%7C%200%3B%20t%20%3D%20Math.imul%28a%20%5E%20%28a%20%3E%3E%3E%2015%29%2C%201%20%7C%20a%29%3B%20t%20%3D%20%28t%20%2B%20Math.imul%28t%20%5E%20%28t%20%3E%3E%3E%207%29%2C%2061%20%7C%20t%29%29%20%5E%20t%3B%20the%20number%20is%20%28%28t%20%5E%20%28t%20%3E%3E%3E%2014%29%29%20%3E%3E%3E%200%29%20%2F%204294967296.%0A-%20Cells%20are%20numbered%200%20to%2048%2C%20row%20by%20row%20from%20the%20north-west.%20Directions%20go%20north%2C%20east%2C%20south%2C%20west.%0A-%20Carve%20by%20depth-first%20search%20with%20a%20stack%3A%20begin%20at%20cell%20floor%28rnd%28%29%20%2A%2049%29.%20At%20the%20newest%20cell%20list%20the%20unvisited%20neighbours%20in%20the%20order%20north%2C%20east%2C%20south%2C%20west%20and%20take%20free%5Bfloor%28rnd%28%29%20%2A%20free.length%29%5D.%20With%20none%2C%20step%20back.%0A-%20I%20start%20in%20the%20cell%20and%20direction%20with%20the%20longest%20straight%20open%20corridor%3A%20try%20cells%200%20to%2048%2C%20each%20to%20the%20north%2C%20east%2C%20south%2C%20west%2C%20and%20keep%20the%20first%20longest.%20So%20my%20first%20step%20is%20always%20open.%0A-%20The%20way%20down%20is%20the%20cell%20with%20the%20longest%20walk%20from%20the%20start%2C%20the%20lowest%20number%20on%20a%20tie.%0A-%20A%20new%20dungeon%20begins%20at%20local%20midnight.%0A%0ANo%20network%20and%20no%20accounts.%20Make%20the%20look%20your%20own%3A%20a%20deep%20teal%20dungeon%2C%20a%20marigold%20torch%2C%20nothing%20borrowed%20from%20any%20existing%20game.)** – one tap opens a new chat with the prompt filled in. Send it, then add the widget from the card Claude returns.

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
