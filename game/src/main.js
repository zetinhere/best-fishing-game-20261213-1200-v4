// First Ice — entry point: input (keyboard + mouse), the frame loop, sound
// cues on phase changes, deterministic ?seed=, and ?shot= staged scenes the
// screenshots are taken from. The lake itself lives in sim.js / art.js.
import { createGame, chooseSpot, tapJig, hookset, continueFishing, warmUp, sellCreel, buyUpgrade, tick, SPOTS, SPECIES } from "./sim.js";
import { drawWorld, W, H } from "./art.js";
import { drawHud, drawPhaseMeters, drawMarket, drawDex, drawHelp } from "./panels.js";
import { createAudio } from "./audio.js";
import { hashSeed } from "./rng.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
document.getElementById("fallback")?.remove();

const params = new URLSearchParams(location.search);
const seed = params.has("seed") ? hashSeed(params.get("seed")) : (Date.now() % 100000);
const g = createGame(seed);
const view = { time: 0, panel: null };
const audio = createAudio();
const keys = new Set();
let mouseHold = false;
let lastPhase = g.phase;
let soundTimer = 0;

function stageShot(name) {
  // Staged, deterministic scenes for screenshots — real game state, posed.
  g.coins = 148; g.warmth = 78; g.minutes = 17 * 60 + 22;
  g.creel = [
    { species: "perch", kg: 0.52, value: 16 },
    { species: "crappie", kg: 0.74, value: 24 },
    { species: "walleye", kg: 1.9, value: 55 },
    { species: "trout", kg: 1.35, value: 44 },
    { species: "whitefish", kg: 1.1, value: 31 },
  ];
  g.dex = { perch: { count: 3, bestKg: 0.61 }, crappie: { count: 2, bestKg: 0.74 }, walleye: { count: 1, bestKg: 1.9 }, trout: { count: 1, bestKg: 1.35 } };
  g.drilled = { bubbles: true, crackline: true };
  g.owned = { flasher: true };
  if (name === "cover") {
    g.spotId = "bubbles"; g.phase = "fight";
    g.fish = { species: "pike", depth: 4.4, homeDepth: 5, x: 0.4, interest: 1, patience: 30, kg: 3.9 };
    g.fight = { depth: 4.4, angle: 0.55, tension: 0.62, surge: 0, surgeTimer: 2, stamina: 0.7, power: 1 };
    g.message = "Moon Pike on! Keep it under the hole — reel while it's calm.";
  } else if (name === "jig") {
    g.spotId = "bubbles"; g.phase = "jig"; g.jigDepth = 4.1;
    g.fish = { species: "crappie", depth: 4.7, homeDepth: 5.2, x: -0.7, interest: 0.82, patience: 30, kg: 0.8 };
    g.cadence = [];
    g.message = "Glass Crappie rising to the glow — deadstick… hold it still.";
  } else if (name === "spot") {
    g.spotId = "crackline"; g.phase = "spot";
    g.fish = { species: "walleye", depth: 5.2, homeDepth: 5.2, x: 2.2, interest: 0.2, patience: 30, kg: 2.3 };
    g.message = "Read the ice: cracks, bubbles, reeds, black ice. Pick a spot (1–5).";
  } else if (name === "market") {
    g.spotId = "bubbles"; g.phase = "jig"; g.jigDepth = 3.4;
    g.fish = { species: "walleye", depth: 5.6, homeDepth: 6, x: 1.2, interest: 0.3, patience: 30, kg: 2.1 };
    view.panel = "market";
    g.message = "Hut market — the day's worth.";
  }
  view.time = 12.4;
}
const shot = params.get("shot");
if (shot) stageShot(shot);

function pressAction() {
  audio.unlock();
  if (view.panel) return;
  if (g.phase === "bite") { if (hookset(g)) audio.hook(); }
  else if (g.phase === "jig") { tapJig(g); audio.jig(); }
  else if (g.phase === "landed" || g.phase === "lost") continueFishing(g);
  else if (g.phase === "spot") chooseSpot(g, g.spotId);
}

addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  audio.unlock();
  if (key === "m") { g.message = audio.toggleMute() ? "Sound off." : "Sound on."; return; }
  if (key === "escape") { view.panel = null; return; }
  if (key === "b") { view.panel = view.panel === "market" ? null : "market"; audio.select(); return; }
  if (key === "f") { view.panel = view.panel === "dex" ? null : "dex"; audio.select(); return; }
  if (key === "h") { view.panel = view.panel === "help" ? null : "help"; audio.select(); return; }
  if (view.panel === "market") {
    if (key === "s") { if (sellCreel(g) > 0) audio.coins(); }
    else if (key === "t") warmUp(g);
    else if (["1", "2", "3", "4", "5"].includes(key)) {
      const ids = ["auger", "flasher", "rod", "heater", "glow"];
      if (buyUpgrade(g, ids[Number(key) - 1])) audio.coins();
    }
    return;
  }
  if (view.panel) return;
  if (key === "t") { warmUp(g); return; }
  if (key === " ") pressAction();
  else if (["1", "2", "3", "4", "5"].includes(key) && (g.phase === "spot" || g.phase === "jig")) {
    chooseSpot(g, SPOTS[Number(key) - 1].id);
    audio.select();
  }
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
}
canvas.addEventListener("pointerdown", (e) => {
  audio.unlock();
  const p = canvasPoint(e);
  mouseHold = true;
  if (view.panel) return;
  if (g.phase === "spot" || g.phase === "jig") {
    const near = SPOTS.find((s) => Math.abs(s.x * W - p.x) < 78 && p.y > 150 && p.y < 380);
    if (near && near.id !== g.spotId) { chooseSpot(g, near.id); audio.select(); return; }
    if (near && g.phase === "spot") { chooseSpot(g, near.id); return; }
  }
  pressAction();
});
addEventListener("pointerup", () => { mouseHold = false; });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (g.phase === "jig") g.jigDepth = Math.max(0.8, Math.min(13, g.jigDepth + Math.sign(e.deltaY) * 0.35));
}, { passive: false });

function phaseSounds() {
  if (g.phase === lastPhase) return;
  if (g.phase === "bite") audio.bite();
  else if (g.phase === "landed") audio.landed();
  else if (g.phase === "lost") audio.lost();
  else if (g.phase === "jig" && lastPhase === "drill") audio.through();
  lastPhase = g.phase;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.time += dt;
  if (!view.panel && !shot) {
    const input = {
      hold: keys.has(" ") || mouseHold,
      reel: keys.has(" ") || mouseHold,
      up: keys.has("w") || keys.has("arrowup"),
      down: keys.has("s") || keys.has("arrowdown"),
      left: keys.has("a") || keys.has("arrowleft"),
      right: keys.has("d") || keys.has("arrowright"),
    };
    const wasSurge = g.fight?.surge > 0;
    tick(g, dt, input);
    if (g.fight?.surge > 0 && !wasSurge) audio.surge();
    soundTimer -= dt;
    if (soundTimer <= 0) {
      if (g.phase === "drill" && input.hold) { audio.drill(); soundTimer = 0.18; }
      else if (g.phase === "fight" && input.reel) { audio.reel(); soundTimer = 0.14; }
    }
    phaseSounds();
  }
  drawWorld(ctx, g, view);
  drawHud(ctx, g, view);
  if (!view.panel) drawPhaseMeters(ctx, g, view);
  if (view.panel === "market") drawMarket(ctx, g, view);
  else if (view.panel === "dex") drawDex(ctx, g, view);
  else if (view.panel === "help") drawHelp(ctx, g, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for playtesting in the console; harmless in the hosted game.
window.firstIce = { g, SPECIES };
