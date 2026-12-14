// Pure simulation for First Ice: drill a hole where the ice sign looks right,
// lower a glowing jig, match the cadence the fish's mood wants, set the hook
// on the dip, then fight it up through the hole without letting it angle
// under the ice. No DOM here — tests drive this file headlessly.
import { makeRng, clamp } from "./rng.js";
import { SPOTS, SPECIES, UPGRADES, spotById, rollSpecies, fishValue } from "./lake-data.js";

export const PHASES = ["spot", "drill", "jig", "bite", "fight", "landed", "lost"];

export function createGame(seed = 1) {
  return {
    rng: makeRng(seed),
    seed,
    phase: "spot",
    spotId: "bubbles",
    drilled: {},            // spotId -> true once a hole is open there
    drillProgress: 0,
    jigDepth: 3,           // metres under the ice
    jigLift: 0,            // current upward jig velocity from a tap
    cadence: [],            // recent tap timestamps (seconds)
    stillTime: 0,
    fish: null,            // the one cruising fish {species, depth, x, interest, moodKnown}
    biteTimer: 0,
    fight: null,           // {depth, angle, tension, surge, surgeTimer, stamina}
    warmth: 100,
    minutes: 16 * 60 + 40, // blue hour begins 16:40
    coins: 35,
    creel: [],             // {species, kg, value}
    dex: {},               // speciesId -> {count, bestKg}
    owned: {},
    landed: 0, lost: 0, hooked: 0,
    message: "Read the ice. Pick a spot to drill (1–5 or click).",
    lastCatch: null,
    time: 0,
  };
}

export const spot = (g) => spotById(g.spotId);
export const creelKg = (g) => g.creel.reduce((s, f) => s + f.kg, 0);
export const creelValue = (g) => g.creel.reduce((s, f) => s + f.value, 0);
export const clockLabel = (g) => {
  const m = Math.floor(g.minutes) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

function advanceClock(g, dt, rate = 1) {
  g.minutes += dt * rate * 0.55; // a fishing minute passes in ~2 real seconds
  const drain = g.owned.heater ? 0.32 : 0.64;
  g.warmth = clamp(g.warmth - dt * drain, 0, 100);
}

export function chooseSpot(g, spotId) {
  const s = spotById(spotId);
  if (s.lockedBy && !g.owned[s.lockedBy]) {
    g.message = `${s.name} is black ice — the power auger (hut, B) opens it.`;
    return false;
  }
  g.spotId = s.id;
  g.fish = null; g.fight = null;
  if (g.drilled[s.id]) {
    g.phase = "jig";
    g.message = `Hole's open at ${s.name}. Lower the glow jig (W/S depth, SPACE to jig).`;
    summonFish(g);
  } else {
    g.phase = "drill";
    g.drillProgress = 0;
    g.message = `${s.name}: ${s.sign}. Hold SPACE to drill through ${Math.round(s.ice * 40)} cm of ice.`;
  }
  return true;
}

export function drillStep(g, dt, holding) {
  if (g.phase !== "drill") return;
  advanceClock(g, dt, 1.6);
  if (!holding) return;
  const speed = g.owned.auger ? 0.85 : 0.42;
  g.drillProgress = clamp(g.drillProgress + (dt * speed) / spot(g).ice, 0, 1);
  if (g.drillProgress >= 1) {
    g.drilled[g.spotId] = true;
    g.phase = "jig";
    g.jigDepth = Math.min(3, spot(g).depth - 1);
    g.message = "Through! Dark water wells up. Work the jig — watch the flasher.";
    summonFish(g);
  }
}

// A new fish cruises in below the hole at its species' depth.
export function summonFish(g) {
  const speciesId = rollSpecies(g.rng, spot(g));
  const s = SPECIES[speciesId];
  const depth = clamp(g.rng.range(s.depth[0], s.depth[1]), 1.6, spot(g).depth - 0.6);
  g.fish = {
    species: speciesId, depth, homeDepth: depth,
    x: g.rng.range(-2.6, 2.6), interest: 0, patience: g.rng.range(26, 40),
    kg: g.rng.range(s.kg[0], s.kg[1]),
  };
  g.cadence = []; g.stillTime = 0;
  return g.fish;
}

// What cadence is the player actually fishing right now?
export function readCadence(g) {
  const recent = g.cadence.filter((t) => g.time - t < 3.2);
  if (recent.length >= 4) return "flutter";
  if (recent.length >= 1) return "pulse";
  return "deadstick";
}

export function tapJig(g) {
  if (g.phase !== "jig") return;
  g.cadence.push(g.time);
  g.jigLift = 1.5;
  g.stillTime = 0;
}

export function jigStep(g, dt, input = {}) {
  if (g.phase !== "jig" && g.phase !== "bite") return;
  advanceClock(g, dt);
  const maxDepth = spot(g).depth - 0.4;
  if (input.up) g.jigDepth = clamp(g.jigDepth - dt * 2.4, 0.8, maxDepth);
  if (input.down) g.jigDepth = clamp(g.jigDepth + dt * 2.4, 0.8, maxDepth);
  // A tapped jig rises, then sinks back on the glow's weight.
  g.jigDepth = clamp(g.jigDepth - g.jigLift * dt, 0.8, maxDepth);
  g.jigLift = Math.max(-0.55, g.jigLift - dt * 3.2);
  if (g.cadence.length === 0 || g.time - g.cadence[g.cadence.length - 1] > 0.9) g.stillTime += dt;
  else g.stillTime = 0;

  const fish = g.fish ?? summonFish(g);
  const s = SPECIES[fish.species];
  const gap = Math.abs(fish.depth - g.jigDepth);
  const near = clamp(1 - gap / 2.6, 0, 1);
  const matching = readCadence(g) === s.mood;
  // The fish rises toward a jig that moves the way it wants; wrong cadence
  // at close range spooks it back down.
  if (matching && near > 0.25) {
    fish.interest = clamp(fish.interest + dt * 0.34 * near * (g.owned.glow ? 1.4 : 1), 0, 1);
    fish.depth += (g.jigDepth - fish.depth) * dt * 0.55;
    fish.x += (0 - fish.x) * dt * 0.5;
  } else if (!matching && near > 0.6) {
    fish.interest = clamp(fish.interest - dt * 0.22, 0, 1);
    fish.depth += (fish.homeDepth - fish.depth) * dt * 0.4;
  } else {
    fish.interest = clamp(fish.interest - dt * 0.03, 0, 1);
  }
  // A fish that is already rising to the jig stays curious; only a bored
  // mark drifts off and is replaced.
  fish.patience -= dt * (fish.interest > 0.45 ? 0.25 : 1);
  if (fish.patience <= 0) {
    g.message = "The mark fades off the flasher. Another shape slides in…";
    summonFish(g);
    return;
  }
  if (g.phase === "jig" && fish.interest >= 1 && gap < 0.85) {
    g.phase = "bite";
    g.biteTimer = g.owned.rod ? 1.05 : 0.8;
    g.message = "Rod tip dips — SET THE HOOK! (SPACE)";
  } else if (g.phase === "bite") {
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      g.phase = "jig";
      fish.interest = 0.45;
      fish.depth = fish.homeDepth;
      g.message = "Too slow — it felt the jig and sank away. Win it back.";
    }
  }
}

export function hookset(g) {
  if (g.phase !== "bite" || !g.fish) return false;
  const s = SPECIES[g.fish.species];
  g.hooked += 1;
  g.phase = "fight";
  g.fight = {
    depth: g.fish.depth, angle: g.fish.x * 0.35, tension: 0.35,
    surge: 0, surgeTimer: g.rng.range(1.6, 2.8), stamina: 1,
    power: s.fight * (0.75 + g.fish.kg / s.kg[1] * 0.5),
  };
  g.message = `Hooked! Keep it under the hole (A/D), reel (hold SPACE), ease off on the surge.`;
  return true;
}

// Fight: reel to lift it, but reeling through a surge spikes tension; letting
// it angle sideways under the ice saws the line on the hole's edge.
export function fightStep(g, dt, input = {}) {
  if (g.phase !== "fight" || !g.fight) return;
  advanceClock(g, dt, 0.7);
  const f = g.fight;
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0 && f.surge <= 0) {
    f.surge = g.rng.range(0.7, 1.15);
    f.surgeTimer = g.rng.range(1.8, 3.2) / f.power;
    f.surgeDir = g.rng.chance(0.5) ? -1 : 1;
  }
  const surging = f.surge > 0;
  if (surging) f.surge -= dt;

  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  f.angle += steer * dt * 1.5;
  if (surging) f.angle += (f.surgeDir ?? 1) * dt * 0.85 * f.power;
  f.angle += Math.sin(g.time * 1.7) * dt * 0.16 * f.power; // head shakes
  f.angle = clamp(f.angle, -2.4, 2.4);

  const edge = Math.abs(f.angle) > 1.35; // line grinding the ice lip
  if (input.reel) {
    f.depth -= dt * (surging ? 0.12 : 0.85) / (0.7 + f.power * 0.45);
    f.tension += dt * (surging ? 1.15 : 0.34) * f.power * (g.owned.rod ? 0.78 : 1);
    f.stamina -= dt * 0.16;
  } else {
    f.depth += dt * (surging ? 0.75 : 0.22) * f.power;
    f.tension -= dt * 0.85;
    f.stamina -= dt * 0.045;
  }
  if (edge) f.tension += dt * 0.55;
  f.tension = clamp(f.tension, 0, 1.25);
  f.depth = clamp(f.depth, 0, spot(g).depth - 0.3);

  if (f.tension >= 1.2) return loseFish(g, edge ? "The line sawed through on the ice lip." : "Snap! You reeled through the surge.");
  if (f.depth >= spot(g).depth - 0.35 && f.stamina < 0.25) return loseFish(g, "It shook free in the deep dark.");
  if (f.depth <= 0.55) {
    if (Math.abs(f.angle) > 1.15) { f.depth = 0.9; f.tension += 0.18; g.message = "It won't fit sideways — centre it under the hole!"; }
    else return landFish(g);
  }
}

function landFish(g) {
  const fish = g.fish;
  const value = fishValue(fish.species, fish.kg);
  const entry = { species: fish.species, kg: fish.kg, value };
  g.creel.push(entry);
  g.lastCatch = entry;
  g.landed += 1;
  const dex = g.dex[fish.species] ?? { count: 0, bestKg: 0 };
  dex.count += 1; dex.bestKg = Math.max(dex.bestKg, fish.kg);
  g.dex[fish.species] = dex;
  g.phase = "landed";
  g.fight = null;
  g.message = `${SPECIES[fish.species].name} through the hole — ${fish.kg.toFixed(2)} kg, worth ${value}.`;
}

function loseFish(g, why) {
  g.lost += 1;
  g.phase = "lost";
  g.fight = null;
  g.message = why;
}

export function continueFishing(g) {
  if (g.phase !== "landed" && g.phase !== "lost") return;
  g.phase = "jig";
  g.jigDepth = Math.min(3, spot(g).depth - 1);
  summonFish(g);
  g.message = "Jig back down the hole. The flasher wakes again…";
}

export function warmUp(g) {
  // Duck into the hut: warmth back, but the blue hour moves on.
  g.minutes += 18;
  g.warmth = 100;
  g.message = "Stove, cocoa, feeling back in your fingers. The light is thinner now.";
}

export function sellCreel(g) {
  const total = creelValue(g);
  if (total <= 0) return 0;
  g.coins += total;
  g.creel = [];
  g.message = `Sold the day's catch for ${total} coins at the hut market.`;
  return total;
}

export function buyUpgrade(g, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || g.owned[id] || g.coins < up.price) return false;
  g.coins -= up.price;
  g.owned[id] = true;
  g.message = `${up.name} is yours. ${up.blurb}`;
  return true;
}

// Flasher marks for the HUD: jig depth, fish depth, and how hot the mark is.
export function flasherMarks(g) {
  if (!g.fish) return { jig: g.jigDepth, fish: null, heat: 0, mood: null };
  return {
    jig: g.jigDepth, fish: g.fish.depth, heat: g.fish.interest,
    mood: g.owned.flasher ? SPECIES[g.fish.species].mood : null,
  };
}

export function tick(g, dt, input = {}) {
  g.time += dt;
  if (g.phase === "drill") drillStep(g, dt, input.hold);
  else if (g.phase === "jig" || g.phase === "bite") jigStep(g, dt, input);
  else if (g.phase === "fight") fightStep(g, dt, input);
  if (g.warmth <= 0 && g.phase !== "spot") {
    g.phase = "spot";
    g.fish = null; g.fight = null;
    warmUp(g);
    g.message = "Numb hands — the hut stove saves the evening. Pick a spot again.";
  }
}

export { SPOTS, SPECIES, UPGRADES };
