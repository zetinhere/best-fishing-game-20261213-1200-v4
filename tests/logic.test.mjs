// Headless logic tests: node tests/logic.test.mjs
import assert from "node:assert/strict";
import {
  createGame, chooseSpot, drillStep, jigStep, tapJig, hookset, fightStep,
  continueFishing, sellCreel, buyUpgrade, warmUp, readCadence, tick,
  creelValue, SPOTS, SPECIES, UPGRADES,
} from "../game/src/sim.js";
import { fishValue } from "../game/src/lake-data.js";

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok - ${name}`); }
  catch (err) { console.error(`FAIL - ${name}: ${err.message}`); process.exitCode = 1; }
}
const DT = 1 / 30;

// Play the cadence the fish wants until it bites (or give up).
function workJig(g, maxSeconds = 60) {
  for (let t = 0; t < maxSeconds && g.phase === "jig"; t += DT) {
    g.time += DT;
    const mood = SPECIES[g.fish.species].mood;
    // Steer the jig to the fish's depth.
    const input = { up: g.jigDepth > g.fish.depth + 0.15, down: g.jigDepth < g.fish.depth - 0.15 };
    if (mood === "flutter" && Math.round(t / DT) % 7 === 0) tapJig(g);
    if (mood === "pulse" && Math.round(t / DT) % 42 === 0) tapJig(g);
    jigStep(g, DT, input);
  }
  return g.phase === "bite";
}

// Sensible fight: reel when calm, ease off surges, steer to centre.
function fightSensible(g, maxSeconds = 90) {
  for (let t = 0; t < maxSeconds && g.phase === "fight"; t += DT) {
    g.time += DT;
    fightStep(g, DT, {
      reel: g.fight.surge <= 0,
      left: g.fight.angle > 0.25,
      right: g.fight.angle < -0.25,
    });
  }
  return g.phase;
}

function drilledGame(seed, spotId = "bubbles") {
  const g = createGame(seed);
  chooseSpot(g, spotId);
  for (let t = 0; t < 30 && g.phase === "drill"; t += DT) { g.time += DT; drillStep(g, DT, true); }
  assert.equal(g.phase, "jig");
  return g;
}

test("data integrity: spots, species, upgrades are consistent", () => {
  assert.equal(SPOTS.length, 5);
  assert.equal(Object.keys(SPECIES).length, 9);
  for (const s of SPOTS) for (const id of Object.keys(s.table)) assert.ok(SPECIES[id], id);
  for (const sp of Object.values(SPECIES)) {
    assert.ok(["pulse", "flutter", "deadstick"].includes(sp.mood));
    assert.ok(sp.kg[0] < sp.kg[1] && sp.depth[0] < sp.depth[1] && sp.coins > 0);
  }
  assert.equal(UPGRADES.length, 5);
  assert.ok(fishValue("pike", 4) > fishValue("pike", 1.6));
});

test("deep basin is locked until the auger is owned", () => {
  const g = createGame(3);
  assert.equal(chooseSpot(g, "deepbasin"), false);
  g.coins = 200;
  assert.equal(buyUpgrade(g, "auger"), true);
  assert.equal(chooseSpot(g, "deepbasin"), true);
  assert.equal(g.phase, "drill");
});

test("drilling takes time and opens the hole", () => {
  const g = createGame(4);
  chooseSpot(g, "reededge");
  drillStep(g, DT, false);
  assert.equal(g.drillProgress, 0);
  for (let t = 0; t < 30 && g.phase === "drill"; t += DT) { g.time += DT; drillStep(g, DT, true); }
  assert.equal(g.phase, "jig");
  assert.ok(g.drilled.reededge && g.fish);
});

test("cadence reader distinguishes flutter / pulse / deadstick", () => {
  const g = drilledGame(5);
  assert.equal(readCadence(g), "deadstick");
  tapJig(g);
  assert.equal(readCadence(g), "pulse");
  for (let i = 0; i < 4; i++) { g.time += 0.2; tapJig(g); }
  assert.equal(readCadence(g), "flutter");
});

test("matching cadence earns a bite; full loop lands and counts the catch", () => {
  const g = drilledGame(7);
  assert.ok(workJig(g), "bite earned");
  assert.equal(hookset(g), true);
  assert.equal(g.phase, "fight");
  const result = fightSensible(g);
  assert.equal(result, "landed");
  assert.equal(g.creel.length, 1);
  assert.equal(g.landed, 1);
  assert.ok(g.dex[g.creel[0].species].count === 1);
  continueFishing(g);
  assert.equal(g.phase, "jig");
});

test("wrong cadence at close range never earns a bite quickly", () => {
  const g = drilledGame(11);
  // Force a deadstick fish, then flutter at it relentlessly.
  g.fish.species = "crappie"; g.fish.depth = 4; g.fish.homeDepth = 4; g.jigDepth = 4;
  for (let t = 0; t < 12; t += DT) {
    g.time += DT;
    if (Math.round(t / DT) % 6 === 0) tapJig(g);
    g.jigDepth = 4;
    jigStep(g, DT, {});
    if (g.phase === "bite") break;
    g.fish.species = "crappie"; // keep the same mood if it swapped
  }
  assert.notEqual(g.phase, "bite");
});

test("missed hookset window lets the fish sink away", () => {
  const g = drilledGame(13);
  assert.ok(workJig(g));
  for (let t = 0; t < 3 && g.phase === "bite"; t += DT) { g.time += DT; jigStep(g, DT, {}); }
  assert.equal(g.phase, "jig");
  assert.ok(g.fish.interest < 1);
});

test("reeling through every surge snaps the line", () => {
  let snapped = 0;
  for (let seed = 20; seed < 30; seed++) {
    const g = drilledGame(seed);
    if (!workJig(g) || !hookset(g)) continue;
    for (let t = 0; t < 60 && g.phase === "fight"; t += DT) {
      g.time += DT;
      fightStep(g, DT, { reel: true }); // mash, never steer
    }
    if (g.phase === "lost") snapped++;
  }
  assert.ok(snapped >= 6, `mashing lost ${snapped}/10`);
});

test("sell + buy gating + warm-up", () => {
  const g = drilledGame(17);
  assert.equal(sellCreel(g), 0);
  g.creel.push({ species: "pike", kg: 3, value: 80 });
  assert.equal(creelValue(g), 80);
  const before = g.coins;
  assert.equal(sellCreel(g), 80);
  assert.equal(g.coins, before + 80);
  assert.equal(g.creel.length, 0);
  assert.equal(buyUpgrade(g, "heater"), true);
  assert.equal(buyUpgrade(g, "heater"), false);
  g.warmth = 20; const mins = g.minutes;
  warmUp(g);
  assert.equal(g.warmth, 100);
  assert.ok(g.minutes > mins);
});

test("cold hands force a hut warm-up", () => {
  const g = drilledGame(19);
  g.warmth = 0.01;
  tick(g, 1, {});
  assert.equal(g.phase, "spot");
  assert.equal(g.warmth, 100);
});

test("determinism: same seed, same lake", () => {
  const run = () => {
    const g = drilledGame(42);
    const seen = [];
    for (let i = 0; i < 6; i++) {
      seen.push(`${g.fish.species}:${g.fish.kg.toFixed(3)}`);
      workJig(g);
      if (g.phase === "bite") { hookset(g); fightSensible(g); }
      if (g.phase === "landed" || g.phase === "lost") continueFishing(g);
    }
    return { seen, landed: g.landed, creel: g.creel.length };
  };
  assert.deepEqual(run(), run());
});

test("sensible play lands most hooked fish across seeds", () => {
  let hooked = 0, landed = 0;
  for (let seed = 100; seed < 116; seed++) {
    const g = drilledGame(seed, seed % 2 ? "bubbles" : "hutshadow");
    for (let round = 0; round < 3; round++) {
      if (!workJig(g, 75)) break;
      if (!hookset(g)) break;
      hooked++;
      if (fightSensible(g) === "landed") landed++;
      if (g.phase === "landed" || g.phase === "lost") continueFishing(g);
      g.warmth = 100;
    }
  }
  console.log(`  sensible play: landed ${landed}/${hooked} hooked`);
  assert.ok(hooked >= 24, `hooked ${hooked}`);
  assert.ok(landed / hooked >= 0.72, `landed ${landed}/${hooked}`);
});

console.log(`\n${passed} tests passed${process.exitCode ? " (with failures)" : ""}`);
