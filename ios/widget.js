// Crawlspace: a first-person dungeon on the Home Screen. Turn, step, find the way down before the torch is out.
// Original work. No network. The dungeon of a day is the same for everybody: see maze().
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const N = 7, T0 = 70, BONUS = 20, DEEP = 5;   // side of the maze, torch at the start, torch for each new floor, how far the eye reaches
const GROUND = "#0A1216", INK = "#EAF5F2", GRAY = "#EAF5F2B3", FLAME = "#FFC145", WALL = "#63E6D2", SIDE = "#27B8A8", FLOOR = "#1D7890", ROOF = "#16525E", KEY = "#17323A";
const NAMES = ["North", "East", "South", "West"], DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

// THE DUNGEON of a local date and a floor. Seed: FNV-1a (32 bit) of "YYYY-MM-DD#floor", random numbers: mulberry32.
// Cells count from 0 at the north-west, row by row. Directions: 0 north, 1 east, 2 south, 3 west. open[cell] has bit d set where a way leads.
const MAZES = new Map();
const maze = (day, floor) => {
  const p = partsOf(day), id = p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.n).padStart(2, "0") + "#" + floor;
  if (MAZES.has(id)) return MAZES.get(id);
  let hash = 2166136261; for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  let a = hash >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const next = (c, d) => { const x = c % N + DX[d], y = Math.floor(c / N) + DY[d]; return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
  const open = new Array(N * N).fill(0), done = new Array(N * N).fill(false), stack = [Math.floor(rnd() * N * N)]; done[stack[0]] = true;
  while (stack.length) {   // depth first: from the newest cell to a free neighbor, picked among north, east, south, west in that order
    const c = stack[stack.length - 1], free = [0, 1, 2, 3].filter(d => next(c, d) >= 0 && !done[next(c, d)]);
    if (!free.length) { stack.pop(); continue; }
    const d = free[Math.floor(rnd() * free.length)], n = next(c, d); open[c] |= 1 << d; open[n] |= 1 << ((d + 2) % 4); done[n] = true; stack.push(n);
  }
  let best = -1, start = 0, dir = 0;   // the start looks down the longest straight corridor: the first one found, by cell, then by direction
  for (let c = 0; c < N * N; c++) for (let d = 0; d < 4; d++) { let n = 0, at = c; while (open[at] >> d & 1) { at = next(at, d); n++; } if (n > best) { best = n; start = c; dir = d; } }
  const far = new Array(N * N).fill(-1), queue = [start]; far[start] = 0;   // the way down is the cell with the longest walk from the start: the lowest such cell
  for (let i = 0; i < queue.length; i++) for (let d = 0; d < 4; d++) { const c = queue[i], n = next(c, d); if (open[c] >> d & 1 && far[n] < 0) { far[n] = far[c] + 1; queue.push(n); } }
  let exit = start; for (let c = 0; c < N * N; c++) if (far[c] > far[exit]) exit = c;
  const made = { open, next, start, dir, exit, walk: far[exit] }; MAZES.set(id, made); return made;
};

// THE RUN. A new local day starts a new run in a new dungeon. render() reads it and changes nothing.
const fresh = day => { const m = maze(day, 1); return { day, depth: 1, pos: m.start, dir: m.dir, torch: T0, steps: 0, runs: 1, seen: {} }; };
const game = ctx => { const day = dayOf(ctx.now, ctx.timeZone), s = ctx.state; return s.day === day ? s : { ...s, ...fresh(day) }; };
const ahead = (m, pos, dir) => { const out = []; let c = pos; while (m.open[c] >> dir & 1 && out.length < DEEP) { c = m.next(c, dir); out.push(c); } return out; };
const marks = (g, m) => { const a = ((g.seen || {})[g.depth] || "").padEnd(N * N, "0").split(""); for (const c of ahead(m, g.pos, g.dir)) if (a[c] === "0") a[c] = "1"; a[g.pos] = "2"; return a; };   // 1 seen, 2 walked
const act = (ctx, move) => { const day = dayOf(ctx.now, ctx.timeZone), s = ctx.state; if (s.day !== day) Object.assign(s, fresh(day));
  const note = () => { s.seen[s.depth] = marks(s, maze(day, s.depth)).join(""); };   // the map keeps the cell before the move and the one after it
  note(); move(s, maze(day, s.depth)); note(); s.log = s.log || {}; s.log[day] = Math.max(s.log[day] || 1, s.depth);
  for (const k of Object.keys(s.log)) if (+k < day - 13) delete s.log[k]; };

// THE VIEW. Each cell ahead is a ring between 2 rectangles around the vanishing point: roof, floor and 2 sides. A side is a wall, or a way with the wall behind it.
// Distance is opacity on the ground, so no face lies over another one and a tinted Home Screen keeps the depth.
const clip = pts => { for (const [ax, lim] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const inside = p => (lim ? p[ax] <= 1 : p[ax] >= 0), out = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (inside(p)) out.push(p); if (inside(p) !== inside(q)) { const t = (lim - p[ax]) / (q[ax] - p[ax]); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }); pts = out; } return pts; };
const scene = (g, m, w, h, label) => {
  const R = 1.45, A = Math.max(w / 2, h / 2 * R), B = A / R, glow = g.torch > 12 ? 1 : 0.5 + g.torch / 24, at = k => 1.1 / (1.1 + k);
  const X = (k, side) => 0.5 + side * A * at(k) / w, Y = (k, side) => 0.5 + side * B * at(k) / h, lit = d => glow / (1 + 0.55 * d);
  const faces = new Map(), seams = [[]], put = (color, o, steps) => { const id = color + Math.round(o * 100); if (!faces.has(id)) faces.set(id, { color, o, d: [] }); faces.get(id).d.push(...steps);
    if (seams[seams.length - 1].length + steps.length > 190) seams.push([]); seams[seams.length - 1].push(...steps); };   // a Path holds 200 steps
  const add = (color, o, pts) => { const q = clip(pts); if (q.length > 2) put(color, o, [...q.map((p, i) => [i ? "L" : "M", p[0], p[1]]), ["Z"]]); };
  for (let k = 0, c = g.pos; k < DEEP; k++) {
    const b = k + 1, exit = c === m.exit, way = side => m.open[c] >> ((g.dir + 4 + side) % 4) & 1;
    for (const v of [-1, 1]) add(v < 0 ? ROOF : exit ? FLAME : FLOOR, v > 0 && exit ? 0.8 * glow : lit(k),   // roof and floor reach into a way at the side
      [[X(k, -1), Y(k, v)], [X(k, 1), Y(k, v)], ...(way(1) ? [[X(k, 1), Y(b, v)]] : []), [X(b, 1), Y(b, v)], [X(b, -1), Y(b, v)], ...(way(-1) ? [[X(k, -1), Y(b, v)]] : [])]);
    for (const side of [-1, 1]) { const d = (g.dir + 4 + side) % 4, xa = X(k, side), xb = X(b, side);
      if (!way(side)) { add(SIDE, lit(k + 0.3) * (side < 0 ? 0.8 : 1), [[xa, Y(k, -1)], [xb, Y(b, -1)], [xb, Y(b, 1)], [xa, Y(k, 1)]]); continue; }   // the torch is in the right hand
      let j = b, cell = m.next(c, d); while (j <= DEEP && m.open[cell] >> g.dir & 1) { cell = m.next(cell, g.dir); j++; }   // the way at the side: how far until a wall closes it
      for (let p = b; p < Math.min(j, DEEP); p++) for (const v of [-1, 1]) add(v < 0 ? ROOF : FLOOR, lit(p), [[xa, Y(p, v)], [xb, Y(p, v)], [xb, Y(p + 1, v)], [xa, Y(p + 1, v)]]);
      if (j <= DEEP) add(WALL, lit(j), [[xa, Y(j, -1)], [xb, Y(j, -1)], [xb, Y(j, 1)], [xa, Y(j, 1)]]); }
    if (m.open[c] >> g.dir & 1) { c = m.next(c, g.dir); continue; }
    const xl = X(b, -1), xr = X(b, 1), yt = Y(b, -1), yb = Y(b, 1);
    if (!exit) add(WALL, lit(b), [[xl, yt], [xr, yt], [xr, yb], [xl, yb]]);
    else { const ww = xr - xl, hh = yb - yt, aw = ww * 0.3, ys = yt + hh * 0.5, top = yt + hh * 0.16, tx = ww * 0.07, ty = tx * w / h, bend = v => (4 * v - ys) / 3, l = 0.5 - aw, r = 0.5 + aw;   // the way down: the wall with an arch cut out, a frame and steps
      put(WALL, lit(b), [["M", xl, yb], ["L", xl, yt], ["L", xr, yt], ["L", xr, yb], ["L", r, yb], ["L", r, ys], ["C", r, bend(top), l, bend(top), l, ys], ["L", l, yb], ["Z"]]);
      put(FLAME, glow, [["M", l, yb], ["L", l, ys], ["C", l, bend(top), r, bend(top), r, ys], ["L", r, yb], ["L", r - tx, yb], ["L", r - tx, ys], ["C", r - tx, bend(top + ty), l + tx, bend(top + ty), l + tx, ys], ["L", l + tx, yb], ["Z"],
        ...[0, 1, 2].flatMap(i => { const half = (aw - tx) * (0.78 - i * 0.2), y1 = yb - i * hh * 0.12, y0 = y1 - hh * 0.08; return [["M", 0.5 - half, y0], ["L", 0.5 + half, y0], ["L", 0.5 + half, y1], ["L", 0.5 - half, y1], ["Z"]]; })]); }
    break;
  }
  return ZStack({ width: w, height: h, label }, [...faces.values()].map(f => Path({ d: f.d, width: w, height: h, fill: { color: f.color, opacity: Math.min(1, f.o) } })),
    seams.filter(d => d.length).map(d => Path({ d, width: w, height: h, stroke: { color: GROUND, opacity: 0.6 }, lineWidth: w < 200 ? 1 : 1.5, lineJoin: "round" })));
};

const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const key = (action, icon, label, o) => Button({ action, style: "plain", hidden: !!o.off },
  HStack({ spacing: 6, height: o.h, ...(o.w ? { width: o.w } : { maxWidth: "infinity" }), background: o.main ? FLAME : KEY, cornerRadius: 12 },
    Icon(icon, { font: 17, weight: "bold", color: o.main ? GROUND : INK, ...(o.word ? {} : { label }) }), o.word ? t(o.word, 15, "semibold", { color: GROUND, padding: { trailing: 4 } }) : null));
const keys = (g, m, h, big) => g.torch < 1 ? key("again", "arrow-counter-clockwise", "New run", { h, main: true, word: "New run" })
  : HStack({ spacing: 8, height: h }, key("left", "arrow-bend-up-left", "Turn left", { h, w: big ? 72 : 0 }),
    key("step", "arrow-up", "Step forward", { h, main: true, off: !(m.open[g.pos] >> g.dir & 1), word: big ? "Step" : "" }), key("right", "arrow-bend-up-right", "Turn right", { h, w: big ? 72 : 0 }));
const torch = (g, wd, words) => HStack({ spacing: 8, height: 16 }, Icon("fire", { font: 13, style: "fill", color: FLAME, label: "Torch" }),
  ZStack({ align: "leading", width: wd, height: 8, clip: "capsule" }, Rectangle({ fill: { color: INK, opacity: 0.16 } }), g.torch > 0 ? Rectangle({ fill: FLAME, width: wd * Math.min(1, g.torch / T0) }) : null),
  t(g.torch + (words ? " left" : ""), 13, "semibold", { monospacedDigit: true, width: words ? 52 : 18, frameAlign: "trailing", contentTransition: "numericText" }));

widget = {
  layout: 2,
  initialState: { day: 0, depth: 1, pos: 0, dir: 0, torch: T0, steps: 0, runs: 1, seen: {}, log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // at local midnight: the next dungeon
  actions: {
    left(ctx) { act(ctx, s => { s.dir = (s.dir + 3) % 4; }); },
    right(ctx) { act(ctx, s => { s.dir = (s.dir + 1) % 4; }); },
    step(ctx) { act(ctx, (s, m) => { if (s.torch < 1 || !(m.open[s.pos] >> s.dir & 1)) return; s.pos = m.next(s.pos, s.dir); s.torch--; s.steps++;
      if (s.pos === m.exit) { s.depth++; s.torch = Math.min(T0, s.torch + BONUS); const d = maze(s.day, s.depth); s.pos = d.start; s.dir = d.dir; } }); },   // down the steps: one floor deeper
    again(ctx) { act(ctx, s => { Object.assign(s, fresh(s.day), { steps: s.steps, runs: s.runs + 1, seen: s.seen }); }); },   // the map of today stays
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, g = game(ctx), m = maze(g.day, g.depth), over = g.torch < 1, log = ctx.state.log || {}, best = Math.max(log[g.day] || 1, g.depth);
    const run = ahead(m, g.pos, g.dir), face = NAMES[g.dir], say = (run.length ? "Corridor, " + run.length + " open ahead" : "Wall ahead") + ", facing " + face.toLowerCase() + (run.includes(m.exit) ? ", way down in sight" : "");
    const view = (w, h) => !over ? scene(g, m, w, h, say) : f === "small" ? HStack({ spacing: 6, width: w, height: h }, Icon("fire-simple", { font: 17, color: GRAY }), t("Torch out", 17, "bold"))
      : VStack({ spacing: 6, width: w, height: h }, Icon("fire-simple", { font: 34, color: GRAY }), t("Torch out", 17, "bold"), second("Same dungeon until midnight", 15, { lineLimit: 2, textAlign: "center", width: Math.min(w - 40, 220) }));
    const root = { align: "topLeading", fullBleed: true, padding: 0, containerBackground: { linear: [GROUND, GROUND] }, tint: FLAME, color: INK, ...FULL };
    if (f === "small") return ZStack(root, box(0, 0, W, 80, view(W, 80)),
      VStack({ spacing: 0, ...FULL, padding: { top: 84, bottom: 16, horizontal: 16 } },
        HStack({ spacing: 4, height: 18, padding: { horizontal: 4 } }, t("Depth " + g.depth, 15, "bold", { accentable: true }), Spacer({ minLength: 4 }), Icon("fire", { font: 13, style: "fill", color: FLAME, label: "Torch" }), second(g.torch, 15, { monospacedDigit: true })),
        Spacer({ minLength: 8 }), keys(g, m, 36)));
    if (f === "medium") { const vw = W - 160;
      return ZStack(root, box(0, 0, vw, H, view(vw, H)),
        VStack({ align: "leading", spacing: 0, ...FULL, padding: { leading: vw + 14, trailing: 16, top: 20, bottom: 16 } },
          HStack({ height: 18, padding: { horizontal: 4 } }, second("Depth"), Spacer({ minLength: 4 }), second("Best " + best)),
          HStack({ spacing: 4, height: 41, padding: { horizontal: 4 } }, t(g.depth, 34, "bold", { accentable: true, contentTransition: "numericText" }), Spacer({ minLength: 4 }), Icon("arrow-up", { font: 15, weight: "bold", color: FLAME, rotation: g.dir * 90, label: "Facing" }), second(face)),
          Spacer({ minLength: 0 }), HStack({ padding: { horizontal: 4 } }, torch(g, 64)), Spacer({ minLength: 0 }), keys(g, m, 36))); }
    const xl = f === "extraLarge", vh = xl ? 244 : 190, a = marks(g, m), known = a.filter(v => v !== "0").length;
    const map = Dots({ data: a.map((v, c) => (c === g.pos ? INK : c === m.exit && v !== "0" ? FLAME : v === "2" ? 0.9 : v === "1" ? 0.4 : 0)), columns: N, gap: 0.16, shape: "rounded", color: SIDE, width: 88, height: 88, label: "Map, " + known + " of " + N * N + " cells known" });
    const panel = HStack({ spacing: 16, height: 88 }, map, VStack({ align: "leading", spacing: 0, ...FULL },
      HStack({ height: 18 }, second("Depth"), Spacer({ minLength: 4 }), second("Best today " + best)),
      HStack({ spacing: 4, height: 41 }, t(g.depth, 34, "bold", { accentable: true, contentTransition: "numericText" }), Spacer({ minLength: 4 }), Icon("arrow-up", { font: 15, weight: "bold", color: FLAME, rotation: g.dir * 90, label: "Facing" }), second(face)),
      Spacer({ minLength: 0 }), torch(g, W - 40 - 104 - 16 - 16 - 52, true)));
    const stat = (label, value) => VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" }, second(label, 13), t(value, 15, "semibold"));
    const week = Array.from({ length: 7 }, (_, i) => g.day - 6 + i), of = d => (d === g.day ? best : log[d] || 0), top = Math.max(4, ...week.map(of));
    const today = !xl ? null : VStack({ align: "leading", spacing: 0, height: 126 },
      HStack({ spacing: 8, height: 41 }, stat("Runs today", g.runs), stat("Steps today", g.steps), stat("Map", known + " of " + N * N)), Spacer({ minLength: 0 }),
      second("Best depth, last 7 days", 13, { height: 16 }), Spacer({ minLength: 6 }),
      ZStack({ height: 48, maxWidth: "infinity", label: "Best depth by day, today " + best }, HStack({ spacing: 0, height: 48 }, week.map(d => VStack({ spacing: 4, maxWidth: "infinity" }, ZStack({ align: "bottom", width: 14, height: 28 }, Capsule({ fill: of(d) > 0 ? (d === g.day ? FLAME : SIDE) : { color: INK, opacity: 0.25 }, width: 14, height: Math.max(14, 28 * of(d) / top) })), second(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, { height: 16 }))))));
    return ZStack(root, box(0, 0, W, vh, view(W, vh)),
      VStack({ spacing: 0, ...FULL, padding: { top: vh + 12, bottom: 16, horizontal: 16 } },
        VStack({ spacing: 16, padding: { horizontal: 4 } }, panel, today), Spacer({ minLength: 8 }), keys(g, m, 44, true)));
  },
};
