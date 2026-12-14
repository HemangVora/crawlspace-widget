// Crawlspace for Android: a first-person dungeon on the Home screen. Turn, step, find the way down before the torch is out.
// Original work. No network. The dungeon of a day is the same for everybody, and the same as in the iPhone widget: see maze().
const M = Modifier, P = ColorProvider, middle = Alignment.CenterVertically;
const K = { ground: P("#0E2027", "#0B181D"), ink: P("#EAF5F2", "#EAF5F2"), soft: P("#A8C2BF", "#A8C2BF"), flame: P("#FFC145", "#FFC145"), onFlame: P("#1B1300", "#1B1300"), key: P("#1F4650", "#1B3E48"), dim: P("#17323B", "#142B33"), faint: P("#7C9896", "#7C9896"), track: P("#2A474F", "#243F47") };
const INK = "#EAF5F2", FLAME = "#FFC145", WALL = "#63E6D2", SIDE = "#27B8A8", FLOOR = "#1D7890", ROOF = "#16525E";
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, ...more });
const draw = (steps, w, h, color, more) => d => d.drawPath({ path: Path(steps.map(([k, ...v]) => k + v.map((n, i) => Math.round(n * (i % 2 ? h : w) * 100) / 100).join(" ")).join("")), color, ...more });
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });
const GLYPHS = { flame: "M10.4 2.6C11 6 15.6 8 15.6 12.2C15.6 15.2 13.1 17.4 10 17.4C6.9 17.4 4.4 15.2 4.4 12.2C4.4 10.2 5.4 8.6 6.6 7.4C6.9 8.6 7.5 9.3 8.3 9.6C8.1 6.8 8.9 4.4 10.4 2.6Z" };
const glyph = (name, s, color, filled = false, modifier = M) => Canvas(modifier.size(s), { viewport: [20, 20] }, d => { const path = Path(GLYPHS[name]); if (filled) d.drawPath({ path, color }); d.drawPath({ path, color, ...line(s / 13) }); });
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

// THE VIEW, ONE Canvas. Each cell ahead is a ring between 2 rectangles around the vanishing point: roof, floor and 2 sides. A side is a wall, or a way with the wall behind it.
// Distance is alpha on the ground, and no face lies over another one. In a high cell the roof and the floor of the first cell run on to the edge.
const clip = pts => { for (const [ax, lim] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const inside = p => (lim ? p[ax] <= 1 : p[ax] >= 0), out = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (inside(p)) out.push(p); if (inside(p) !== inside(q)) { const t = (lim - p[ax]) / (q[ax] - p[ax]); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }); pts = out; } return pts; };
const scene = (g, m, w, h, says) => {
  const R = 1.45, A = Math.min(Math.max(w / 2, h / 2 * R), w * 0.65), B = A / R, glow = g.torch > 12 ? 1 : 0.5 + g.torch / 24, at = k => 1.1 / (1.1 + k);
  const X = (k, side) => 0.5 + side * A * at(k) / w, Y = (k, side) => 0.5 + side * B * at(k) / h, lit = d => glow / (1 + 0.55 * d);
  const faces = new Map(), seams = [[]], put = (color, o, steps) => { const id = color + Math.round(o * 100); if (!faces.has(id)) faces.set(id, { color, o, d: [] }); faces.get(id).d.push(...steps);
    if (seams[seams.length - 1].length + steps.length > 190) seams.push([]); seams[seams.length - 1].push(...steps); };   // a path holds 200 steps
  const add = (color, o, pts) => { const q = clip(pts); if (q.length > 2) put(color, o, [...q.map((p, i) => [i ? "L" : "M", p[0], p[1]]), ["Z"]]); };
  for (let k = 0, c = g.pos; k < DEEP; k++) {
    const b = k + 1, exit = c === m.exit, way = side => m.open[c] >> ((g.dir + 4 + side) % 4) & 1;
    for (const v of [-1, 1]) { const edge = (v + 1) / 2, on = !k && B < h / 2;   // roof and floor reach into a way at the side
      add(v < 0 ? ROOF : exit ? FLAME : FLOOR, v > 0 && exit ? 0.8 * glow : lit(k), [...(on ? [[X(k, -1), edge], [X(k, 1), edge]] : []), [X(k, 1), Y(k, v)], ...(way(1) ? [[X(k, 1), Y(b, v)]] : []), [X(b, 1), Y(b, v)], [X(b, -1), Y(b, v)], ...(way(-1) ? [[X(k, -1), Y(b, v)]] : []), [X(k, -1), Y(k, v)]]); }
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
  return Canvas(M.size(w, h).semantics({ contentDescription: says }), d => { for (const f of faces.values()) draw(f.d, w, h, f.color, { alpha: Math.min(1, f.o) })(d);
    for (const s of seams) if (s.length) draw(s, w, h, "#07141A", { alpha: 0.6, ...line(w < 200 ? 1 : 1.5) })(d); });
};

// PARTS. A key is a plate with an icon, the step key in the torch's color. A key that cannot act is dim.
const key = (name, icon, says, m, o) => Row(m.height(o.h).clip(RoundedCornerShape(14)).background(o.off ? K.dim : o.main ? K.flame : K.key).clickable(action(name), { enabled: !o.off }), { verticalAlignment: middle, horizontalArrangement: Arrangement.Center },
  Icon(icon, M.size(20), { tint: o.off ? K.faint : o.main ? K.onFlame : K.ink, bold: true, ...(o.word ? {} : { contentDescription: says }) }), o.word ? [Spacer(M.width(6)), say(o.word, 15, FontWeight.SemiBold, o.off ? K.faint : K.onFlame)] : null);
const keys = (g, m, mod, h, big) => g.torch < 1 ? Row(mod, key("again", "arrowCounterClockwise", "New run", M.weight(1), { h, main: true, word: "New run" }))
  : Row(mod, { horizontalArrangement: Arrangement.spacedBy(big ? 8 : 6) }, key("left", "arrowBendUpLeft", "Turn left", big ? M.width(64) : M.weight(1), { h }),
    key("step", "arrowUp", "Step forward", M.weight(1), { h, main: true, off: !(m.open[g.pos] >> g.dir & 1), word: big ? "Step" : "" }), key("right", "arrowBendUpRight", "Turn right", big ? M.width(64) : M.weight(1), { h }));
const flame = (s = 16) => glyph("flame", s, K.flame, true, M.semantics({ contentDescription: "Torch" }));
const torch = (g, m, words) => Row(m, { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, flame(),
  Box(M.weight(1).height(8).clip(CircleShape).background(K.track), { contentAlignment: Alignment.CenterStart }, g.torch > 0 ? Box(M.fillMaxWidth(Math.min(1, g.torch / T0)).height(8).background(K.flame)) : null),
  say(g.torch + (words ? " left" : ""), 15, FontWeight.SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }));

widget = {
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
    const W = ctx.width, H = ctx.height, f = ctx.size, fs = ctx.fontScale, g = game(ctx), m = maze(g.day, g.depth), over = g.torch < 1, log = ctx.state.log || {}, best = Math.max(log[g.day] || 1, g.depth);
    const run = ahead(m, g.pos, g.dir), face = NAMES[g.dir], says = (run.length ? "Corridor, " + run.length + " open ahead" : "Wall ahead") + ", facing " + face.toLowerCase() + (run.includes(m.exit) ? ", way down in sight" : "");
    const narrow = W < 150, pad = narrow ? 8 : 16, soft = (t, more) => say(t, 15, FontWeight.Normal, K.soft, M, more), tnum = { fontFeatureSettings: "tnum" };
    const view = (w, h) => !over ? scene(g, m, w, h, says) : Column(M.size(w, h), { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally }, h >= 76 * fs ? glyph("flame", 28, K.faint) : null,
      say("Torch out", 17, FontWeight.Bold, K.ink, M.padding({ top: 6 })), w >= 170 && h >= 136 * fs ? say("Same dungeon until midnight", 15, FontWeight.Normal, K.soft, M.padding({ top: 6, horizontal: 16 }), { maxLines: 2, textAlign: TextAlign.Center, lineHeight: 20 }) : null);
    const root = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, kids);
    const facing = short => [Icon("arrowUp", M.size(20).rotate(g.dir * 90), { tint: K.flame, bold: true, contentDescription: short ? "Facing " + face.toLowerCase() : "Facing" }), short ? null : soft(face)];
    const count = m => Row(m, { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(4) }, say("Depth " + g.depth, 15, FontWeight.Bold, K.ink, M.weight(1), { autoSize: TextAutoSize.StepBased({ minFontSize: 11, maxFontSize: 15 }) }), flame(), soft(g.torch, tnum));
    if (f === "wide" && H < 160) { const cw = Math.round(Math.min(190, Math.max(132, W * 0.5))), line1 = H >= 44 + 28 * fs + 16;   // a phone on its side: ONE row
      return root(Row(M.fillMaxSize(), { verticalAlignment: middle }, view(W - cw, H), Column(M.width(cw).padding({ start: 10, end: 8 }), { verticalArrangement: Arrangement.spacedBy(6) }, line1 ? count(M.fillMaxWidth().padding({ horizontal: 6 })) : null, keys(g, m, M.fillMaxWidth(), 36)))); }
    if (f === "small") { const kh = H < 180 ? 36 : 40, vh = Math.round(H - 6 - 22 * fs - 8 - kh - pad);
      return root(Column(M.fillMaxSize(), view(W, vh), count(M.fillMaxWidth().padding({ horizontal: 16, top: 6 }).heightIn({ min: 22 })), Spacer(M.weight(1)), keys(g, m, M.fillMaxWidth().padding({ horizontal: pad, bottom: pad }), kh))); }
    const number = (m = M.weight(1)) => say(g.depth, 34, FontWeight.Bold, K.ink, m, tnum), a = marks(g, m), known = a.filter(v => v !== "0").length;
    const map = side => Dots(M.size(side).semantics({ contentDescription: "Map, " + known + " of " + N * N + " cells known" }), { data: a.map((v, c) => (c === g.pos ? INK : c === m.exit && v !== "0" ? FLAME : v === "2" ? 0.9 : v === "1" ? 0.4 : 0)), columns: N, gap: 0.16, shape: "rounded", color: SIDE });
    if (f === "wide") { const cw = Math.round(Math.min(200, Math.max(146, W * 0.46))), roomy = H >= 16 + 107 * fs + 10 + 40 + pad + 4;   // the view at the left, the run at the right, with the map if the cell is high enough
      return root(Row(M.fillMaxSize(), view(W - cw, H), Column(M.width(cw).fillMaxHeight().padding({ start: 14, end: pad, top: 16, bottom: pad }),
        roomy ? Row(M.fillMaxWidth(), Column(M.weight(1), soft("Depth"), number(M)), map(60)) : say("Depth " + g.depth, 20, FontWeight.Bold, K.ink, M.fillMaxWidth(), { autoSize: TextAutoSize.StepBased({ minFontSize: 15, maxFontSize: 20 }) }),
        roomy ? Row(M.fillMaxWidth().padding({ top: 4 }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(4) }, facing(cw < 170), Spacer(M.weight(1)), soft("Best " + best)) : null,
        Spacer(M.weight(1)), torch(g, M.fillMaxWidth()), Spacer(M.height(10)), keys(g, m, M.fillMaxWidth(), 40)))); }
    if (f === "tall") { let rem = H - (10 + 87 * fs + 8 + 40 + pad); const more = rem - 24 * fs >= 150; if (more) rem -= 24 * fs;   // the view, the run, the map if it fits
      const side = Math.floor(Math.min(W - 32, 132, rem - 132)), shown = side >= 72; if (shown) rem -= side + 12; const vh = Math.round(Math.min(rem, W * 1.5));
      return root(Column(M.fillMaxSize(), view(W, vh), Column(M.fillMaxWidth().padding({ horizontal: 16, top: 10 }), soft("Depth"),
        Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(4) }, number(), facing(W < 170)), torch(g, M.fillMaxWidth().padding({ top: 4 })), more ? say("Best today " + best, 15, FontWeight.Normal, K.soft, M.padding({ top: 6 })) : null),
        shown ? Box(M.fillMaxWidth().padding({ top: 12 }), { contentAlignment: Alignment.Center }, map(side)) : null, Spacer(M.weight(1)), keys(g, m, M.fillMaxWidth().padding({ horizontal: pad, bottom: pad }), 40))); }
    // Large: the view, the map beside the run, from 480 high the day in numbers and the last 7 days, the keys.
    const ph = Math.max(88, 87 * fs), base = 12 + ph + 8 + 44 + pad, blockH = 16 + 78 * fs + 12 + 6 + 28 + 4, third = H - base - blockH >= 150, vh = Math.round(H - base - (third ? blockH : 0)), slim = W < 330;
    const stat = (label, value) => Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(label, 13, FontWeight.Normal, K.soft), say(value, 15, FontWeight.SemiBold, K.ink, M, tnum));
    const week = Array.from({ length: 7 }, (_, i) => g.day - 6 + i), of = d => (d === g.day ? best : log[d] || 0), top = Math.max(4, ...week.map(of));
    const block = !third ? null : Column(M.fillMaxWidth().padding({ horizontal: 16, top: 16 }), Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8) }, stat(slim ? "Runs" : "Runs today", g.runs), stat(slim ? "Steps" : "Steps today", g.steps), stat("Map", known + " of " + N * N)),
      say("Best depth, last 7 days", 13, FontWeight.Normal, K.soft, M.padding({ top: 12, bottom: 6 })),
      Row(M.fillMaxWidth().semantics({ contentDescription: "Best depth by day, today " + best }), { verticalAlignment: Alignment.Bottom }, week.map(d => Column(M.weight(1), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
        Box(M.height(28), { contentAlignment: Alignment.BottomCenter }, Box(M.size(14, Math.max(14, 28 * of(d) / top)).background(of(d) > 0 ? (d === g.day ? K.flame : SIDE) : K.track, CircleShape))), say(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, FontWeight.Normal, K.soft)))));
    return root(Column(M.fillMaxSize(), view(W, vh),
      Row(M.fillMaxWidth().padding({ horizontal: 16, top: 12 }).heightIn({ min: ph }), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(16) }, map(88), Column(M.weight(1),
        Row(M.fillMaxWidth(), soft("Depth"), Spacer(M.weight(1)), soft((slim ? "Best " : "Best today ") + best)), Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(4) }, number(), facing(false)), torch(g, M.fillMaxWidth().padding({ top: 4 }), !slim))),
      block, Spacer(M.weight(1)), keys(g, m, M.fillMaxWidth().padding({ horizontal: pad, bottom: pad }), 44, true)));
  },
};
