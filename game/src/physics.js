// DRIFT BANK GP — kart physics, the drift bank, AI drivers and items.
// Pure simulation: no DOM, no canvas. The browser game and the Node sim
// both step this exact code, so a sim result is a result about the game.
//
// THE HOOK: slide sideways to bank boost. While a kart drifts, every metre
// of sideways travel pays +1 km/h into its bank (cap +18). Straighten up
// and the bank is spent at once as boost speed. Long, brave drifts through
// the named corners are literally money in the bank.

import { ROAD_HALF, SAMPLES, nearestSample, distToSegment } from "./tracks.js";
import { DRIVERS, rollItem } from "./roster.js";

export const BANK_CAP = 18;           // km/h, the most a drift can bank
export const LAPS = 3;
const BASE_TOP = 305;                 // world units / second at full speed
const KMH = 0.5;                     // display km/h per world unit/s

export function kmh(speed) { return Math.round(Math.abs(speed) * KMH); }

export function makeKart(driverIndex, gridSlot, track) {
  const start = track.pts[0];
  const row = Math.floor(gridSlot / 2), col = gridSlot % 2;
  const back = 38 + row * 60, side = col === 0 ? -30 : 30;
  return {
    driver: DRIVERS[driverIndex], driverIndex, isPlayer: driverIndex === 0,
    x: start.x - start.tx * back + start.nx * side,
    y: start.y - start.ty * back + start.ny * side,
    heading: Math.atan2(start.ty, start.tx),
    vx: 0, vy: 0, speed: 0,
    sample: 0, progress: -back, lap: 1, finished: false, finishTime: 0,
    drifting: false, driftDir: 0, bank: 0, bankSpent: 0, boostTime: 0, boostPower: 0,
    item: null, shieldTime: 0, starTime: 0, spinTime: 0, offTrack: false,
    lane: (driverIndex % 5 - 2) * 14, wobble: driverIndex * 1.7,
    itemTimer: 2 + driverIndex, popups: [],
  };
}

export function makeRace(track, seed = 1) {
  let s = seed >>> 0 || 1;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const karts = DRIVERS.map((_, i) => makeKart(i, i, track));
  const boxes = [];
  for (const rowSample of track.itemRows) {
    for (const side of [-30, 0, 30]) {
      const p = track.pts[rowSample];
      boxes.push({ x: p.x + p.nx * side, y: p.y + p.ny * side, taken: 0 });
    }
  }
  return { track, karts, boxes, hazards: [], acorns: [], time: 0, rng, events: [] };
}

function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// One kart, one fixed step. input: {steer:-1..1, throttle:0..1, brake, drift, useItem}
export function stepKart(race, kart, input, dt) {
  const { track } = race;
  const d = kart.driver;
  kart.popups = kart.popups.filter(p => (p.age += dt) < 1.4);

  if (kart.spinTime > 0) {
    kart.spinTime -= dt;
    kart.heading += dt * 9;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
  } else {
    const forward = Math.cos(kart.heading), forwardY = Math.sin(kart.heading);
    const speedAlong = kart.vx * forward + kart.vy * forwardY;
    kart.speed = speedAlong;

    // --- drift bank: sideways metres pay +1 km/h each, cap +18 ---
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && speedAlong > 90;
    if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftDir = Math.sign(input.steer); }
    if (kart.drifting) {
      const lateral = Math.abs(-kart.vx * forwardY + kart.vy * forward);
      const metres = Math.max(lateral, speedAlong * 0.42) * dt / 10;
      kart.bank = Math.min(BANK_CAP, kart.bank + metres * 1.9 * d.bankRate);
      if (!input.drift || speedAlong < 55) {
        // straighten up: spend the whole bank as boost
        if (kart.bank >= 2) {
          kart.boostPower = kart.bank;
          kart.boostTime = 0.7 + kart.bank * 0.09;
          kart.bankSpent += kart.bank;
          kart.popups.push({ text: `BANK SPENT +${Math.round(kart.bank)} km/h`, age: 0 });
          race.events.push({ type: "bank", kart: kart.driverIndex, amount: kart.bank });
        }
        kart.bank = 0; kart.drifting = false;
      }
    }

    // steering: sharper while drifting, scaled by grip
    const steerRate = (kart.drifting ? 2.55 : 1.85) * d.grip;
    const speedFactor = Math.min(1, Math.abs(speedAlong) / 70);
    kart.heading += input.steer * steerRate * speedFactor * dt * (speedAlong < 0 ? -1 : 1);

    // engine / brake / boost
    let top = BASE_TOP * d.top;
    if (kart.boostTime > 0) { kart.boostTime -= dt; top += kart.boostPower / KMH; }
    if (kart.starTime > 0) { kart.starTime -= dt; top += 34; }
    if (kart.shieldTime > 0) kart.shieldTime -= dt;
    const accel = kart.drifting ? 135 : 210;
    if (input.throttle > 0 && speedAlong < top) {
      kart.vx += Math.cos(kart.heading) * accel * input.throttle * dt;
      kart.vy += Math.sin(kart.heading) * accel * input.throttle * dt;
    }
    if (input.brake) { kart.vx *= Math.pow(0.25, dt); kart.vy *= Math.pow(0.25, dt); }

    // grip: kill lateral velocity (less while drifting — that slide is the bank)
    const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
    const along = kart.vx * fx + kart.vy * fy;
    let latX = kart.vx - fx * along, latY = kart.vy - fy * along;
    const gripKeep = Math.pow(kart.drifting ? 0.55 : 0.015, dt * d.grip);
    latX *= gripKeep; latY *= gripKeep;
    kart.vx = fx * along + latX; kart.vy = fy * along + latY;

    // drag, heavier off the tarmac (the dirt shortcut drags far less)
    const centre = track.pts[kart.sample];
    const offDist = Math.hypot(kart.x - centre.x, kart.y - centre.y);
    kart.offTrack = offDist > ROAD_HALF;
    let drag = kart.offTrack ? 0.55 : 0.12;
    if (kart.offTrack) {
      const sc = track.shortcut;
      if (distToSegment(kart.x, kart.y, sc.ax, sc.ay, sc.bx, sc.by) < 34) drag = 0.22;
    }
    const keep = Math.pow(1 - drag, dt);
    kart.vx *= keep; kart.vy *= keep;
  }

  kart.x += kart.vx * dt; kart.y += kart.vy * dt;

  // progress along the centre line, unwrapped across laps
  const prevS = track.pts[kart.sample].s;
  kart.sample = nearestSample(track, kart.x, kart.y, kart.sample);
  let ds = track.pts[kart.sample].s - prevS;
  if (ds < -track.length / 2) ds += track.length;
  if (ds > track.length / 2) ds -= track.length;
  kart.progress += ds;
  kart.lap = Math.max(1, Math.min(LAPS, Math.floor(kart.progress / track.length) + 1));
  if (!kart.finished && kart.progress >= track.length * LAPS) {
    kart.finished = true; kart.finishTime = race.time;
    race.events.push({ type: "finish", kart: kart.driverIndex, time: race.time });
  }
}

export function rankings(race) {
  return [...race.karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
}

export function positionOf(race, kart) {
  return rankings(race).indexOf(kart) + 1;
}

function hitKart(race, kart, source) {
  if (kart.starTime > 0) return false;
  if (kart.shieldTime > 0) {
    kart.shieldTime = 0;
    kart.popups.push({ text: "BUBBLE POPPED!", age: 0 });
    race.events.push({ type: "shield", kart: kart.driverIndex, source });
    return true;
  }
  kart.spinTime = 1.1; kart.bank = 0; kart.drifting = false;
  kart.popups.push({ text: "SPUN OUT!", age: 0 });
  race.events.push({ type: "spin", kart: kart.driverIndex, source });
  return true;
}

export function useItem(race, kart) {
  if (!kart.item || kart.spinTime > 0) return;
  const id = kart.item; kart.item = null;
  race.events.push({ type: "item", kart: kart.driverIndex, item: id });
  if (id === "pepper") { kart.boostPower = 22; kart.boostTime = 2.2; kart.popups.push({ text: "TURBO PEPPER!", age: 0 }); }
  else if (id === "bubble") { kart.shieldTime = 12; kart.popups.push({ text: "BUBBLE SHIELD!", age: 0 }); }
  else if (id === "sprinkle") { kart.starTime = 4; kart.popups.push({ text: "STAR SPRINKLES!", age: 0 }); }
  else if (id === "magnet") {
    kart.bank = Math.min(BANK_CAP, kart.bank + 8);
    kart.boostPower = kart.bank; kart.boostTime = 0.7 + kart.bank * 0.09;
    kart.popups.push({ text: `MAGNET BANK +${Math.round(kart.bank)} km/h`, age: 0 });
    kart.bank = 0;
  } else if (id === "peel") {
    race.hazards.push({
      x: kart.x - Math.cos(kart.heading) * 34, y: kart.y - Math.sin(kart.heading) * 34,
      owner: kart.driverIndex, age: 0,
    });
    kart.popups.push({ text: "PEEL DROPPED!", age: 0 });
  } else if (id === "acorn") {
    const ahead = rankings(race).filter(k => k !== kart && !k.finished && k.progress > kart.progress);
    const target = ahead.length ? ahead[ahead.length - 1] : null;
    race.acorns.push({ x: kart.x, y: kart.y, owner: kart.driverIndex, target, age: 0 });
    kart.popups.push({ text: "HOMING ACORN!", age: 0 });
  }
}

// AI driver: aim at a point up the centre line, drift the sharp corners
// (banking like the player), spend items on a timer.
export function aiInput(race, kart, dt) {
  const { track } = race;
  const lookAhead = 55 + Math.abs(kart.speed) * 0.55;
  const targetSample = track.pts[(kart.sample + Math.round(lookAhead / (track.length / SAMPLES))) % SAMPLES];
  const lane = kart.lane + Math.sin(race.time * 0.35 + kart.wobble) * 12;
  const tx = targetSample.x + targetSample.nx * lane;
  const ty = targetSample.y + targetSample.ny * lane;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleWrap(want - kart.heading);
  const curveAhead = Math.max(...[8, 16, 26].map(k => track.pts[(kart.sample + k) % SAMPLES].curve));
  const cornerSpeed = 305 * kart.driver.skill * (1 - Math.min(0.45, curveAhead * 1.15));
  // mild rubber-banding keeps the pack — and the screenshots — together
  const player = race.karts[0];
  const gap = kart.progress - player.progress;
  const rubber = kart.isPlayer ? 1 : Math.max(0.94, Math.min(1.06, 1 - gap / 9000));
  kart.itemTimer -= dt;
  const use = kart.item && kart.itemTimer <= 0;
  if (use) kart.itemTimer = 3 + race.rng() * 5;
  return {
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    throttle: kart.speed < cornerSpeed * rubber ? 1 : 0.25,
    brake: kart.speed > cornerSpeed * rubber + 55,
    drift: Math.abs(diff) > 0.38 && kart.speed > 130,
    useItem: use,
  };
}

// Whole-race step: player input supplied by caller, AI for the other seven,
// item boxes, hazards, acorns and kart-to-kart bumps.
export function stepRace(race, playerInput, dt) {
  race.time += dt;
  for (const kart of race.karts) {
    const input = kart.isPlayer ? playerInput : aiInput(race, kart, dt);
    if (input.useItem) useItem(race, kart);
    stepKart(race, kart, input, dt);
  }
  // item boxes respawn after 6 s
  for (const box of race.boxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    for (const kart of race.karts) {
      if (!kart.item && Math.hypot(kart.x - box.x, kart.y - box.y) < 30) {
        kart.item = rollItem(positionOf(race, kart), race.rng);
        box.taken = 6;
        if (kart.isPlayer) kart.popups.push({ text: "ITEM BOX!", age: 0 });
        break;
      }
    }
  }
  // banana peels
  race.hazards = race.hazards.filter(h => (h.age += dt) < 40);
  for (const h of race.hazards) {
    for (const kart of race.karts) {
      if (h.age > 0.8 && kart.spinTime <= 0 && Math.hypot(kart.x - h.x, kart.y - h.y) < 24) {
        if (hitKart(race, kart, "peel")) h.age = 99;
      }
    }
  }
  // homing acorns chase the kart ahead of their owner
  race.acorns = race.acorns.filter(a => (a.age += dt) < 6);
  for (const a of race.acorns) {
    if (!a.target || a.target.finished) { a.age = 99; continue; }
    const dx = a.target.x - a.x, dy = a.target.y - a.y;
    const m = Math.hypot(dx, dy) || 1;
    a.x += dx / m * 430 * dt; a.y += dy / m * 430 * dt;
    if (m < 26) { hitKart(race, a.target, "acorn"); a.age = 99; }
  }
  // gentle kart-to-kart bumps (star karts shove harder)
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i], b = race.karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < 30 * 30) {
        const d = Math.sqrt(d2), push = (30 - d) / d * 0.5;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
        if (a.starTime > 0 && b.spinTime <= 0) hitKart(race, b, "star");
        if (b.starTime > 0 && a.spinTime <= 0) hitKart(race, a, "star");
      }
    }
  }
}
