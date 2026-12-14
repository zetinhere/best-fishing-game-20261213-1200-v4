// All art is drawn in code: blue-hour sky, aurora, the hut's warm window,
// snow ice with readable sign, and the dark water below where one big fish
// reads at a glance. Cross-section view — surface and depths in one frame.
import { SPECIES, SPOTS, spotById } from "./lake-data.js";
import { clamp } from "./rng.js";

export const W = 1280, H = 800, ICE_Y = 302;
export const holeX = (g) => spotById(g.spotId).x * W;
export const depthScale = (g) => 428 / Math.max(7, spotById(g.spotId).depth);
export const depthY = (g, depth) => ICE_Y + 26 + depth * depthScale(g);

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

export function drawWorld(ctx, g, view) {
  drawSky(ctx, g, view);
  drawFarShore(ctx, view);
  drawWater(ctx, g, view);
  drawIce(ctx, g, view);
  drawHut(ctx, view);
  drawSpotSign(ctx, g, view);
  drawUnderwaterLife(ctx, g, view);
  drawLineAndJig(ctx, g, view);
  drawAngler(ctx, g, view);
  drawSnowfall(ctx, view);
  drawVignette(ctx);
}

function drawSky(ctx, g, view) {
  const night = clamp((g.minutes - (16 * 60 + 40)) / 190, 0, 1);
  const grad = ctx.createLinearGradient(0, 0, 0, ICE_Y);
  grad.addColorStop(0, night > 0.6 ? "#0b1e42" : "#1d3a68");
  grad.addColorStop(0.55, "#37598c");
  grad.addColorStop(0.86, "#c96f4a");
  grad.addColorStop(1, "#f2a65e");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, ICE_Y);
  // Stars fade in as the blue hour deepens.
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 210;
    ctx.globalAlpha = (0.25 + night * 0.75) * (0.4 + ((i * 37) % 10) / 16);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Aurora ribbons.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = 52 + band * 26 + Math.sin(x / 210 + view.time * 0.25 + band) * 22;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${90 + band * 30},255,190,${0.10 + night * 0.13})`;
    ctx.lineWidth = 17 - band * 4; ctx.lineCap = "round"; ctx.stroke();
  }
  // Low moon.
  const mx = 1095, my = 92;
  const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
  glow.addColorStop(0, "rgba(240,248,255,.5)"); glow.addColorStop(1, "rgba(240,248,255,0)");
  ctx.fillStyle = glow; ellipse(ctx, mx, my, 90, 90); ctx.fill();
  ctx.fillStyle = "#f4f8ff"; ellipse(ctx, mx, my, 30, 30); ctx.fill();
  ctx.fillStyle = "rgba(180,200,225,.55)";
  ellipse(ctx, mx - 9, my - 5, 6, 5); ctx.fill();
  ellipse(ctx, mx + 10, my + 9, 4, 4); ctx.fill();
}

function pine(ctx, x, base, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 3, base - h * 0.18, 6, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13), y = base - h * (0.12 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x, y - h * 0.42);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.beginPath(); ctx.moveTo(x - 7, base - h * 0.86); ctx.lineTo(x + 7, base - h * 0.86); ctx.lineTo(x, base - h); ctx.fill();
}

function drawFarShore(ctx, view) {
  ctx.fillStyle = "#16283f";
  ctx.beginPath(); ctx.moveTo(0, ICE_Y);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, ICE_Y - 34 - Math.sin(x / 150) * 13);
  ctx.lineTo(W, ICE_Y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 50 + ((i * 29) % 17);
    pine(ctx, x, ICE_Y - 16 - Math.sin(x / 150) * 10, 62 + ((i * 41) % 46), i % 3 ? "#10233a" : "#1a3350");
  }
}

function drawWater(ctx, g, view) {
  const grad = ctx.createLinearGradient(0, ICE_Y, 0, H);
  grad.addColorStop(0, "#17557c");
  grad.addColorStop(0.35, "#0d3d63");
  grad.addColorStop(1, "#04182e");
  ctx.fillStyle = grad; ctx.fillRect(0, ICE_Y, W, H - ICE_Y);
  // Light shafts slanting from cracks and the hole.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, w, a] of [[holeX(g), 150, 0.16], [300, 70, 0.06], [900, 90, 0.05], [1150, 60, 0.04]]) {
    const shaft = ctx.createLinearGradient(x, ICE_Y, x + 130, H);
    shaft.addColorStop(0, `rgba(150,220,255,${a})`); shaft.addColorStop(1, "rgba(150,220,255,0)");
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ICE_Y); ctx.lineTo(x + w / 2, ICE_Y);
    ctx.lineTo(x + w / 2 + 170, H); ctx.lineTo(x - w / 2 + 170, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Lake bed, rocks, weed silhouettes.
  ctx.fillStyle = "#062238";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 26 - Math.sin(x / 130 + 2) * 15);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#0a2f47";
  for (let i = 0; i < 12; i++) {
    const x = 60 + i * 108 + ((i * 53) % 40);
    ellipse(ctx, x, H - 34 - ((i * 31) % 18), 42 + ((i * 17) % 30), 17); ctx.fill();
  }
  ctx.strokeStyle = "rgba(46,130,110,.55)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const x = 40 + i * 82 + ((i * 37) % 30), hgt = 70 + ((i * 43) % 90);
    ctx.beginPath(); ctx.moveTo(x, H - 30);
    ctx.quadraticCurveTo(x + Math.sin(view.time + i) * 9, H - 30 - hgt * 0.6, x + Math.sin(view.time * 0.8 + i * 2) * 14, H - 30 - hgt);
    ctx.stroke();
  }
  // Rising bubble strings.
  ctx.fillStyle = "rgba(200,240,255,.5)";
  for (let i = 0; i < 26; i++) {
    const x = (i * 197.3) % W;
    const y = H - ((view.time * 22 + i * 61) % 430);
    ellipse(ctx, x + Math.sin(view.time * 2 + i) * 4, y, 2.4, 2.4); ctx.fill();
  }
}

function drawIce(ctx, g, view) {
  const grad = ctx.createLinearGradient(0, ICE_Y - 26, 0, ICE_Y + 30);
  grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.55, "#dceefb"); grad.addColorStop(1, "#9fcbe8");
  ctx.fillStyle = grad; ctx.fillRect(0, ICE_Y - 26, W, 34);
  ctx.fillStyle = "#7fb6d9"; ctx.fillRect(0, ICE_Y + 8, W, 7);
  // Snow drifts.
  ctx.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 150 + ((i * 47) % 50);
    ellipse(ctx, x, ICE_Y - 24, 85, 15); ctx.fill();
  }
  // The drilled hole: dark water with a bright rim and slush ring.
  const hx = holeX(g);
  if (g.drilled[g.spotId] || g.phase === "fight" || g.phase === "jig" || g.phase === "bite") {
    ctx.fillStyle = "#eaf7ff"; ellipse(ctx, hx, ICE_Y - 14, 58, 15); ctx.fill();
    ctx.fillStyle = "#0a3555"; ellipse(ctx, hx, ICE_Y - 14, 44, 11); ctx.fill();
    ctx.fillStyle = "rgba(170,225,255,.75)"; ellipse(ctx, hx - 12, ICE_Y - 17, 18, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 5; i++) ellipse(ctx, hx - 66 + i * 8, ICE_Y - 22 - ((i * 13) % 6), 7, 4), ctx.fill();
    for (let i = 0; i < 5; i++) ellipse(ctx, hx + 38 + i * 8, ICE_Y - 22 - ((i * 11) % 6), 7, 4), ctx.fill();
  }
}

function drawHut(ctx, view) {
  const x = 66, base = ICE_Y - 22;
  // Lantern glow spilling on the snow.
  const glow = ctx.createRadialGradient(x + 92, base - 74, 10, x + 92, base - 74, 190);
  glow.addColorStop(0, "rgba(255,180,80,.34)"); glow.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = glow; ellipse(ctx, x + 92, base - 60, 200, 120); ctx.fill();
  ctx.fillStyle = "#5a3d2b"; rr(ctx, x, base - 128, 184, 128, 6); ctx.fill();
  ctx.fillStyle = "#6e4c34";
  for (let i = 0; i < 5; i++) ctx.fillRect(x + 6, base - 118 + i * 24, 172, 4);
  // Snowy pitched roof + chimney smoke.
  ctx.fillStyle = "#43301f";
  ctx.beginPath(); ctx.moveTo(x - 18, base - 124); ctx.lineTo(x + 92, base - 182); ctx.lineTo(x + 202, base - 124); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(x - 18, base - 124); ctx.lineTo(x + 92, base - 182); ctx.lineTo(x + 202, base - 124);
  ctx.lineTo(x + 178, base - 124); ctx.lineTo(x + 92, base - 166); ctx.lineTo(x + 6, base - 124); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#3a3f47"; ctx.fillRect(x + 138, base - 176, 20, 44);
  ctx.fillStyle = "rgba(240,248,255,.55)";
  for (let i = 0; i < 4; i++) {
    const t = (view.time * 0.35 + i * 0.27) % 1;
    ellipse(ctx, x + 148 + t * 34, base - 186 - t * 62, 9 + t * 17, 7 + t * 12); ctx.fill();
  }
  // Warm window + door + sign.
  ctx.fillStyle = "#ffca7a"; rr(ctx, x + 24, base - 102, 56, 52, 5); ctx.fill();
  ctx.strokeStyle = "#43301f"; ctx.lineWidth = 5; rr(ctx, x + 24, base - 102, 56, 52, 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 52, base - 102); ctx.lineTo(x + 52, base - 50);
  ctx.moveTo(x + 24, base - 76); ctx.lineTo(x + 80, base - 76); ctx.stroke();
  ctx.fillStyle = "#4a3423"; rr(ctx, x + 108, base - 108, 50, 108, 5); ctx.fill();
  ctx.fillStyle = "#ffca7a"; ellipse(ctx, x + 148, base - 54, 4, 4); ctx.fill();
  ctx.fillStyle = "#2c1e12"; rr(ctx, x + 8, base - 140, 152, 24, 6); ctx.fill();
  ctx.fillStyle = "#ffd9a0"; ctx.font = "700 14px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("HUT · MARKET (B)", x + 84, base - 124);
  // Sled + creel basket beside the hut.
  ctx.strokeStyle = "#7a4a2a"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 196, base - 4); ctx.lineTo(x + 268, base - 4); ctx.stroke();
  ctx.fillStyle = "#8a5a33"; rr(ctx, x + 206, base - 34, 54, 30, 6); ctx.fill();
  ctx.strokeStyle = "#6e4525"; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 212 + i * 13, base - 34); ctx.lineTo(x + 212 + i * 13, base - 5); ctx.stroke(); }
}

function drawSpotSign(ctx, g, view) {
  // Each spot shows its sign on the ice; the chosen one is ringed.
  for (const [i, s] of SPOTS.entries()) {
    const x = s.x * W, y = ICE_Y - 14;
    const chosen = s.id === g.spotId;
    const locked = s.lockedBy && !g.owned[s.lockedBy];
    ctx.save();
    if (s.id === "crackline") {
      ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 3;
      for (let k = 0; k < 5; k++) {
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(k * 1.25) * 52, y + Math.sin(k * 1.25) * 12 - 4); ctx.stroke();
      }
    } else if (s.id === "bubbles") {
      ctx.fillStyle = "rgba(255,255,255,.9)";
      for (let k = 0; k < 9; k++) { ellipse(ctx, x - 38 + (k * 19) % 76, y - 6 + (k * 7) % 12, 4.5, 3); ctx.fill(); }
    } else if (s.id === "hutshadow") {
      ctx.fillStyle = "rgba(255,190,100,.4)"; ellipse(ctx, x, y, 52, 13); ctx.fill();
    } else if (s.id === "reededge") {
      ctx.strokeStyle = "#8a6b3a"; ctx.lineWidth = 4; ctx.lineCap = "round";
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath(); ctx.moveTo(x + k * 14, y + 4);
        ctx.quadraticCurveTo(x + k * 16, y - 34, x + k * 20, y - 52 - Math.abs(k) * -4); ctx.stroke();
        ctx.fillStyle = "#6e4c26"; ellipse(ctx, x + k * 20, y - 56, 4, 10); ctx.fill();
      }
    } else {
      ctx.fillStyle = "rgba(20,50,80,.5)"; ellipse(ctx, x, y, 54, 13); ctx.fill();
    }
    if (g.drilled[s.id]) {
      ctx.fillStyle = "#0a3555"; ellipse(ctx, x, y, 30, 8); ctx.fill();
    }
    if (chosen && g.phase === "spot") {
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
      ellipse(ctx, x, y, 64 + Math.sin(view.time * 4) * 4, 17); ctx.stroke();
    }
    if (g.phase === "spot") {
      ctx.font = "700 16px Georgia, serif"; ctx.textAlign = "center";
      const label = `${i + 1} ${s.name}${locked ? " 🔒" : ""}`;
      const wdt = ctx.measureText(label).width + 20;
      ctx.fillStyle = chosen ? "rgba(20,44,74,.92)" : "rgba(10,28,50,.72)";
      rr(ctx, x - wdt / 2, y - 86, wdt, 28, 9); ctx.fill();
      ctx.fillStyle = chosen ? "#ffd166" : "#dcefff";
      ctx.fillText(label, x, y - 67);
    }
    ctx.restore();
  }
}

export function fishPose(g, view) {
  const hx = holeX(g);
  if (g.phase === "fight" && g.fight) {
    return { x: hx + g.fight.angle * 150, y: depthY(g, g.fight.depth), angle: g.fight.angle * 0.3, hooked: true };
  }
  if (g.phase === "landed" && g.lastCatch) {
    return { x: hx + 120, y: ICE_Y - 44, angle: -0.5, landed: true };
  }
  if (g.fish) {
    const sway = Math.sin(view.time * 1.4) * 12;
    return { x: hx + g.fish.x * 78 + sway, y: depthY(g, g.fish.depth), angle: Math.sin(view.time * 1.1) * 0.08, hooked: g.phase === "bite" };
  }
  return null;
}

function drawUnderwaterLife(ctx, g, view) {
  // Distant silhouettes for depth, kept faint so the hero fish owns the frame.
  ctx.fillStyle = "rgba(120,190,230,.16)";
  for (const [x, y, s] of [[190, 520, 60], [1040, 470, 74], [920, 660, 52]]) {
    const drift = Math.sin(view.time * 0.4 + x) * 26;
    ellipse(ctx, x + drift, y, s, s * 0.32); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + drift - s, y); ctx.lineTo(x + drift - s - 26, y - 18); ctx.lineTo(x + drift - s - 26, y + 18);
    ctx.closePath(); ctx.fill();
  }
  const pose = fishPose(g, view);
  if (!pose) return;
  const speciesId = g.phase === "landed" ? g.lastCatch.species : g.fish?.species;
  const kg = g.phase === "landed" ? g.lastCatch.kg : g.fish?.kg ?? 1;
  if (!speciesId) return;
  const len = clamp(170 + kg * 52, 190, 400);
  drawFish(ctx, speciesId, pose.x, pose.y, len, pose.angle, view, pose.hooked);
}

export function drawFish(ctx, speciesId, x, y, len, angle, view, hooked = false) {
  const s = SPECIES[speciesId];
  const hgt = len * (speciesId === "pike" || speciesId === "sturgeon" ? 0.24 : 0.34);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  const wag = Math.sin(view.time * (hooked ? 11 : 5)) * 0.16;
  // Tail fin.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.58, -hgt * (0.55 + wag), -len * 0.62, -hgt * 0.78);
  ctx.quadraticCurveTo(-len * 0.54, 0, -len * 0.62, hgt * 0.78);
  ctx.quadraticCurveTo(-len * 0.58, hgt * (0.55 - wag), -len * 0.42, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.22, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.18, -hgt * 0.42);
  ctx.fill();
  // Body with belly gradient.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, s.body); grad.addColorStop(0.62, s.body); grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.2, -hgt * 0.58, len * 0.18, -hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.44, -hgt * 0.34, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.44, hgt * 0.36, len * 0.14, hgt * 0.52);
  ctx.quadraticCurveTo(-len * 0.22, hgt * 0.56, -len * 0.46, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(4,24,44,.45)"; ctx.lineWidth = 3; ctx.stroke();
  // Species pattern, clipped to the body.
  ctx.save(); ctx.clip();
  drawPattern(ctx, s.pattern, len, hgt, s);
  // Pectoral fin.
  ctx.fillStyle = s.fin; ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.18);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.72, -len * 0.08, hgt * 0.62);
  ctx.quadraticCurveTo(len * 0.04, hgt * 0.3, len * 0.16, hgt * 0.18);
  ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  // Gill curve, eye, mouth — the mouth is where the line lands.
  ctx.strokeStyle = "rgba(4,24,44,.5)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.42, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ellipse(ctx, len * 0.38, -hgt * 0.16, len * 0.035, len * 0.035); ctx.fill();
  ctx.fillStyle = "#0a1c2e"; ellipse(ctx, len * 0.39, -hgt * 0.16, len * 0.019, len * 0.019); ctx.fill();
  ctx.strokeStyle = "rgba(4,24,44,.65)"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  if (hooked) { ctx.arc(len * 0.5, hgt * 0.08, len * 0.045, 0, Math.PI * 2); }
  else { ctx.moveTo(len * 0.42, hgt * 0.14); ctx.quadraticCurveTo(len * 0.5, hgt * 0.1, len * 0.52, 0); }
  ctx.stroke();
  ctx.restore();
  return { mouthX: x + Math.cos(angle) * len * 0.52, mouthY: y + Math.sin(angle) * len * 0.52 };
}

function drawPattern(ctx, pattern, len, hgt, s) {
  ctx.save();
  if (pattern === "bars") {
    ctx.fillStyle = "rgba(90,40,16,.5)";
    for (let i = 0; i < 6; i++) ctx.fillRect(-len * 0.34 + i * len * 0.13, -hgt * 0.55, len * 0.05, hgt * 1.1);
  } else if (pattern === "speckle" || pattern === "mottle") {
    ctx.fillStyle = pattern === "speckle" ? "rgba(40,90,110,.55)" : "rgba(30,20,50,.5)";
    for (let i = 0; i < 42; i++) {
      const px = -len * 0.42 + ((i * 37 + ((i * i) % 29)) % 100) / 100 * len * 0.86;
      const py = -hgt * 0.42 + ((i * 53 + ((i * 7) % 23)) % 100) / 100 * hgt * 0.8;
      ellipse(ctx, px, py, len * 0.022, len * 0.022); ctx.fill();
    }
  } else if (pattern === "aurora") {
    const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
    grad.addColorStop(0, "rgba(90,255,190,.0)"); grad.addColorStop(0.5, "rgba(255,120,180,.55)"); grad.addColorStop(1, "rgba(90,200,255,.0)");
    ctx.fillStyle = grad; ctx.fillRect(-len / 2, -hgt * 0.18, len, hgt * 0.36);
    ctx.fillStyle = "rgba(10,40,40,.6)";
    for (let i = 0; i < 26; i++) { ellipse(ctx, -len * 0.4 + ((i * 53) % 100) / 100 * len * 0.8, -hgt * 0.4 + ((i * 31) % 100) / 100 * hgt * 0.75, 3.4, 3.4); ctx.fill(); }
  } else if (pattern === "moons") {
    ctx.fillStyle = "rgba(240,250,200,.75)";
    for (let i = 0; i < 14; i++) { ellipse(ctx, -len * 0.4 + (i % 7) * len * 0.13, -hgt * 0.28 + Math.floor(i / 7) * hgt * 0.5, len * 0.03, hgt * 0.13); ctx.fill(); }
  } else if (pattern === "saddle") {
    ctx.fillStyle = "rgba(70,44,14,.55)";
    for (let i = 0; i < 5; i++) { ellipse(ctx, -len * 0.3 + i * len * 0.17, -hgt * 0.34, len * 0.07, hgt * 0.3); ctx.fill(); }
  } else if (pattern === "plates") {
    ctx.fillStyle = "rgba(230,240,248,.85)";
    for (let i = 0; i < 7; i++) {
      const px = -len * 0.36 + i * len * 0.12;
      ctx.beginPath(); ctx.moveTo(px, -hgt * 0.3); ctx.lineTo(px + len * 0.05, 0); ctx.lineTo(px, hgt * 0.3); ctx.lineTo(px - len * 0.05, 0); ctx.closePath(); ctx.fill();
    }
  } else if (pattern === "crown") {
    ctx.fillStyle = "rgba(255,209,102,.9)";
    for (let i = 0; i < 5; i++) { ellipse(ctx, len * 0.3 + (i - 2) * len * 0.045, -hgt * 0.52 - (2 - Math.abs(i - 2)) * 7, 5, 5); ctx.fill(); }
    ctx.strokeStyle = "rgba(160,220,255,.7)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-len * 0.44, 0); ctx.quadraticCurveTo(0, -hgt * 0.2, len * 0.48, 0); ctx.stroke();
  } else { // sheen
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(-len / 2, -hgt * 0.34, len, hgt * 0.2);
  }
  ctx.restore();
}

function drawLineAndJig(ctx, g, view) {
  const hx = holeX(g);
  if (!["jig", "bite", "fight", "landed"].includes(g.phase)) return;
  const pose = fishPose(g, view);
  let endX = hx, endY = depthY(g, g.jigDepth);
  if (g.phase === "fight" && pose) {
    const kg = g.fish?.kg ?? 1;
    const len = clamp(170 + kg * 52, 190, 400);
    endX = pose.x + Math.cos(pose.angle) * len * 0.52;
    endY = pose.y + Math.sin(pose.angle) * len * 0.52;
  } else if (g.phase === "bite" && pose) {
    endX = pose.x + 90; endY = pose.y - 6;
  }
  // One line, readable: taut and bright in a fight, slack curve while jigging.
  const tension = g.phase === "fight" ? g.fight.tension : 0.25;
  ctx.strokeStyle = tension > 0.85 ? "#ff8a7a" : "rgba(240,250,255,.92)";
  ctx.lineWidth = g.phase === "fight" ? 3.4 : 2.4;
  ctx.beginPath();
  ctx.moveTo(hx, ICE_Y - 16);
  const bow = g.phase === "fight" ? (1 - clamp(tension, 0, 1)) * 26 : 34;
  ctx.quadraticCurveTo((hx + endX) / 2 + bow, (ICE_Y + endY) / 2, endX, endY);
  ctx.stroke();
  if (g.phase === "jig" || g.phase === "bite") {
    // The glowing jig: a little lantern the fish can see in the dark.
    const pulse = 1 + Math.sin(view.time * 5) * 0.18;
    const glow = ctx.createRadialGradient(endX, endY, 2, endX, endY, 46 * pulse);
    glow.addColorStop(0, "rgba(255,214,110,.85)"); glow.addColorStop(1, "rgba(255,214,110,0)");
    ctx.fillStyle = glow; ellipse(ctx, endX, endY, 46 * pulse, 46 * pulse); ctx.fill();
    ctx.fillStyle = "#ffd166"; ellipse(ctx, endX, endY, 9, 13); ctx.fill();
    ctx.fillStyle = "#e4572e"; ellipse(ctx, endX, endY - 8, 7, 6); ctx.fill();
    ctx.strokeStyle = "#dfe9ee"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(endX + 6, endY + 14, 7, Math.PI * 0.2, Math.PI * 1.5); ctx.stroke();
  }
}

function drawAngler(ctx, g, view) {
  const hx = holeX(g);
  const x = hx - 118, base = ICE_Y - 22;
  const drilling = g.phase === "drill";
  const fighting = g.phase === "fight";
  const lean = fighting ? clamp(g.fight.angle, -1, 1) * 9 : Math.sin(view.time * 1.2) * 2;
  // Bucket seat + legs.
  ctx.fillStyle = "#c0392b"; rr(ctx, x - 24, base - 42, 52, 42, 5); ctx.fill();
  ctx.fillStyle = "#96281b"; ctx.fillRect(x - 24, base - 42, 52, 9);
  ctx.strokeStyle = "#2c3e57"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 4, base - 44); ctx.lineTo(x + 44, base - 40); ctx.lineTo(x + 52, base - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, base - 44); ctx.lineTo(x + 26, base - 34); ctx.lineTo(x + 30, base - 4); ctx.stroke();
  ctx.fillStyle = "#1d2a3d";
  rr(ctx, x + 40, base - 12, 30, 12, 5); ctx.fill();
  rr(ctx, x + 18, base - 12, 30, 12, 5); ctx.fill();
  // Parka body, fur hood, face.
  ctx.fillStyle = "#d35400";
  ctx.beginPath();
  ctx.moveTo(x - 30, base - 40);
  ctx.quadraticCurveTo(x - 38 + lean, base - 112, x - 8 + lean, base - 126);
  ctx.quadraticCurveTo(x + 30 + lean, base - 122, x + 34, base - 78);
  ctx.quadraticCurveTo(x + 36, base - 48, x + 24, base - 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f5e6cc"; ellipse(ctx, x + 8 + lean, base - 132, 27, 29); ctx.fill();
  ctx.fillStyle = "#f2c49b"; ellipse(ctx, x + 13 + lean, base - 130, 18, 20); ctx.fill();
  ctx.fillStyle = "#8e44ad"; ctx.beginPath(); ctx.arc(x + 8 + lean, base - 140, 21, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#ffffff"; ellipse(ctx, x + 8 + lean, base - 162, 8, 8); ctx.fill();
  ctx.fillStyle = "#22303f"; ellipse(ctx, x + 22 + lean, base - 132, 3, 3.4); ctx.fill();
  ctx.strokeStyle = "#b97a56"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x + 20 + lean, base - 122, 7, 0.2, 1.7); ctx.stroke();
  // Scarf.
  ctx.strokeStyle = "#27ae60"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x - 12 + lean, base - 112); ctx.quadraticCurveTo(x + 14 + lean, base - 104, x + 30 + lean, base - 112); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 24 + lean, base - 108); ctx.lineTo(x + 34 + lean + Math.sin(view.time * 3) * 3, base - 76); ctx.stroke();

  if (drilling) {
    // Auger: shaft into the ice, handles spinning, ice chips flying.
    const ax = hx, top = base - 96;
    ctx.strokeStyle = "#95a5b5"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(ax, top); ctx.lineTo(ax, ICE_Y - 8); ctx.stroke();
    ctx.strokeStyle = "#5d6d7e"; ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const yy = top + 22 + i * 20;
      ctx.beginPath(); ctx.moveTo(ax - 17, yy); ctx.lineTo(ax + 17, yy + 9); ctx.stroke();
    }
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 9; ctx.lineCap = "round";
    const spin = Math.sin(view.time * 9) * 26;
    ctx.beginPath(); ctx.moveTo(ax - 34, top - 6 + spin * 0.3); ctx.lineTo(ax + 34, top - 6 - spin * 0.3); ctx.stroke();
    ctx.strokeStyle = "#d35400"; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(x + 24 + lean, base - 96); ctx.lineTo(ax - 26, top - 4); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let i = 0; i < 14; i++) {
      const t = (view.time * 1.6 + i * 0.37) % 1;
      ellipse(ctx, ax + Math.sin(i * 2.4) * 52 * t, ICE_Y - 16 - t * 44 + t * t * 40, 3.4, 2.6); ctx.fill();
    }
  } else if (g.phase !== "spot") {
    // Short ice rod, bent by the fight; tip over the hole.
    const handX = x + 52 + lean, handY = base - 84;
    const tipX = hx + 6, tipY = ICE_Y - 74 - (g.phase === "bite" ? 16 : 0) + (fighting ? g.fight.tension * 22 : Math.sin(view.time * 2) * 3);
    ctx.strokeStyle = "#d35400"; ctx.lineWidth = 14; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 22 + lean, base - 98); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(handX - 26, handY + 12);
    ctx.quadraticCurveTo((handX + tipX) / 2, Math.min(handY, tipY) - (fighting ? 6 : 26), tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = "#f1c40f"; ellipse(ctx, handX - 8, handY + 14, 10, 10); ctx.fill();
    ctx.strokeStyle = "rgba(240,250,255,.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(hx, ICE_Y - 16); ctx.stroke();
    // Spring bobber flag flips on the bite.
    if (g.phase === "bite") {
      ctx.fillStyle = "#ff4757";
      ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(tipX + 34, tipY - 12); ctx.lineTo(tipX + 4, tipY + 8); ctx.closePath(); ctx.fill();
    }
  }
  // Lantern on the ice beside the hole.
  const lx = hx + 92, ly = ICE_Y - 24;
  const glow = ctx.createRadialGradient(lx, ly - 22, 4, lx, ly - 22, 105);
  glow.addColorStop(0, "rgba(255,196,96,.5)"); glow.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = glow; ellipse(ctx, lx, ly - 22, 105, 80); ctx.fill();
  ctx.fillStyle = "#2c3e57"; rr(ctx, lx - 15, ly - 46, 30, 46, 6); ctx.fill();
  ctx.fillStyle = "#ffd166"; rr(ctx, lx - 10, ly - 40, 20, 30, 4); ctx.fill();
  ctx.strokeStyle = "#2c3e57"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(lx, ly - 46, 13, Math.PI, 0); ctx.stroke();
}

function drawSnowfall(ctx, view) {
  ctx.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < 70; i++) {
    const x = (i * 149.3 + view.time * 26) % W;
    const y = (i * 83.7 + view.time * 44) % ICE_Y;
    ctx.globalAlpha = 0.35 + ((i * 29) % 10) / 18;
    ellipse(ctx, x, y, 2.2, 2.2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(2,10,24,.42)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
}
