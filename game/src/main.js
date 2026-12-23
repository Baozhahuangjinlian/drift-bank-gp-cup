// DRIFT BANK GP — game state, input and the main loop.
// Screens: title -> cup menu (12 rounds) -> grid countdown -> race -> results.
// Screenshot staging (?shot=cover|grid|cup|finish) poses real race state —
// karts placed by progress, the player mid-drift with a full bank — and
// freezes it, so the cover frame is the game's own render, not a mock-up.

import { buildTrack, TRACK_COUNT, nearestSample } from "./tracks.js";
import { makeRace, stepRace, rankings, LAPS } from "./physics.js";
import { CUP_POINTS } from "./roster.js";
import { drawRace, drawTitle, drawCupMenu, drawResults, drawCountdown, drawPause, VIEW_W, VIEW_H } from "./render.js";
import { KartAudio } from "./audio.js";

const canvas = document.getElementById("game");
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext("2d");
const audio = new KartAudio();
const tracks = Array.from({ length: TRACK_COUNT }, (_, i) => buildTrack(i));

const state = {
  screen: "title",            // title | cup | countdown | race | results | paused
  mode: "cup", cupRound: 1, cupPoints: Array(8).fill(0),
  trackIndex: 0, race: null, countdown: 3, countTimer: 0, frozen: false, zoom: 1.06,
};
const keys = {};
let lastBank = 0, lastItem = null;

function newRace(trackIndex) {
  state.trackIndex = trackIndex;
  state.race = makeRace(tracks[trackIndex], 1234 + trackIndex * 77);
  lastBank = 0; lastItem = null;
}

function startCountdown() {
  newRace(state.mode === "cup" ? state.cupRound - 1 : state.trackIndex);
  state.screen = "countdown"; state.countdown = 3; state.countTimer = 0;
  audio.ensure(); audio.count(false);
}

function finishRace() {
  rankings(state.race).forEach((kart, i) => {
    state.cupPoints[kart.driverIndex] += CUP_POINTS[i];
  });
  state.screen = "results";
  audio.silence(); audio.fanfare();
}

function playerInput() {
  const steer = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  return {
    steer,
    throttle: keys.ArrowUp || keys.KeyW ? 1 : 0,
    brake: !!(keys.ArrowDown || keys.KeyS),
    drift: !!(keys.ShiftLeft || keys.ShiftRight || keys.Space),
    useItem: !!keys.KeyE,
  };
}

function advance() {
  audio.ensure();
  if (state.screen === "title") { state.mode = "cup"; state.cupRound = 1; state.cupPoints = Array(8).fill(0); state.screen = "cup"; }
  else if (state.screen === "cup") startCountdown();
  else if (state.screen === "results") {
    if (state.mode === "cup" && state.cupRound < 12) { state.cupRound++; state.screen = "cup"; }
    else { state.screen = "title"; }
  }
}

addEventListener("keydown", e => {
  keys[e.code] = true;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "Enter" && ["title", "cup", "results"].includes(state.screen)) advance();
  if (e.code === "KeyP" && state.screen === "race") { state.screen = "paused"; audio.silence(); }
  else if (e.code === "KeyP" && state.screen === "paused") state.screen = "race";
  if (e.code === "KeyR" && (state.screen === "race" || state.screen === "paused")) startCountdown();
  if (e.code === "KeyQ" && state.screen === "paused") state.screen = "title";
  if (e.code === "KeyM") audio.muted = !audio.muted;
});
addEventListener("keyup", e => { keys[e.code] = false; });
canvas.addEventListener("pointerdown", () => {
  if (["title", "cup", "results"].includes(state.screen)) advance();
});

// --- screenshot staging -------------------------------------------------
function placeKart(kart, progress, side, speed) {
  const track = state.race.track;
  const s = ((progress % track.length) + track.length) % track.length;
  let idx = 0, best = Infinity;
  track.pts.forEach((p, i) => { const d = Math.abs(p.s - s); if (d < best) { best = d; idx = i; } });
  const p = track.pts[idx];
  kart.x = p.x + p.nx * side; kart.y = p.y + p.ny * side;
  kart.heading = Math.atan2(p.ty, p.tx);
  kart.vx = p.tx * speed; kart.vy = p.ty * speed; kart.speed = speed;
  kart.sample = nearestSample(track, kart.x, kart.y, idx);
  kart.progress = progress;
  kart.lap = Math.max(1, Math.min(LAPS, Math.floor(progress / track.length) + 1));
}

function stageShot(kind) {
  state.frozen = true;
  if (kind === "cup") {
    state.cupRound = 4; state.cupPoints = [38, 34, 30, 26, 22, 18, 14, 10];
    newRace(3); state.screen = "cup"; return;
  }
  newRace(0);
  const race = state.race, len = race.track.length;
  if (kind === "grid") { state.screen = "countdown"; state.countdown = 3; return; }
  if (kind === "finish") {
    const base = len * LAPS;
    race.karts.forEach((kart, i) => {
      placeKart(kart, base + 60 - i * 46, (i % 2 ? 26 : -26), 150);
      kart.finished = i < 6; kart.finishTime = 118.4 + i * 2.7;
      kart.bankSpent = 44 - i * 4;
    });
    // player second across the line
    const order = [1, 0, 4, 6, 2, 3, 5, 7];
    order.forEach((kartIndex, place) => {
      const kart = race.karts[kartIndex];
      placeKart(kart, base + 90 - place * 46, (place % 2 ? 26 : -26), 150);
      kart.finished = place < 6; kart.finishTime = 118.4 + place * 2.7;
    });
    race.karts[0].bankSpent = 47;
    race.time = 124.2; state.screen = "results"; return;
  }
  // cover: final lap, pack on the finish straight, player mid-drift POS 2/8
  const finishS = len * LAPS;
  const spots = [
    // [kartIndex, metres before finish, side, speed]
    [1, 150, -20, 252], [0, 300, 16, 262], [4, 445, -32, 248],
    [6, 575, 32, 244], [2, 705, -10, 238], [3, 835, 26, 232],
    [5, 965, -28, 228], [7, 1095, 12, 224],
  ];
  state.zoom = 0.84;
  for (const [i, before, side, speed] of spots) {
    placeKart(race.karts[i], finishS - before, side, speed);
  }
  const player = race.karts[0];
  player.drifting = true; player.driftDir = 1; player.bank = 14; player.bankSpent = 33;
  player.heading += 0.38;                       // visibly sideways
  player.item = "pepper";
  player.popups = [{ text: "DRIFT BANK +14 km/h", age: 0.15 }];
  race.karts[4].drifting = true; race.karts[4].bank = 9;
  race.karts[6].boostTime = 1.2; race.karts[6].boostPower = 16;
  // the track's own labelled item-box row sits just ahead of the pack
  race.time = 121.6;
  state.cupRound = 1;
  state.screen = "race";
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else newRace(0);

// --- main loop ------------------------------------------------------------
let last = performance.now(), accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!state.frozen) {
    if (state.screen === "countdown") {
      state.countTimer += dt;
      if (state.countTimer >= 0.85) {
        state.countTimer = 0; state.countdown--;
        audio.count(state.countdown <= 0);
        if (state.countdown < 0) state.screen = "race";
      }
    } else if (state.screen === "race") {
      accumulator += dt;
      const step = 1 / 120;
      while (accumulator >= step) {
        stepRace(state.race, playerInput(), step);
        accumulator -= step;
      }
      const player = state.race.karts[0];
      audio.setEngine(Math.abs(player.speed) * 0.62, player.drifting);
      if (player.bank === 0 && lastBank >= 2) audio.bankChime(lastBank);
      if (player.item && player.item !== lastItem) audio.itemPickup();
      lastBank = player.bank; lastItem = player.item;
      if (player.finished || state.race.karts.filter(k => k.finished).length >= 7) finishRace();
    } else if (state.screen === "title") {
      // attract mode: the AI pack races behind the title
      stepRace(state.race, { steer: 0, throttle: 1, brake: false, drift: false, useItem: false }, dt);
      if (state.race.time > 55) newRace((state.trackIndex + 1) % TRACK_COUNT);
    }
  }
  const race = state.race;
  if (state.screen === "title") drawTitle(ctx, state, race);
  else if (state.screen === "cup") drawCupMenu(ctx, state, tracks);
  else if (state.screen === "results") drawResults(ctx, race, state);
  else {
    drawRace(ctx, race, state);
    if (state.screen === "countdown") drawCountdown(ctx, Math.max(0, state.countdown));
    if (state.screen === "paused") drawPause(ctx);
  }
}
requestAnimationFrame(frame);

// hooks for the screenshot/sim harness (read-only state, no cheats in play)
window.__driftBank = { state, tracks, stageShot };
