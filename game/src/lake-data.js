// The frozen lake: five drill spots, nine original species, hut upgrades.
// Spot sign matters — cracks, trapped bubbles, reed shadows and depth decide
// which fish cruise below and how thick the ice is to drill through.

export const SPOTS = [
  { id: "crackline", name: "Crackline", x: 0.30, depth: 7, ice: 0.55, sign: "white cracks fan out",
    hint: "Perch patrol the crack shadow.", table: { perch: 5, crappie: 3, whitefish: 2, walleye: 1 } },
  { id: "bubbles", name: "Bubble Field", x: 0.46, depth: 9, ice: 0.7, sign: "bubbles frozen mid-rise",
    hint: "Something breathes down there.", table: { crappie: 4, burbot: 3, perch: 2, trout: 2 } },
  { id: "hutshadow", name: "Hut Shadow", x: 0.60, depth: 8, ice: 0.62, sign: "lantern glow under ice",
    hint: "Bold fish gather at the light.", table: { walleye: 4, perch: 3, pike: 2, crappie: 2 } },
  { id: "reededge", name: "Reed Edge", x: 0.74, depth: 6, ice: 0.48, sign: "reed stems in the ice",
    hint: "Shallow, quick, and snaggy.", table: { perch: 4, trout: 3, pike: 2, whitefish: 2 } },
  { id: "deepbasin", name: "Deep Basin", x: 0.86, depth: 14, ice: 1.0, sign: "black ice, no bubbles",
    hint: "The old ones sleep deep. Needs the power auger.", lockedBy: "auger",
    table: { sturgeon: 3, burbot: 3, walleye: 2, king: 1 } },
];

// mood = the jig cadence the species wants: pulse (slow lift-fall),
// flutter (quick trembles), deadstick (hold still and let it stare).
export const SPECIES = {
  perch:     { name: "Ember Perch",        mood: "pulse",     depth: [2.5, 5],   kg: [0.2, 0.7],  coins: 14,  fight: 0.35, body: "#e8842c", belly: "#ffd9a0", fin: "#b34a1e", pattern: "bars" },
  crappie:   { name: "Glass Crappie",      mood: "deadstick", depth: [3, 6],     kg: [0.3, 0.9],  coins: 20,  fight: 0.4,  body: "#9fd4d8", belly: "#eefbfb", fin: "#5d9aa8", pattern: "speckle" },
  whitefish: { name: "Snowdrift Whitefish", mood: "flutter",  depth: [2, 4.5],   kg: [0.5, 1.4],  coins: 26,  fight: 0.5,  body: "#dfe9ee", belly: "#ffffff", fin: "#8fb2c4", pattern: "sheen" },
  trout:     { name: "Aurora Trout",       mood: "flutter",   depth: [2.5, 6],   kg: [0.6, 1.8],  coins: 38,  fight: 0.65, body: "#3f8f7a", belly: "#ffe3b3", fin: "#2c6e5c", pattern: "aurora" },
  walleye:   { name: "Copper Walleye",     mood: "pulse",     depth: [4, 8],     kg: [0.8, 2.6],  coins: 48,  fight: 0.7,  body: "#a8742c", belly: "#f4dfae", fin: "#7c521f", pattern: "saddle" },
  burbot:    { name: "Velvet Burbot",      mood: "deadstick", depth: [6, 11],    kg: [1.2, 3.6],  coins: 58,  fight: 0.75, body: "#5c4a72", belly: "#cbb8dd", fin: "#413257", pattern: "mottle" },
  pike:      { name: "Moon Pike",          mood: "pulse",     depth: [3, 7],     kg: [1.5, 4.8],  coins: 72,  fight: 0.9,  body: "#4d7a52", belly: "#e8f0c8", fin: "#33563a", pattern: "moons" },
  sturgeon:  { name: "Lantern Sturgeon",   mood: "deadstick", depth: [9, 13],    kg: [3, 7.5],    coins: 120, fight: 1.05, body: "#6b7f8e", belly: "#e6edf2", fin: "#46586a", pattern: "plates" },
  king:      { name: "King Under the Ice", mood: "flutter",   depth: [8, 12],    kg: [5, 9.5],    coins: 220, fight: 1.25, body: "#274b73", belly: "#bfe3ff", fin: "#17324f", pattern: "crown" },
};

export const UPGRADES = [
  { id: "auger",   name: "Power Auger",    price: 90,  blurb: "Drills twice as fast; opens the Deep Basin." },
  { id: "flasher", name: "Clear Flasher",  price: 70,  blurb: "Flasher names the mood it reads." },
  { id: "rod",     name: "Spring-Bobber Rod", price: 80, blurb: "Wider hookset window, softer surges." },
  { id: "heater",  name: "Hut Heater",     price: 60,  blurb: "Warmth drains half as fast." },
  { id: "glow",    name: "Aurora Glow Jigs", price: 50, blurb: "Interest builds 40% faster." },
];

export const MOOD_LABEL = {
  pulse: "slow pulse — lift, let it fall",
  flutter: "flutter — quick little trembles",
  deadstick: "deadstick — hold it still, let it stare",
};

export function spotById(id) { return SPOTS.find((s) => s.id === id) ?? SPOTS[0]; }

export function rollSpecies(rng, spot) {
  const entries = Object.entries(spot.table);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [id, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return id;
  }
  return entries[entries.length - 1][0];
}

export function fishValue(speciesId, kg) {
  const s = SPECIES[speciesId];
  const mid = (s.kg[0] + s.kg[1]) / 2;
  return Math.max(4, Math.round(s.coins * (0.55 + (kg / mid) * 0.55)));
}
