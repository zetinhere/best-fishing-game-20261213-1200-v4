// Interface that stays out of the water: one top bar (creel counted, warmth,
// clock), one prompt line, phase meters only when they matter, and the hut
// market / dex / help as panels over a still-visible lake.
import { SPECIES, UPGRADES, MOOD_LABEL, spotById } from "./lake-data.js";
import { creelKg, creelValue, clockLabel, flasherMarks, readCadence } from "./sim.js";
import { drawFish, W, H } from "./art.js";
import { clamp } from "./rng.js";

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(ctx, x, y, w, h, alpha = 0.9) {
  ctx.fillStyle = `rgba(8,26,48,${alpha})`; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(150,210,255,.4)"; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = "rgba(255,255,255,.16)"; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill();
}

export function drawHud(ctx, g, view) {
  panel(ctx, 18, 14, 700, 58, 0.78);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166";
  ctx.font = "700 27px Georgia, serif";
  ctx.fillText("❄ FIRST ICE", 36, 52);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "600 21px Georgia, serif";
  const kg = creelKg(g).toFixed(1);
  ctx.fillText(`🧺 ${g.creel.length} fish · ${kg} kg · worth ${creelValue(g)}`, 238, 52);
  ctx.fillStyle = "#ffd166";
  ctx.fillText(`🪙 ${g.coins}`, 560, 52);
  // Clock + warmth, top right.
  panel(ctx, 1018, 14, 244, 58, 0.78);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "700 22px Georgia, serif";
  ctx.fillText(`☾ ${clockLabel(g)}`, 1036, 52);
  ctx.font = "600 15px Georgia, serif"; ctx.fillStyle = "#bcd9f2";
  ctx.fillText("warmth", 1146, 38);
  bar(ctx, 1146, 44, 100, 10, g.warmth / 100, g.warmth < 28 ? "#ff6b5e" : "#ffb35c");
  // One prompt line, bottom centre — always says the next action.
  ctx.font = "600 22px Georgia, serif";
  const msg = view.panel ? panelHint(view.panel) : g.message;
  const wdt = Math.min(1120, ctx.measureText(msg).width + 44);
  panel(ctx, (W - wdt) / 2, H - 62, wdt, 46, 0.85);
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.fillText(msg, W / 2, H - 32);
  ctx.textAlign = "left";
}

function panelHint(panelName) {
  if (panelName === "market") return "Hut market — S sell the creel · 1–5 buy · B/Esc back to the ice";
  if (panelName === "dex") return "Lake dex — F/Esc back to the ice";
  return "Help — H/Esc back to the ice";
}

export function drawPhaseMeters(ctx, g, view) {
  if (g.phase === "drill") {
    panel(ctx, 440, 120, 400, 74, 0.88);
    ctx.fillStyle = "#fff"; ctx.font = "700 21px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(`Drilling ${spotById(g.spotId).name}…`, W / 2, 150);
    bar(ctx, 480, 162, 320, 14, g.drillProgress, "#7fd4ff");
    ctx.textAlign = "left";
  }
  if (g.phase === "jig" || g.phase === "bite") drawFlasher(ctx, g, view);
  if (g.phase === "fight" && g.fight) {
    const f = g.fight;
    panel(ctx, 872, 96, 372, 128, 0.88);
    ctx.fillStyle = "#fff"; ctx.font = "700 20px Georgia, serif";
    ctx.fillText(f.surge > 0 ? "⚠ SURGE — ease off!" : "Reel while it's calm", 896, 128);
    ctx.font = "600 16px Georgia, serif"; ctx.fillStyle = "#bcd9f2";
    ctx.fillText("line tension", 896, 156);
    bar(ctx, 896, 164, 324, 14, f.tension / 1.2, f.tension > 0.85 ? "#ff6b5e" : f.tension > 0.55 ? "#ffb35c" : "#7fe0a8");
    ctx.fillText("under the hole ◀ A/D ▶", 896, 202);
    // Centring needle: keep it in the green slot.
    ctx.fillStyle = "rgba(255,255,255,.16)"; rr(ctx, 896, 208, 324, 10, 5); ctx.fill();
    ctx.fillStyle = "rgba(127,224,168,.65)"; rr(ctx, 896 + 324 * 0.36, 208, 324 * 0.28, 10, 5); ctx.fill();
    const nx = 896 + 324 * clamp(0.5 + f.angle / 4.8, 0, 1);
    ctx.fillStyle = Math.abs(f.angle) > 1.35 ? "#ff6b5e" : "#ffffff";
    ctx.beginPath(); ctx.moveTo(nx, 204); ctx.lineTo(nx - 7, 192); ctx.lineTo(nx + 7, 192); ctx.closePath(); ctx.fill();
  }
  if (g.phase === "bite") {
    ctx.fillStyle = `rgba(255,71,87,${0.75 + Math.sin(view.time * 18) * 0.25})`;
    ctx.font = "900 64px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("SET THE HOOK!", W / 2, 150);
    ctx.textAlign = "left";
  }
  if ((g.phase === "landed" || g.phase === "lost") && !view.panel) {
    panel(ctx, 330, 104, 620, 92, 0.9);
    ctx.textAlign = "center";
    ctx.fillStyle = g.phase === "landed" ? "#ffd166" : "#ff9a8a";
    ctx.font = "800 30px Georgia, serif";
    ctx.fillText(g.phase === "landed" ? "🎣 THROUGH THE HOLE!" : "It got away…", W / 2, 142);
    ctx.fillStyle = "#eaf6ff"; ctx.font = "600 19px Georgia, serif";
    ctx.fillText("SPACE / click — drop the jig again", W / 2, 174);
    ctx.textAlign = "left";
  }
}

// The flasher: a depth column with the jig mark and the fish mark rising to
// it. Heat colour tells interest; the clear flasher names the mood.
function drawFlasher(ctx, g, view) {
  const x = 1086, y = 96, w = 158, h = 330;
  panel(ctx, x, y, w, h, 0.9);
  ctx.fillStyle = "#ffd166"; ctx.font = "700 17px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("FLASHER", x + w / 2, y + 28);
  const marks = flasherMarks(g);
  const depthMax = spotById(g.spotId).depth;
  const colX = x + 44, colY = y + 48, colH = h - 118;
  const grad = ctx.createLinearGradient(0, colY, 0, colY + colH);
  grad.addColorStop(0, "#17557c"); grad.addColorStop(1, "#04182e");
  ctx.fillStyle = grad; rr(ctx, colX, colY, 44, colH, 8); ctx.fill();
  ctx.fillStyle = "#bcd9f2"; ctx.font = "600 13px Georgia, serif"; ctx.textAlign = "left";
  for (let d = 2; d <= depthMax; d += 2) {
    const yy = colY + (d / depthMax) * colH;
    ctx.fillText(`${d}m`, colX + 52, yy + 4);
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(colX, yy, 44, 1);
    ctx.fillStyle = "#bcd9f2";
  }
  const jigY = colY + (marks.jig / depthMax) * colH;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.moveTo(colX + 8, jigY); ctx.lineTo(colX + 36, jigY - 6); ctx.lineTo(colX + 36, jigY + 6); ctx.closePath(); ctx.fill();
  if (marks.fish != null) {
    const fishY = colY + (marks.fish / depthMax) * colH;
    const heat = marks.heat;
    ctx.fillStyle = heat > 0.75 ? "#ff4757" : heat > 0.45 ? "#ffb35c" : "#7fd4ff";
    const wob = Math.sin(view.time * 6) * 2;
    ctx.beginPath(); ctx.ellipse(colX + 22 + wob, fishY, 17, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "700 14px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(heat > 0.75 ? "HOT!" : heat > 0.45 ? "rising" : "mark", x + w / 2, y + h - 52);
  }
  ctx.fillStyle = "#bcd9f2"; ctx.font = "600 14px Georgia, serif"; ctx.textAlign = "center";
  const moodText = marks.mood ? MOOD_LABEL[marks.mood].split(" — ")[0] : "mood ?";
  ctx.fillText(`wants: ${moodText}`, x + w / 2, y + h - 30);
  ctx.fillStyle = readCadence(g) === marks.mood && marks.mood ? "#7fe0a8" : "#eaf6ff";
  ctx.fillText(`you: ${readCadence(g)}`, x + w / 2, y + h - 10);
  ctx.textAlign = "left";
}

export function drawMarket(ctx, g, view) {
  panel(ctx, 300, 84, 680, 576, 0.94);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166"; ctx.font = "800 34px Georgia, serif";
  ctx.fillText("🏠 Hut Market — the day's worth", W / 2, 132);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "600 21px Georgia, serif";
  ctx.fillText(
    `Creel: ${g.creel.length} fish · ${creelKg(g).toFixed(2)} kg · sells for ${creelValue(g)} coins   (S to sell)`,
    W / 2, 168);
  // Creel rows with little fish portraits.
  const rows = g.creel.slice(-5);
  rows.forEach((f, i) => {
    const y = 206 + i * 38;
    drawFish(ctx, f.species, 430, y - 8, 92, 0, view, false);
    ctx.textAlign = "left"; ctx.fillStyle = "#eaf6ff"; ctx.font = "600 20px Georgia, serif";
    ctx.fillText(`${SPECIES[f.species].name} — ${f.kg.toFixed(2)} kg`, 510, y);
    ctx.fillStyle = "#ffd166"; ctx.textAlign = "right";
    ctx.fillText(`${f.value}`, 920, y);
    ctx.textAlign = "center";
  });
  if (rows.length === 0) {
    ctx.fillStyle = "#9fc3e2"; ctx.font = "italic 600 20px Georgia, serif";
    ctx.fillText("Empty creel — the lake is waiting.", W / 2, 226);
  }
  const top = 206 + Math.max(rows.length, 1) * 38 + 14;
  ctx.fillStyle = "#ffd166"; ctx.font = "700 22px Georgia, serif";
  ctx.fillText(`Gear — you hold 🪙 ${g.coins}`, W / 2, top);
  UPGRADES.forEach((up, i) => {
    const y = top + 34 + i * 34;
    const owned = g.owned[up.id];
    ctx.textAlign = "left"; ctx.font = "600 19px Georgia, serif";
    ctx.fillStyle = owned ? "#7fe0a8" : g.coins >= up.price ? "#ffffff" : "#8aa8c4";
    ctx.fillText(`${i + 1}. ${up.name}${owned ? " ✓" : ` — ${up.price}`}`, 360, y);
    ctx.fillStyle = "#9fc3e2"; ctx.font = "500 16px Georgia, serif";
    ctx.fillText(up.blurb, 640, y);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#bcd9f2"; ctx.font = "600 18px Georgia, serif";
  ctx.fillText("Warm up by the stove: T (warmth back, evening moves on)", W / 2, 642);
  ctx.textAlign = "left";
}

export function drawDex(ctx, g, view) {
  panel(ctx, 250, 92, 780, 560, 0.94);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166"; ctx.font = "800 34px Georgia, serif";
  ctx.fillText("📖 Lake Dex", W / 2, 142);
  const ids = Object.keys(SPECIES);
  ids.forEach((id, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 390 + col * 250, y = 226 + row * 142;
    const seen = g.dex[id];
    ctx.save();
    if (!seen) ctx.globalAlpha = 0.28;
    drawFish(ctx, id, x, y, 168, 0, view, false);
    ctx.restore();
    ctx.fillStyle = seen ? "#ffffff" : "#7d99b5"; ctx.font = "700 18px Georgia, serif";
    ctx.fillText(seen ? SPECIES[id].name : "???", x, y + 52);
    ctx.fillStyle = "#9fc3e2"; ctx.font = "500 15px Georgia, serif";
    ctx.fillText(seen ? `×${seen.count} · best ${seen.bestKg.toFixed(2)} kg · ${SPECIES[id].mood}` : "not yet through the hole", x, y + 74);
  });
  ctx.textAlign = "left";
}

export function drawHelp(ctx, g, view) {
  panel(ctx, 290, 92, 700, 560, 0.95);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166"; ctx.font = "800 34px Georgia, serif";
  ctx.fillText("❄ How to fish First Ice", W / 2, 144);
  const lines = [
    ["1–5 / click", "read the ice sign, pick a spot to drill"],
    ["hold SPACE", "drill through the ice"],
    ["W / S", "raise / lower the glowing jig"],
    ["tap SPACE", "jig it — match the mood: pulse, flutter, or deadstick"],
    ["flasher", "fish mark rises when the cadence is right"],
    ["SPACE on the dip", "set the hook before it lets go"],
    ["hold SPACE", "reel while calm — ease off on the SURGE"],
    ["A / D", "keep the fish centred under the hole"],
    ["B", "hut market: sell the creel, buy gear"],
    ["T", "warm up by the stove (evening moves on)"],
    ["F / H / M", "lake dex · help · mute"],
  ];
  lines.forEach(([key, what], i) => {
    const y = 196 + i * 40;
    ctx.textAlign = "right"; ctx.fillStyle = "#ffd166"; ctx.font = "700 19px Georgia, serif";
    ctx.fillText(key, 560, y);
    ctx.textAlign = "left"; ctx.fillStyle = "#eaf6ff"; ctx.font = "500 19px Georgia, serif";
    ctx.fillText(what, 584, y);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#9fc3e2"; ctx.font = "italic 600 18px Georgia, serif";
  ctx.fillText("Cold hands end the evening — watch your warmth.", W / 2, 626);
  ctx.textAlign = "left";
}
