// DRIFT BANK GP — the twelve cup tracks.
// Each track is a closed loop of control points. We sample a Catmull-Rom
// spline through them once, then every other system (physics, AI, minimap,
// rendering) reads the same sampled centre line: position, tangent, normal,
// curvature and cumulative length. A track also names its three signature
// corners (36 across the cup) and one dirt shortcut chord that cuts a bend.

export const ROAD_HALF = 60;          // half the tarmac width, world units
export const SAMPLES = 360;           // centre-line samples per lap

// name, theme colours, control-point radii (12 spokes), corner names, shortcut
const DEFS = [
  ["Sunset Bank Circuit", "sunset", [1.00,0.82,0.95,0.70,0.88,1.02,0.78,0.92,0.66,0.90,0.98,0.80],
    ["Amber Hairpin", "Ledger Bend", "Last-Light Chicane"], "the orchard cut"],
  ["Harbour Lantern Loop", "harbour", [0.92,1.00,0.74,0.86,0.68,0.94,1.00,0.76,0.88,0.70,0.96,0.84],
    ["Lantern Turn", "Tidegate Sweep", "Foghorn Elbow"], "the dockyard cut"],
  ["Bamboo Switchbacks", "bamboo", [0.78,0.96,0.66,0.90,0.72,1.00,0.80,0.64,0.94,0.76,0.88,0.70],
    ["Panda Steps", "Rain Gutter", "Bamboo Gate"], "the grove cut"],
  ["Cinder Cone GP", "cinder", [1.02,0.88,0.96,0.80,0.70,0.92,0.84,1.00,0.74,0.90,0.82,0.96],
    ["Ashfall Curve", "Ember Drop", "Crater Rim"], "the ash cut"],
  ["Frostbite Falls", "frost", [0.88,0.72,0.98,0.82,1.00,0.76,0.90,0.68,0.94,0.84,0.72,0.96],
    ["Icicle Bend", "Whiteout Sweep", "Frozen Ledger"], "the snowbank cut"],
  ["Neon Arcade Ring", "neon", [0.96,0.84,0.72,0.98,0.86,0.70,0.94,0.82,1.00,0.78,0.90,0.74],
    ["Pixel Hairpin", "Combo Corner", "Insert-Coin Curve"], "the alley cut"],
  ["Mesa Dust Bowl", "mesa", [1.00,0.90,0.78,0.94,0.82,0.70,0.98,0.86,0.74,0.92,0.80,0.88],
    ["Coyote Bend", "Dust Devil", "Sunset Mesa"], "the canyon cut"],
  ["Coral Reef Run", "coral", [0.84,0.98,0.76,0.90,0.68,0.96,0.82,0.72,1.00,0.86,0.78,0.92],
    ["Anemone Turn", "Tidal Pool", "Reef Gate"], "the lagoon cut"],
  ["Clockwork Yard", "clock", [0.94,0.78,0.90,0.74,0.98,0.84,0.70,0.96,0.80,0.88,0.76,1.00],
    ["Gear Tooth", "Pendulum Sweep", "Boiler Elbow"], "the foundry cut"],
  ["Aurora Ice Shelf", "aurora", [0.90,1.00,0.82,0.72,0.96,0.86,0.76,0.92,0.70,0.98,0.84,0.78],
    ["Northern Lights", "Crevasse Bend", "Polar Ledger"], "the ice-bridge cut"],
  ["Jungle Temple Trail", "jungle", [0.76,0.92,0.68,0.96,0.80,0.72,1.00,0.84,0.70,0.94,0.82,0.88],
    ["Idol Steps", "Canopy Sweep", "River Gate"], "the temple cut"],
  ["Golden Vault Final", "vault", [1.02,0.86,0.98,0.78,0.92,0.74,1.00,0.88,0.80,0.96,0.84,0.90],
    ["Vault Door", "Interest Bend", "The Big Bank"], "the vault cut"],
];

export const THEMES = {
  sunset:  { sky:"#2b1a4a", ground:"#3d7a44", ground2:"#356b3b", road:"#4a4a55", edge:"#f4f1e6", accent:"#ffb347", water:"#2e6f8e" },
  harbour: { sky:"#12304a", ground:"#2f6f5e", ground2:"#28604f", road:"#454b57", edge:"#e8f4f8", accent:"#ffd166", water:"#1d5f7a" },
  bamboo:  { sky:"#173d2a", ground:"#3f8f4f", ground2:"#357a42", road:"#5a5148", edge:"#f7f3d8", accent:"#ffe066", water:"#3a7ca5" },
  cinder:  { sky:"#33161c", ground:"#5c4a42", ground2:"#4e3f38", road:"#3c3c44", edge:"#ffb4a2", accent:"#ff7b54", water:"#7a2e1d" },
  frost:   { sky:"#274b73", ground:"#dceef7", ground2:"#c4e0ef", road:"#5b6b7d", edge:"#ffffff", accent:"#7fd4ff", water:"#3d7ea6" },
  neon:    { sky:"#160a2e", ground:"#241447", ground2:"#1c0f38", road:"#33334d", edge:"#ff5da2", accent:"#37f4e4", water:"#123a6e" },
  mesa:    { sky:"#5a2d16", ground:"#c98d54", ground2:"#b57c45", road:"#6b5a4a", edge:"#fff3d6", accent:"#ff8c42", water:"#4a7a8c" },
  coral:   { sky:"#0d3b4c", ground:"#e8d8a8", ground2:"#dbc48f", road:"#54606e", edge:"#ffffff", accent:"#ff7f6e", water:"#1b9aaa" },
  clock:   { sky:"#2e2a1e", ground:"#6e6248", ground2:"#5d5340", road:"#4c4c52", edge:"#f2e3b3", accent:"#e8b84b", water:"#3f5a5e" },
  aurora:  { sky:"#0b1e3a", ground:"#cfe6f2", ground2:"#b4d4e8", road:"#4e6076", edge:"#b8ffd9", accent:"#6effc3", water:"#2a5a7a" },
  jungle:  { sky:"#12351f", ground:"#2e7d46", ground2:"#256b3a", road:"#5d5044", edge:"#f4ecd0", accent:"#ffd23f", water:"#2e7a8c" },
  vault:   { sky:"#2a2008", ground:"#7a6a34", ground2:"#685a2b", road:"#44444e", edge:"#ffe9a3", accent:"#ffcf3f", water:"#3a5a6e" },
};

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildTrack(index) {
  const [name, theme, radii, corners, shortcutName] = DEFS[index % DEFS.length];
  const ctrl = radii.map((r, i) => {
    const a = (i / radii.length) * Math.PI * 2;
    return { x: Math.cos(a) * 660 * r, y: Math.sin(a) * 490 * r };
  });
  const pts = [];
  for (let s = 0; s < SAMPLES; s++) {
    const u = (s / SAMPLES) * ctrl.length;
    const i = Math.floor(u), t = u - i;
    const p0 = ctrl[(i - 1 + ctrl.length) % ctrl.length];
    const p1 = ctrl[i % ctrl.length];
    const p2 = ctrl[(i + 1) % ctrl.length];
    const p3 = ctrl[(i + 2) % ctrl.length];
    pts.push({ x: catmull(p0.x, p1.x, p2.x, p3.x, t), y: catmull(p0.y, p1.y, p2.y, p3.y, t) });
  }
  // tangents, normals, curvature, cumulative length
  let length = 0;
  for (let s = 0; s < SAMPLES; s++) {
    const a = pts[s], b = pts[(s + 1) % SAMPLES];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y);
    a.s = length; length += a.seg;
    const prev = pts[(s - 1 + SAMPLES) % SAMPLES];
    let tx = b.x - prev.x, ty = b.y - prev.y;
    const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    a.tx = tx; a.ty = ty; a.nx = -ty; a.ny = tx;
  }
  for (let s = 0; s < SAMPLES; s++) {
    const a = pts[s], b = pts[(s + 6) % SAMPLES];
    a.curve = Math.abs(Math.atan2(a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty));
  }
  // three named corners sit at the three sharpest, well-separated samples
  const byCurve = [...pts].sort((p, q) => q.curve - p.curve);
  const cornerAt = [];
  for (const p of byCurve) {
    if (cornerAt.every(c => Math.min(Math.abs(c.s - p.s), length - Math.abs(c.s - p.s)) > length * 0.18)) {
      cornerAt.push(p);
      if (cornerAt.length === 3) break;
    }
  }
  cornerAt.sort((p, q) => p.s - q.s);
  // dirt shortcut: a chord between two centre-line points a bend apart
  const cutFrom = Math.floor(SAMPLES * 0.34), cutTo = Math.floor(SAMPLES * 0.46);
  return {
    index, name, theme: THEMES[theme], themeName: theme, pts, length,
    corners: corners.map((cname, i) => ({ name: cname, x: cornerAt[i].x, y: cornerAt[i].y, s: cornerAt[i].s })),
    shortcut: { name: shortcutName, ax: pts[cutFrom].x, ay: pts[cutFrom].y, bx: pts[cutTo].x, by: pts[cutTo].y },
    itemRows: [0.12, 0.38, 0.62, 0.86].map(f => Math.floor(SAMPLES * f)),
  };
}

export const TRACK_COUNT = DEFS.length;
export const CORNER_COUNT = DEFS.reduce((n, d) => n + d[3].length, 0);
export const SHORTCUT_COUNT = DEFS.length;

// Nearest centre-line sample to (x,y), searching a window around `hint`
// (karts move continuously, so the nearest sample never jumps far).
export function nearestSample(track, x, y, hint = 0, window = 90) {
  let best = hint, bestD = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = ((hint + k) % SAMPLES + SAMPLES) % SAMPLES;
    const p = track.pts[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function sampleAt(track, s) {
  const wrapped = ((s % track.length) + track.length) % track.length;
  // binary search on cumulative length
  let lo = 0, hi = SAMPLES - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.pts[mid].s + track.pts[mid].seg < wrapped) lo = mid + 1; else hi = mid;
  }
  return track.pts[lo];
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
