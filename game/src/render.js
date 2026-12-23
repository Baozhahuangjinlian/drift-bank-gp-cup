// DRIFT BANK GP — canvas rendering.
// A following camera with a slight look-ahead, a ribbon track with kerbs and
// a drop shadow for depth, themed scenery, labelled item boxes, and a HUD
// built around the hook: the big DRIFT BANK meter that fills as you slide.

import { ROAD_HALF, SAMPLES } from "./tracks.js";
import { BANK_CAP, LAPS, kmh, positionOf, rankings } from "./physics.js";
import { DRIVERS, ITEMS, itemById, CUP_POINTS } from "./roster.js";

export const VIEW_W = 1280, VIEW_H = 800;

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, str, x, y, size, colour = "#fff", align = "left", weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(10,10,20,0.55)";
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = colour; ctx.fillText(str, x, y);
}

function ribbon(ctx, track, half, colour, offsetY = 0) {
  ctx.beginPath();
  for (let s = 0; s <= SAMPLES; s++) {
    const p = track.pts[s % SAMPLES];
    const x = p.x + p.nx * half, y = p.y + p.ny * half + offsetY;
    if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let s = SAMPLES; s >= 0; s--) {
    const p = track.pts[s % SAMPLES];
    ctx.lineTo(p.x - p.nx * half, p.y - p.ny * half + offsetY);
  }
  ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
}

function drawScenery(ctx, track, cam) {
  const t = track.theme;
  // ground checker mow stripes
  ctx.fillStyle = t.ground; ctx.fillRect(cam.x - 900, cam.y - 650, 1800, 1300);
  ctx.fillStyle = t.ground2;
  for (let gx = -6; gx < 7; gx++) for (let gy = -5; gy < 6; gy++) {
    if ((gx + gy) % 2 === 0) ctx.fillRect(gx * 180, gy * 180, 180, 180);
  }
  // a lake in the infield and themed props around the outside
  ctx.fillStyle = t.water;
  ctx.beginPath(); ctx.ellipse(0, 0, 150, 105, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath(); ctx.ellipse(-40, -28, 70, 34, 0.4, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < SAMPLES; i += 7) {
    const p = track.pts[i];
    const side = hash(i + track.index * 99) > 0.42 ? 1 : -1;
    const dist = ROAD_HALF + 42 + hash(i * 3) * 95;
    const x = p.x + p.nx * side * dist, y = p.y + p.ny * side * dist;
    if (Math.abs(x - cam.x) > 860 || Math.abs(y - cam.y) > 620) continue;
    const kind = hash(i * 7 + 1);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(x + 5, y + 8, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (kind < 0.62) {                       // tree / pine / palm blob
      ctx.fillStyle = "#6b4a2f"; ctx.fillRect(x - 3, y - 2, 6, 14);
      ctx.fillStyle = track.themeName === "frost" || track.themeName === "aurora" ? "#2e6f5e" : "#2c7a3f";
      ctx.beginPath(); ctx.arc(x, y - 14, 17 + hash(i) * 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath(); ctx.arc(x - 6, y - 20, 8, 0, Math.PI * 2); ctx.fill();
    } else if (kind < 0.82) {                // grandstand / house block
      ctx.fillStyle = "#e8e0cc"; ctx.fillRect(x - 20, y - 14, 40, 28);
      ctx.fillStyle = t.accent;
      ctx.beginPath(); ctx.moveTo(x - 24, y - 14); ctx.lineTo(x, y - 30); ctx.lineTo(x + 24, y - 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#33415c"; ctx.fillRect(x - 6, y - 2, 12, 16);
    } else {                                 // lantern / lamp post
      ctx.strokeStyle = "#2c2c34"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y - 22); ctx.stroke();
      ctx.fillStyle = t.accent;
      ctx.beginPath(); ctx.arc(x, y - 27, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,240,180,0.35)";
      ctx.beginPath(); ctx.arc(x, y - 27, 16, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawTrack(ctx, track) {
  const t = track.theme;
  ribbon(ctx, track, ROAD_HALF + 13, "rgba(0,0,0,0.28)", 10);   // depth shadow
  // dirt shortcut chord under the tarmac edges
  const sc = track.shortcut;
  ctx.strokeStyle = "#a9805a"; ctx.lineWidth = 46; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
  ctx.strokeStyle = "rgba(90,64,40,0.5)"; ctx.lineWidth = 3; ctx.setLineDash([14, 18]);
  ctx.beginPath(); ctx.moveTo(sc.ax, sc.ay); ctx.lineTo(sc.bx, sc.by); ctx.stroke();
  ctx.setLineDash([]);
  ribbon(ctx, track, ROAD_HALF + 9, t.edge);
  ribbon(ctx, track, ROAD_HALF, t.road);
  // red/white kerbs
  for (let s = 0; s < SAMPLES; s += 3) {
    const p = track.pts[s], q = track.pts[(s + 3) % SAMPLES];
    ctx.strokeStyle = (s / 3) % 2 ? "#d64545" : "#f4f1e6"; ctx.lineWidth = 9;
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + p.nx * side * (ROAD_HALF + 4), p.y + p.ny * side * (ROAD_HALF + 4));
      ctx.lineTo(q.x + q.nx * side * (ROAD_HALF + 4), q.y + q.ny * side * (ROAD_HALF + 4));
      ctx.stroke();
    }
  }
  // centre dashes
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 4; ctx.setLineDash([26, 30]);
  ctx.beginPath();
  for (let s = 0; s <= SAMPLES; s++) {
    const p = track.pts[s % SAMPLES];
    if (s === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  // start/finish checker band + gantry
  const p0 = track.pts[0];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 10; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#15151c" : "#ffffff";
    const along = (r - 0.5) * 13, side = -ROAD_HALF + (c + 0.5) * (ROAD_HALF * 2 / 10);
    ctx.save();
    ctx.translate(p0.x + p0.tx * along + p0.nx * side, p0.y + p0.ty * along + p0.ny * side);
    ctx.rotate(Math.atan2(p0.ty, p0.tx));
    ctx.fillRect(-6.5, -ROAD_HALF / 10, 13, ROAD_HALF / 5);
    ctx.restore();
  }
  for (const side of [1, -1]) {
    ctx.fillStyle = "#2c2c34";
    ctx.fillRect(p0.x + p0.nx * side * (ROAD_HALF + 16) - 5, p0.y + p0.ny * side * (ROAD_HALF + 16) - 46, 10, 52);
  }
  ctx.save();
  ctx.translate(p0.x, p0.y); ctx.rotate(Math.atan2(p0.ty, p0.tx));
  ctx.fillStyle = t.accent; rr(ctx, -7, -ROAD_HALF - 30, 14, (ROAD_HALF + 30) * 2, 6); ctx.fill();
  ctx.fillStyle = "rgba(16,20,34,0.85)"; rr(ctx, -7, -52, 14, 104, 6); ctx.fill();
  ctx.restore();
  text(ctx, "FINISH", p0.x, p0.y - ROAD_HALF - 58, 26, "#fff", "center");
  // named-corner signs
  for (const corner of track.corners) {
    const nearFinish = corner.s < 260 || corner.s > track.length - 260;
    const signY = corner.y + (nearFinish ? 104 : -96);
    ctx.fillStyle = "rgba(16,20,34,0.82)";
    rr(ctx, corner.x - 96, signY, 192, 30, 8); ctx.fill();
    text(ctx, corner.name.toUpperCase(), corner.x, signY + 16, 17, t.accent, "center");
  }
  // shortcut label
  text(ctx, `DIRT SHORTCUT · ${track.shortcut.name}`, (sc.ax + sc.bx) / 2, (sc.ay + sc.by) / 2, 17, "#ffe9c4", "center");
}

function drawKart(ctx, kart, time) {
  const d = kart.driver;
  ctx.save(); ctx.translate(kart.x, kart.y);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath(); ctx.ellipse(4, 9, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
  if (kart.drifting) {   // smoke + skid streaks: the slide you are banking
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(240,240,245,${0.34 - i * 0.055})`;
      ctx.beginPath();
      ctx.arc(-Math.cos(kart.heading) * (16 + i * 13) + (hash(i + Math.floor(time * 18)) - 0.5) * 16,
              -Math.sin(kart.heading) * (16 + i * 13) + (hash(i * 3 + Math.floor(time * 18)) - 0.5) * 16,
              7 + i * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.rotate(kart.heading);
  if (kart.boostTime > 0) {   // boost flames, sized by the bank you spent
    const flame = 26 + kart.boostPower * 2.4 + Math.sin(time * 40) * 6;
    const grad = ctx.createLinearGradient(-18, 0, -18 - flame, 0);
    grad.addColorStop(0, "#fff3b0"); grad.addColorStop(0.45, "#ff9f43"); grad.addColorStop(1, "rgba(255,80,40,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(-18 - flame, 0); ctx.lineTo(-18, 8); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#191922";   // wheels
  for (const [wx, wy] of [[13, -15], [13, 15], [-13, -15], [-13, 15]]) {
    rr(ctx, wx - 7, wy - 5, 14, 10, 3); ctx.fill();
  }
  ctx.fillStyle = d.kart;      // body with nose and spoiler
  rr(ctx, -20, -13, 42, 26, 9); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, -9); ctx.lineTo(33, 0); ctx.lineTo(20, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.28)"; rr(ctx, -24, -16, 8, 32, 3); ctx.fill();
  ctx.fillStyle = "#ffffff"; rr(ctx, -4, -4, 20, 8, 4); ctx.fill();   // racing stripe
  ctx.fillStyle = d.suit;      // driver + helmet
  ctx.beginPath(); ctx.arc(-4, 0, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.kart;
  ctx.beginPath(); ctx.arc(-3, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1c2733"; rr(ctx, 1, -6, 6, 12, 3); ctx.fill();     // visor
  ctx.restore();
  if (kart.shieldTime > 0 || kart.starTime > 0) {
    ctx.strokeStyle = kart.starTime > 0 ? "rgba(255,207,63,0.9)" : "rgba(127,212,255,0.85)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 34 + Math.sin(time * 6) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  // name plate
  ctx.fillStyle = kart.isPlayer ? "rgba(255,207,63,0.92)" : "rgba(14,18,30,0.72)";
  rr(ctx, kart.x - 42, kart.y - 58, 84, 22, 7); ctx.fill();
  text(ctx, kart.isPlayer ? "YOU" : d.name, kart.x, kart.y - 46, 15,
       kart.isPlayer ? "#20304a" : "#fff", "center");
  if (kart.isPlayer && kart.bank > 0.4) {
    text(ctx, `BANK +${Math.round(kart.bank)} km/h`, kart.x, kart.y + 46, 21, "#ffcf3f", "center");
  }
  kart.popups.forEach((p, i) => {
    text(ctx, p.text, kart.x, kart.y - 82 - i * 26 - p.age * 22, 20, "#ffe066", "center");
  });
}

function drawMinimap(ctx, race) {
  const { track } = race;
  const x0 = VIEW_W - 252, y0 = 22, w = 230, h = 172;
  ctx.fillStyle = "rgba(12,16,28,0.72)"; rr(ctx, x0, y0, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 2; rr(ctx, x0, y0, w, h, 14); ctx.stroke();
  const sx = v => x0 + w / 2 + v * 0.145, sy = v => y0 + h / 2 + v * 0.145;
  ctx.strokeStyle = "#e8e4d8"; ctx.lineWidth = 7; ctx.beginPath();
  for (let s = 0; s <= SAMPLES; s += 4) {
    const p = track.pts[s % SAMPLES];
    if (s === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y));
  }
  ctx.stroke();
  for (const kart of race.karts) {
    ctx.fillStyle = kart.driver.kart;
    ctx.beginPath(); ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 7 : 5, 0, Math.PI * 2); ctx.fill();
    if (kart.isPlayer) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke(); }
  }
  text(ctx, track.name.toUpperCase(), x0 + w / 2, y0 + h - 16, 14, "#cfd8ea", "center");
}

function drawHud(ctx, race, state) {
  const player = race.karts[0];
  const pos = positionOf(race, player);
  // position + lap, top left
  ctx.fillStyle = "rgba(12,16,28,0.72)"; rr(ctx, 22, 22, 248, 104, 16); ctx.fill();
  text(ctx, `POS ${pos}/8`, 42, 58, 44, pos === 1 ? "#ffcf3f" : "#fff");
  text(ctx, `LAP ${player.lap}/${LAPS}`, 42, 102, 26, "#cfd8ea");
  text(ctx, state.cupRound ? `RACE ${state.cupRound}/12` : "QUICK", 176, 102, 17, "#8fa3c4");
  // standings strip
  rankings(race).forEach((kart, i) => {
    const y = 148 + i * 27;
    ctx.fillStyle = kart.isPlayer ? "rgba(255,207,63,0.88)" : "rgba(12,16,28,0.55)";
    rr(ctx, 22, y - 12, 168, 24, 7); ctx.fill();
    text(ctx, `${i + 1}  ${kart.driver.name}`, 34, y, 16, kart.isPlayer ? "#20304a" : "#e8edf7");
  });
  // THE BANK METER, bottom centre — the whole game in one bar
  const bx = VIEW_W / 2 - 270, by = VIEW_H - 92;
  ctx.fillStyle = "rgba(12,16,28,0.78)"; rr(ctx, bx - 18, by - 40, 576, 104, 18); ctx.fill();
  text(ctx, "DRIFT BANK", bx, by - 16, 22, "#ffcf3f");
  text(ctx, player.drifting ? "SLIDING… every metre pays +1 km/h" :
            player.boostTime > 0 ? `SPENT! +${Math.round(player.boostPower)} km/h boost` :
            "hold SHIFT + steer to drift, release to spend",
       bx + 150, by - 16, 17, "#cfd8ea");
  ctx.fillStyle = "rgba(255,255,255,0.16)"; rr(ctx, bx, by + 2, 470, 30, 9); ctx.fill();
  const fill = Math.min(1, player.bank / BANK_CAP);
  const grad = ctx.createLinearGradient(bx, 0, bx + 470, 0);
  grad.addColorStop(0, "#ffb347"); grad.addColorStop(1, "#ff5d3f");
  ctx.fillStyle = grad; if (fill > 0) { rr(ctx, bx, by + 2, 470 * fill, 30, 9); ctx.fill(); }
  for (let i = 1; i < 6; i++) {
    ctx.fillStyle = "rgba(12,16,28,0.55)";
    ctx.fillRect(bx + 470 * i / 6 - 1.5, by + 2, 3, 30);
  }
  text(ctx, `+${Math.round(player.bank)}`, bx + 486, by + 17, 30, "#ffcf3f");
  text(ctx, "km/h", bx + 486, by + 44, 14, "#8fa3c4");
  // speed + item slot, bottom right
  ctx.fillStyle = "rgba(12,16,28,0.72)"; rr(ctx, VIEW_W - 252, VIEW_H - 132, 230, 110, 16); ctx.fill();
  text(ctx, `${kmh(player.speed + (player.boostTime > 0 ? player.boostPower / 0.5 : 0))}`, VIEW_W - 232, VIEW_H - 96, 46, "#fff");
  text(ctx, "km/h", VIEW_W - 128, VIEW_H - 88, 19, "#8fa3c4");
  if (player.item) {
    const item = itemById(player.item);
    ctx.fillStyle = item.colour; rr(ctx, VIEW_W - 232, VIEW_H - 62, 190, 32, 9); ctx.fill();
    text(ctx, `${item.name}  [E]`, VIEW_W - 137, VIEW_H - 45, 17, "#14202e", "center");
  } else {
    text(ctx, "item box = ?", VIEW_W - 232, VIEW_H - 45, 17, "#8fa3c4");
  }
  // race clock
  const t = race.time;
  const clock = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}.${Math.floor(t * 10) % 10}`;
  text(ctx, clock, VIEW_W / 2, 34, 26, "#fff", "center");
  if (player.offTrack) text(ctx, "OFF TRACK — find the tarmac or the dirt shortcut!", VIEW_W / 2, 70, 20, "#ffb4a2", "center");
}

export function drawRace(ctx, race, state) {
  const { track } = race;
  const player = race.karts[0];
  const cam = {
    x: player.x + Math.cos(player.heading) * 70,
    y: player.y + Math.sin(player.heading) * 55,
  };
  const zoom = state.zoom || 1.06;
  ctx.fillStyle = track.theme.sky; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2); ctx.scale(zoom, zoom); ctx.translate(-cam.x, -cam.y);
  drawScenery(ctx, track, cam);
  drawTrack(ctx, track);
  // item boxes, labelled so a still frame reads instantly
  for (const box of race.boxes) {
    if (box.taken > 0) continue;
    const bob = Math.sin(race.time * 4 + box.x * 0.05) * 4;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath(); ctx.ellipse(box.x + 3, box.y + 16, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffcf3f"; rr(ctx, box.x - 19, box.y - 19 + bob, 38, 38, 8); ctx.fill();
    ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 3; rr(ctx, box.x - 19, box.y - 19 + bob, 38, 38, 8); ctx.stroke();
    text(ctx, "?", box.x, box.y + bob + 1, 30, "#7a4d00", "center");
    text(ctx, "ITEM", box.x, box.y + 32 + bob, 13, "#fff3c4", "center");
  }
  for (const h of race.hazards) {
    ctx.fillStyle = "#ffe066";
    ctx.beginPath(); ctx.ellipse(h.x, h.y, 17, 10, 0.6, 0, Math.PI * 2); ctx.fill();
    text(ctx, "PEEL", h.x, h.y - 20, 13, "#ffe9a3", "center");
  }
  for (const a of race.acorns) {
    ctx.fillStyle = "#c98d54";
    ctx.beginPath(); ctx.arc(a.x, a.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(a.x - 3, a.y - 18, 6, 8);
  }
  const order = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of order) drawKart(ctx, kart, race.time);
  ctx.restore();
  drawHud(ctx, race, state);
  drawMinimap(ctx, race);
}

export function drawTitle(ctx, state, race) {
  drawRace(ctx, race, state);
  ctx.fillStyle = "rgba(10,12,26,0.45)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, "DRIFT BANK GP", VIEW_W / 2, 128, 92, "#ffcf3f", "center");
  text(ctx, "Slide sideways to bank boost — every metre of drift pays +1 km/h when you straighten.",
       VIEW_W / 2, 192, 27, "#ffffff", "center");
  text(ctx, "12 tracks · 8 drivers · 6 items · 12-round cup · 36 named corners · 12 dirt shortcuts · 3 laps",
       VIEW_W / 2, 234, 23, "#cfd8ea", "center");
  const buttons = [
    ["START CUP — race 1 of 12", state.mode === "cup"],
    ["QUICK RACE — pick a track", state.mode === "quick"],
  ];
  buttons.forEach(([label], i) => {
    const y = 300 + i * 84;
    ctx.fillStyle = i === 0 ? "#ffcf3f" : "rgba(20,28,48,0.9)";
    rr(ctx, VIEW_W / 2 - 280, y, 560, 64, 16); ctx.fill();
    text(ctx, label, VIEW_W / 2, y + 33, 27, i === 0 ? "#20304a" : "#fff", "center");
  });
  text(ctx, "Drive: WASD / arrows · Drift: SHIFT (bank it, release to spend) · Item: E · Pause: P",
       VIEW_W / 2, 512, 21, "#e8edf7", "center");
  text(ctx, "Items: " + ITEMS.map(i => i.name).join(" · "), VIEW_W / 2, 550, 19, "#8fa3c4", "center");
  text(ctx, "Click or press ENTER to start the cup", VIEW_W / 2, 606, 22, "#ffcf3f", "center");
}

export function drawCupMenu(ctx, state, tracks) {
  ctx.fillStyle = "#141b30"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, "THE 12-ROUND CUP", VIEW_W / 2, 58, 48, "#ffcf3f", "center");
  text(ctx, "Twelve tracks, three laps each, points 15-12-10-8-6-4-2-1. Bank every drift.",
       VIEW_W / 2, 102, 21, "#cfd8ea", "center");
  tracks.forEach((track, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 70 + col * 395, y = 140 + row * 132;
    const done = state.cupRound > i + 1, next = state.cupRound === i + 1;
    ctx.fillStyle = next ? "#ffcf3f" : done ? "rgba(87,179,104,0.35)" : "rgba(32,42,68,0.9)";
    rr(ctx, x, y, 365, 112, 14); ctx.fill();
    text(ctx, `${i + 1}. ${track.name}`, x + 18, y + 28, 21, next ? "#20304a" : "#fff");
    text(ctx, track.corners.map(c => c.name).join(" · "), x + 18, y + 60, 14, next ? "#4a3a10" : "#aebbd6");
    text(ctx, `shortcut: ${track.shortcut.name}${done ? "  ✓ raced" : next ? "  ← NEXT RACE" : ""}`,
         x + 18, y + 88, 15, next ? "#4a3a10" : "#8fa3c4");
  });
  // cup standings
  const order = DRIVERS.map((d, i) => [d.name, state.cupPoints[i] || 0, d.kart])
    .sort((a, b) => b[1] - a[1]);
  text(ctx, "CUP STANDINGS:  " + order.map(([n, p]) => `${n} ${p}`).join("   "),
       VIEW_W / 2, 692, 19, "#e8edf7", "center");
  text(ctx, "Press ENTER / click to race", VIEW_W / 2, 736, 22, "#ffcf3f", "center");
}

export function drawResults(ctx, race, state) {
  drawRace(ctx, race, state);
  ctx.fillStyle = "rgba(10,12,26,0.62)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const order = rankings(race);
  const playerPos = order.findIndex(k => k.isPlayer) + 1;
  text(ctx, playerPos === 1 ? "YOU WIN! 🏆" : `FINISHED ${playerPos}${["st","nd","rd"][playerPos - 1] || "th"}`,
       VIEW_W / 2, 104, 62, "#ffcf3f", "center");
  text(ctx, `${race.track.name} · 3 laps · banked +${Math.round(race.karts[0].bankSpent)} km/h of drift boost`,
       VIEW_W / 2, 156, 23, "#e8edf7", "center");
  order.forEach((kart, i) => {
    const y = 216 + i * 56;
    ctx.fillStyle = kart.isPlayer ? "#ffcf3f" : "rgba(24,32,54,0.92)";
    rr(ctx, VIEW_W / 2 - 330, y - 24, 660, 48, 12); ctx.fill();
    ctx.fillStyle = kart.driver.kart;
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 286, y, 14, 0, Math.PI * 2); ctx.fill();
    const time = kart.finished
      ? `${Math.floor(kart.finishTime / 60)}:${String(Math.floor(kart.finishTime % 60)).padStart(2, "0")}.${Math.floor(kart.finishTime * 10) % 10}`
      : "still racing";
    text(ctx, `${i + 1}.  ${kart.driver.name}`, VIEW_W / 2 - 256, y, 25, kart.isPlayer ? "#20304a" : "#fff");
    text(ctx, `${time}   +${CUP_POINTS[i]} pts`, VIEW_W / 2 + 300, y, 22,
         kart.isPlayer ? "#20304a" : "#cfd8ea", "right");
  });
  text(ctx, state.cupRound >= 12 ? "ENTER — final cup standings" : "ENTER / click — next race",
       VIEW_W / 2, 706, 24, "#ffcf3f", "center");
}

export function drawCountdown(ctx, n) {
  ctx.fillStyle = "rgba(10,12,26,0.35)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, n > 0 ? String(n) : "GO!", VIEW_W / 2, VIEW_H / 2 - 40, 150,
       n > 0 ? "#ffffff" : "#57e389", "center");
  text(ctx, "8 karts on the grid · 3 laps · drift to bank boost", VIEW_W / 2, VIEW_H / 2 + 70, 26, "#fff", "center");
}

export function drawPause(ctx) {
  ctx.fillStyle = "rgba(10,12,26,0.55)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, "PAUSED", VIEW_W / 2, VIEW_H / 2 - 30, 72, "#ffcf3f", "center");
  text(ctx, "P to resume · R to restart race · Q to quit to title", VIEW_W / 2, VIEW_H / 2 + 40, 24, "#fff", "center");
}
