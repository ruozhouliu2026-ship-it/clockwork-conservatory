// Painted canvas renderer for The Clockwork Conservatory.
// Everything is drawn with gradients, beziers and layered shapes — no images.
import { W, H, INVENTORY_Y, ITEMS, SCENES, hotspotLabel } from './data.js';

// Deterministic pseudo-random for stars / leaves so frames never shimmer.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function glow(ctx, x, y, r, inner, outer = 'rgba(0,0,0,0)') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------------------------------------------------------------- sky & glass
function drawSky(ctx, t, warmth = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, '#0a1e38');
  g.addColorStop(0.45, '#123a52');
  g.addColorStop(0.8, warmth ? '#2c4a4a' : '#1d4a55');
  g.addColorStop(1, '#27584f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, INVENTORY_Y);

  const rand = rng(1234);
  for (let i = 0; i < 190; i++) {
    const x = rand() * W, y = rand() * 430, r = rand() * 1.7 + 0.4;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.4 + i * 1.7);
    ctx.fillStyle = `rgba(230,242,255,${(0.35 + rand() * 0.6) * tw})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Moon, upper right, with halo and craters.
  glow(ctx, 1085, 108, 190, 'rgba(210,230,255,0.35)');
  const mg = ctx.createRadialGradient(1062, 84, 8, 1085, 108, 58);
  mg.addColorStop(0, '#fdfdf4'); mg.addColorStop(1, '#c9d8e8');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(1085, 108, 54, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,205,0.5)';
  for (const [x, y, r] of [[1062, 92, 10], [1102, 128, 8], [1088, 78, 6], [1052, 124, 6]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGlassDome(ctx, cx = 640, topY = 26, baseY = 500, halfW = 660) {
  ctx.save();
  ctx.strokeStyle = 'rgba(170,220,235,0.4)';
  ctx.lineWidth = 3;
  // Concentric arcs of the glass vault.
  for (let i = 0; i < 5; i++) {
    const f = 1 - i * 0.17;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, halfW * f, (baseY - topY) * f, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  // Radial ribs.
  ctx.strokeStyle = 'rgba(150,205,225,0.32)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * halfW * 0.16, baseY + Math.sin(a) * (baseY - topY) * 0.16);
    ctx.lineTo(cx + Math.cos(a) * halfW, baseY + Math.sin(a) * (baseY - topY));
    ctx.stroke();
  }
  // A soft sheen sweeping the glass.
  const sheen = ctx.createLinearGradient(180, 0, 760, 520);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(200,235,255,0.07)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, halfW, baseY - topY, 0, Math.PI, Math.PI * 2);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawFloor(ctx, toneA = '#3d5a4c', toneB = '#22392f') {
  const g = ctx.createLinearGradient(0, 470, 0, INVENTORY_Y);
  g.addColorStop(0, toneA); g.addColorStop(1, toneB);
  ctx.fillStyle = g;
  ctx.fillRect(0, 470, W, INVENTORY_Y - 470);
  // Perspective stone tiles.
  ctx.strokeStyle = 'rgba(10,25,20,0.35)';
  ctx.lineWidth = 2;
  for (const y of [500, 540, 590, 652]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 92, 470);
    ctx.lineTo(640 + i * 190, INVENTORY_Y);
    ctx.stroke();
  }
  // Pools of lamplight on the stones.
  glow(ctx, 330, 600, 230, 'rgba(255,196,110,0.13)');
  glow(ctx, 950, 610, 250, 'rgba(255,196,110,0.11)');
  glow(ctx, 640, 560, 320, 'rgba(170,225,255,0.07)');
}

// ------------------------------------------------------------------- plants
function fern(ctx, x, y, scale, hue, sway = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  const rand = rng(Math.round(x * 7 + y));
  for (let i = 0; i < 11; i++) {
    const ang = -Math.PI / 2 + (i - 5) * 0.3 + sway;
    const len = 95 + rand() * 55;
    const ex = Math.cos(ang) * len, ey = Math.sin(ang) * len + 34;
    const cxp = Math.cos(ang) * len * 0.55, cyp = Math.sin(ang) * len * 0.75;
    ctx.strokeStyle = `hsl(${hue + rand() * 24}, 48%, ${22 + rand() * 16}%)`;
    ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(cxp, cyp, ex, ey); ctx.stroke();
    // Leaflets along the frond.
    ctx.lineWidth = 2.4;
    for (let k = 2; k < 9; k++) {
      const f = k / 9;
      const px = 2 * (1 - f) * f * cxp + f * f * ex;
      const py = 2 * (1 - f) * f * cyp + f * f * ey;
      const ll = 20 * (1 - f * 0.65);
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px - ll, py - ll * 0.45);
      ctx.moveTo(px, py); ctx.lineTo(px + ll, py - ll * 0.45);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function vine(ctx, x, topY, len, t, seed) {
  const rand = rng(seed);
  ctx.save();
  ctx.strokeStyle = 'rgba(46,110,72,0.9)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, topY);
  const sway = Math.sin(t * 0.7 + seed) * 7;
  ctx.bezierCurveTo(x + 26 + sway, topY + len * 0.35, x - 26 + sway, topY + len * 0.7, x + sway, topY + len);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const f = (i + 0.5) / 9;
    const px = x + Math.sin(f * 5.2 + seed) * 22 + sway * f;
    const py = topY + len * f;
    const side = i % 2 ? 1 : -1;
    ctx.fillStyle = `hsl(${128 + rand() * 30}, 52%, ${30 + rand() * 18}%)`;
    ctx.save(); ctx.translate(px, py); ctx.rotate(side * 0.8);
    ctx.beginPath(); ctx.ellipse(side * 11, 0, 12, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function glowFlower(ctx, x, y, r, color, t, seed) {
  const pulse = 0.8 + 0.2 * Math.sin(t * 2 + seed);
  glow(ctx, x, y, r * 3.4 * pulse, color.replace('A', '0.35'));
  ctx.fillStyle = color.replace('A', '0.95');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + seed;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.62, r * 0.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ellipse(ctx, x, y, r * 0.34, r * 0.34, '#fff6cf');
}

function planter(ctx, x, y, w) {
  const g = ctx.createLinearGradient(x, y, x, y + 58);
  g.addColorStop(0, '#7a4a30'); g.addColorStop(1, '#4c2c1c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 14, y + 56); ctx.lineTo(x + 14, y + 56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96603c';
  ctx.fillRect(x - 5, y - 9, w + 10, 13);
  ellipse(ctx, x + w / 2, y + 62, w * 0.55, 9, 'rgba(0,0,0,0.35)');
}

function lamp(ctx, x, y, t, seed = 0) {
  const flick = 0.92 + 0.08 * Math.sin(t * 9 + seed) * Math.sin(t * 3.7 + seed * 2);
  glow(ctx, x, y, 120 * flick, 'rgba(255,190,100,0.34)');
  // Hanging chain + brass cap.
  ctx.strokeStyle = 'rgba(30,30,34,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 150); ctx.lineTo(x, y - 26); ctx.stroke();
  ctx.fillStyle = '#8a6428';
  ctx.beginPath(); ctx.moveTo(x - 26, y - 16); ctx.lineTo(x + 26, y - 16); ctx.lineTo(x + 12, y - 34); ctx.lineTo(x - 12, y - 34); ctx.closePath(); ctx.fill();
  const g = ctx.createRadialGradient(x, y, 2, x, y, 24);
  g.addColorStop(0, '#fff3cf'); g.addColorStop(0.55, '#ffc46b'); g.addColorStop(1, 'rgba(255,150,50,0.25)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, 19, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6d4f1e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x, y, 19, 25, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 19, y); ctx.lineTo(x + 19, y); ctx.stroke();
  ellipse(ctx, x, y + 30, 6, 6, '#8a6428');
}

// ---------------------------------------------------------------- brassware
function pipe(ctx, x1, y1, x2, y2, wdt = 20) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5d451f'; ctx.lineWidth = wdt + 5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const g = ctx.createLinearGradient(x1, y1 - wdt / 2, x1, y1 + wdt / 2);
  g.addColorStop(0, '#d9ab55'); g.addColorStop(0.5, '#a87c33'); g.addColorStop(1, '#6d4f1e');
  ctx.strokeStyle = g; ctx.lineWidth = wdt;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,236,180,0.55)'; ctx.lineWidth = Math.max(2, wdt * 0.22);
  ctx.beginPath(); ctx.moveTo(x1, y1 - wdt * 0.24); ctx.lineTo(x2, y2 - wdt * 0.24); ctx.stroke();
}

function gauge(ctx, x, y, r, frac, label) {
  ellipse(ctx, x, y, r + 5, r + 5, '#6d4f1e');
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
  g.addColorStop(0, '#fdf6e0'); g.addColorStop(1, '#e3d3a8');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a6428'; ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = '#b23a2e'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * r * 0.8, y + Math.sin(na) * r * 0.8); ctx.stroke();
  ellipse(ctx, x, y, 4.5, 4.5, '#4c3a14');
  if (label) {
    ctx.fillStyle = '#6d5a28';
    ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y + r * 0.58);
  }
}

function gearShape(ctx, x, y, r, teeth, rot, fill, stroke) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const pts = [[a, r * 0.82], [a + step * 0.28, r * 0.82], [a + step * 0.4, r], [a + step * 0.68, r], [a + step * 0.8, r * 0.82]];
    for (const [ang, rad] of pts) {
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0 && ang === a) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(20,26,24,0.85)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- item icons
export function drawItemIcon(ctx, id, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (id === 'key') {
    ctx.strokeStyle = '#e8b94e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-16, -12, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#c9973a';
    ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(24, 24); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(24, 6); ctx.moveTo(21, 21); ctx.lineTo(32, 14); ctx.stroke();
    ellipse(ctx, -20, -17, 4, 4, 'rgba(255,244,200,0.9)');
  } else if (id === 'oil') {
    const g = ctx.createLinearGradient(-20, 0, 20, 0);
    g.addColorStop(0, '#7d8b96'); g.addColorStop(0.45, '#c3cfd6'); g.addColorStop(1, '#5f6d77');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-19, 26); ctx.lineTo(-15, -6); ctx.quadraticCurveTo(0, -16, 15, -6); ctx.lineTo(19, 26);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#43525c'; ctx.lineWidth = 2.5; ctx.stroke();
    // Long spout + handle + amber drop.
    ctx.strokeStyle = '#93a5b1'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(30, -32); ctx.stroke();
    ctx.strokeStyle = '#5f6d77'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-21, 6, 11, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
    ellipse(ctx, 33, -24, 4, 6, '#f2a83b');
    ctx.fillStyle = '#a8432f'; ctx.fillRect(-15, 6, 30, 11);
    ctx.fillStyle = '#ffe9c9'; ctx.font = '700 9px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('OIL', 0, 15);
  } else if (id === 'vial') {
    glow(ctx, 0, 2, 42, 'rgba(150,220,255,0.4)');
    const g = ctx.createLinearGradient(0, -30, 0, 28);
    g.addColorStop(0, 'rgba(190,235,255,0.55)'); g.addColorStop(1, 'rgba(90,170,230,0.75)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-6, -26); ctx.lineTo(6, -26); ctx.lineTo(8, -12);
    ctx.quadraticCurveTo(20, 2, 17, 18); ctx.quadraticCurveTo(14, 29, 0, 29);
    ctx.quadraticCurveTo(-14, 29, -17, 18); ctx.quadraticCurveTo(-20, 2, -8, -12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220,245,255,0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#8a6428'; ctx.fillRect(-7, -34, 14, 9);
    ellipse(ctx, -5, 8, 3.5, 9, 'rgba(255,255,255,0.75)');
    ellipse(ctx, 6, 16, 2.4, 2.4, '#eaf9ff');
    ellipse(ctx, -2, 21, 1.8, 1.8, '#eaf9ff');
  } else if (id === 'gear') {
    gearShape(ctx, 0, 0, 27, 12, 0.3, '#d9ab55', '#7a5a20');
    gearShape(ctx, 0, 0, 13, 8, 0.9, '#b98c3c', '#7a5a20');
  }
  ctx.restore();
}

// ------------------------------------------------------------------ the owl
function drawOwl(ctx, x, y, t) {
  // Perch: a brass branch with leaves.
  ctx.strokeStyle = '#4c3520'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 105, y + 96); ctx.quadraticCurveTo(x, y + 78, x + 112, y + 92); ctx.stroke();
  ctx.strokeStyle = '#6d4c2a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 105, y + 92); ctx.quadraticCurveTo(x, y + 75, x + 112, y + 88); ctx.stroke();
  for (const [lx, ly, r] of [[-88, 74, 0.6], [92, 72, -0.6], [-58, 82, 0.3], [64, 80, -0.3]]) {
    ctx.save(); ctx.translate(x + lx, y + ly); ctx.rotate(r);
    ctx.fillStyle = '#2e7d52';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const bob = Math.sin(t * 1.6) * 2.5;
  const oy = y + bob;
  ellipse(ctx, x, y + 92, 52, 8, 'rgba(0,0,0,0.3)');
  // Tail feathers.
  ctx.fillStyle = '#5d451f';
  for (let i = -1; i <= 1; i++) {
    ctx.save(); ctx.translate(x + i * 15, oy + 58); ctx.rotate(i * 0.22);
    rr(ctx, -8, 0, 16, 40, 7); ctx.fill(); ctx.restore();
  }
  // Body: riveted brass plates over a teal belly.
  const bg = ctx.createLinearGradient(x - 46, oy, x + 46, oy);
  bg.addColorStop(0, '#8a6428'); bg.addColorStop(0.5, '#d9ab55'); bg.addColorStop(1, '#7a5a20');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(x, oy + 22, 47, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d451f'; ctx.lineWidth = 3; ctx.stroke();
  const belly = ctx.createRadialGradient(x, oy + 34, 4, x, oy + 34, 42);
  belly.addColorStop(0, '#bfe3d8'); belly.addColorStop(1, '#5f9c8a');
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(x, oy + 36, 31, 40, 0, 0, Math.PI * 2); ctx.fill();
  // Chest gear window, turning slowly.
  gearShape(ctx, x, oy + 34, 17, 9, t * 0.7, '#e8c56e', '#7a5a20');
  // Wings, one raised as if mid-sentence.
  ctx.fillStyle = '#a87c33';
  ctx.save(); ctx.translate(x - 42, oy + 2); ctx.rotate(0.5 + Math.sin(t * 1.6) * 0.05);
  ctx.beginPath(); ctx.ellipse(-9, 30, 15, 40, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(x + 42, oy - 2); ctx.rotate(-0.95 + Math.sin(t * 2.2) * 0.09);
  ctx.beginPath(); ctx.ellipse(9, 30, 15, 40, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#6d4f1e'; ctx.lineWidth = 2;
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + sx * 47, oy + 22 + i * 15, 11, sx > 0 ? -0.6 : Math.PI - 1.1, sx > 0 ? 1.1 : Math.PI + 0.6);
      ctx.stroke();
    }
  }
  // Head with ear tufts, goggle eyes, beak.
  ctx.fillStyle = '#c9973a';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * 20, oy - 52); ctx.lineTo(x + sx * 42, oy - 82); ctx.lineTo(x + sx * 46, oy - 44);
    ctx.closePath(); ctx.fill();
  }
  const hg = ctx.createRadialGradient(x - 14, oy - 58, 6, x, oy - 38, 52);
  hg.addColorStop(0, '#ecca7e'); hg.addColorStop(1, '#a87c33');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(x, oy - 38, 45, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6d4f1e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f3e2b8';
  ctx.beginPath(); ctx.ellipse(x, oy - 34, 34, 29, 0, 0, Math.PI * 2); ctx.fill();
  const blink = (t % 3.7) > 3.55 ? 0.12 : 1;
  for (const sx of [-1, 1]) {
    ellipse(ctx, x + sx * 17, oy - 44, 14.5, 14.5, '#6d4f1e');
    ellipse(ctx, x + sx * 17, oy - 44, 11.5, 11.5 * blink, '#173a3a');
    if (blink > 0.5) {
      ellipse(ctx, x + sx * 17, oy - 44, 6, 6, '#7fe3d0');
      ellipse(ctx, x + sx * 17, oy - 44, 2.8, 2.8, '#0c2222');
      ellipse(ctx, x + sx * 13.5, oy - 48.5, 2, 2, '#ffffff');
    }
  }
  ctx.fillStyle = '#e07b2e';
  ctx.beginPath(); ctx.moveTo(x - 8, oy - 28); ctx.lineTo(x + 8, oy - 28); ctx.lineTo(x, oy - 13); ctx.closePath(); ctx.fill();
  // Little top hat with a fern sprig.
  ctx.save(); ctx.translate(x + 24, oy - 74); ctx.rotate(0.18);
  ctx.fillStyle = '#23403c'; rr(ctx, -17, -34, 34, 36, 4); ctx.fill();
  ctx.fillStyle = '#17302c'; ctx.fillRect(-25, -3, 50, 7);
  ctx.fillStyle = '#c9973a'; ctx.fillRect(-17, -12, 34, 8);
  ctx.restore();
  // Feet gripping the perch.
  ctx.strokeStyle = '#e07b2e'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + sx * 19, oy + 76);
      ctx.quadraticCurveTo(x + sx * 19 + i * 9, oy + 88, x + sx * 19 + i * 13, oy + 90);
      ctx.stroke();
    }
  }
}

// -------------------------------------------------------------------- Wren
function drawWren(ctx, wren, t) {
  const { x, y, dir, walking, phase } = wren;
  const s = 0.94 + (y - 500) / 90 * 0.22; // gentle depth scaling
  const bob = walking ? Math.abs(Math.sin(phase)) * 5 : Math.sin(t * 1.8) * 1.6;
  ellipse(ctx, x, y + 4, 42 * s, 9 * s, 'rgba(0,0,0,0.42)');
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(dir * s, s);
  const swing = walking ? Math.sin(phase) * 17 : 0;
  // Legs + boots.
  for (const [off, dark] of [[swing, false], [-swing, true]]) {
    ctx.strokeStyle = dark ? '#2c3a44' : '#3d4f5c';
    ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(off * 0.7, -26); ctx.lineTo(off, -4); ctx.stroke();
    ctx.fillStyle = dark ? '#3a2618' : '#54371f';
    rr(ctx, off - 4, -11, 21, 10, 4); ctx.fill();
  }
  // Coat: deep teal with brass buttons and a flared hem that sways.
  const sway = walking ? Math.sin(phase) * 4 : Math.sin(t * 1.8) * 1.5;
  const cg = ctx.createLinearGradient(-26, -128, 30, -40);
  cg.addColorStop(0, '#2b7a72'); cg.addColorStop(0.55, '#1d5a56'); cg.addColorStop(1, '#123f42');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-17, -126);
  ctx.quadraticCurveTo(-30, -84, -27 + sway, -40);
  ctx.quadraticCurveTo(0, -30, 29 + sway, -42);
  ctx.quadraticCurveTo(28, -86, 16, -126);
  ctx.quadraticCurveTo(0, -134, -17, -126);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(8,30,32,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(240,205,130,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(2, -124); ctx.lineTo(4, -44); ctx.stroke();
  for (let i = 0; i < 4; i++) ellipse(ctx, 9, -112 + i * 17, 3.2, 3.2, '#e8b94e');
  // Satchel on the back hip, tools poking out.
  ctx.fillStyle = '#7a4a30'; rr(ctx, -34, -84, 26, 30, 6); ctx.fill();
  ctx.fillStyle = '#96603c'; rr(ctx, -34, -84, 26, 12, 6); ctx.fill();
  ctx.strokeStyle = '#c3cfd6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-27, -84); ctx.lineTo(-33, -102); ctx.stroke();
  ellipse(ctx, -34, -105, 5, 5, '#93a5b1');
  ctx.strokeStyle = '#5d451f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(14, -124); ctx.lineTo(-24, -82); ctx.stroke();
  // Arms: near arm swings opposite the legs; hand holds a tiny lantern glow.
  const armSwing = walking ? Math.sin(phase) * 13 : Math.sin(t * 1.8) * 2;
  ctx.strokeStyle = '#1d5a56'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -118); ctx.quadraticCurveTo(24, -92, 20 + armSwing, -66); ctx.stroke();
  ellipse(ctx, 20 + armSwing, -62, 6.5, 6.5, '#f2c49b');
  ctx.strokeStyle = '#16464a'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-13, -118); ctx.quadraticCurveTo(-24, -94, -18 - armSwing, -70); ctx.stroke();
  ellipse(ctx, -18 - armSwing, -66, 6, 6, '#e8b58c');
  // Scarf, amber, tail fluttering behind.
  ctx.fillStyle = '#e8a13b';
  ctx.beginPath();
  ctx.moveTo(-14, -130); ctx.quadraticCurveTo(-32 - (walking ? 10 : 3), -120 + Math.sin(t * 3) * 3, -36 - (walking ? 12 : 4), -100);
  ctx.quadraticCurveTo(-24, -104, -15, -114); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,20,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-34 - (walking ? 12 : 4), -100); ctx.lineTo(-30 - (walking ? 12 : 4), -92);
  ctx.moveTo(-28 - (walking ? 10 : 3), -102); ctx.lineTo(-24 - (walking ? 10 : 3), -94); ctx.stroke();
  ctx.fillStyle = '#f2b04e'; rr(ctx, -16, -138, 34, 15, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,20,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -137); ctx.lineTo(-8, -124); ctx.moveTo(4, -137); ctx.lineTo(4, -124); ctx.stroke();
  // Head, hair bun + fringe, face in three-quarter view.
  // Back hair first, falling behind the shoulders on the far side.
  ctx.fillStyle = '#4a2c1c';
  ctx.beginPath();
  ctx.ellipse(-8, -152, 20, 30, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); ctx.arc(-15, -178, 11, 0, Math.PI * 2); ctx.fill(); // bun
  ellipse(ctx, 3, -156, 20, 22, '#f2c49b'); // face
  // Fringe: a swoop across the forehead only, leaving the face clear.
  ctx.fillStyle = '#5a3620';
  ctx.beginPath();
  ctx.moveTo(-18, -164);
  ctx.quadraticCurveTo(-16, -184, 4, -184);
  ctx.quadraticCurveTo(24, -184, 23, -166);
  ctx.quadraticCurveTo(14, -174, 2, -171);
  ctx.quadraticCurveTo(-10, -168, -18, -164);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,90,50,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-12, -176); ctx.quadraticCurveTo(2, -182, 16, -176); ctx.stroke();
  // Leaf hairpin.
  ctx.save(); ctx.translate(-15, -182); ctx.rotate(-0.7);
  ctx.fillStyle = '#3fae6a';
  ctx.beginPath(); ctx.ellipse(7, 0, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ellipse(ctx, 11, -154, 3.4, 4.4, '#26303a');       // eye
  ellipse(ctx, 12.2, -155.6, 1.2, 1.2, '#ffffff');
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(13, -144, 5.5, 0.25, Math.PI * 0.75); ctx.stroke(); // smile
  ellipse(ctx, 17, -147, 4.6, 3, 'rgba(240,140,110,0.55)'); // cheek
  ctx.strokeStyle = '#4a2c1c'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(5, -162); ctx.quadraticCurveTo(11, -165, 16, -162); ctx.stroke(); // brow
  ctx.restore();
  // Warm lantern-light aura around her.
  glow(ctx, x, y - 95 * s, 120 * s, 'rgba(255,205,130,0.13)');
}

// -------------------------------------------------------------------- scenes
function archway(ctx, x, y, w, h, glowColor, sign) {
  // Stone arch with a warmly lit passage beyond.
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#2a1c12'); g.addColorStop(0.6, glowColor); g.addColorStop(1, '#17100a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  glow(ctx, x + w / 2, y + h * 0.62, w * 0.85, 'rgba(255,180,90,0.22)');
  ctx.strokeStyle = '#5d6b60'; ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + h); ctx.lineTo(x - 4, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2 + 4, Math.PI, 0);
  ctx.lineTo(x + w + 4, y + h); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,32,26,0.55)'; ctx.lineWidth = 2.5;
  for (let i = 1; i < 6; i++) {
    const yy = y + w / 2 + (h - w / 2) * (i / 6);
    ctx.beginPath(); ctx.moveTo(x - 11, yy); ctx.lineTo(x + 3, yy); ctx.moveTo(x + w - 3, yy); ctx.lineTo(x + w + 11, yy); ctx.stroke();
  }
  if (sign) {
    ctx.fillStyle = '#3a2a16'; rr(ctx, x + w / 2 - 62, y - 34, 124, 30, 8); ctx.fill();
    ctx.strokeStyle = '#c9973a'; ctx.lineWidth = 2; rr(ctx, x + w / 2 - 62, y - 34, 124, 30, 8); ctx.stroke();
    ctx.fillStyle = '#f3d894'; ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(sign, x + w / 2, y - 13);
  }
}

function backPlants(ctx, t, seedBase) {
  // Silhouetted plant rows against the glass, for depth.
  const rand = rng(seedBase);
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 140 + rand() * 50;
    fern(ctx, x, 492, 0.85 + rand() * 0.5, 140, Math.sin(t * 0.6 + i) * 0.02);
  }
  vine(ctx, 150, 60, 210, t, seedBase + 1);
  vine(ctx, 430, 40, 260, t, seedBase + 2);
  vine(ctx, 880, 46, 230, t, seedBase + 3);
  vine(ctx, 1170, 70, 200, t, seedBase + 4);
}

function foreground(ctx, t, seedBase) {
  planter(ctx, 26, 618, 190);
  fern(ctx, 120, 622, 1.25, 132, Math.sin(t * 0.8) * 0.025);
  planter(ctx, 1064, 622, 190);
  fern(ctx, 1158, 626, 1.3, 145, Math.sin(t * 0.8 + 2) * 0.025);
  glowFlower(ctx, 84, 566, 9, 'rgba(255,150,200,A)', t, 1.3);
  glowFlower(ctx, 168, 590, 7, 'rgba(150,220,255,A)', t, 2.6);
  glowFlower(ctx, 1196, 572, 9, 'rgba(255,205,120,A)', t, 4.1);
  glowFlower(ctx, 1108, 598, 7, 'rgba(190,160,255,A)', t, 5.4);
  void seedBase;
}

function fireflies(ctx, t, seed) {
  const rand = rng(seed);
  for (let i = 0; i < 26; i++) {
    const bx = rand() * W, by = 180 + rand() * 400;
    const x = bx + Math.sin(t * 0.5 + i * 2.1) * 26;
    const y = by + Math.cos(t * 0.4 + i * 1.3) * 16;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 2.7));
    glow(ctx, x, y, 13, `rgba(255,230,150,${a * 0.5})`);
    ellipse(ctx, x, y, 2.1, 2.1, `rgba(255,244,190,${a})`);
  }
}

function drawHall(ctx, st, t) {
  drawSky(ctx, t);
  drawGlassDome(ctx);
  backPlants(ctx, t, 41);
  drawFloor(ctx);

  archway(ctx, 46, 262, 128, 326, '#6b4420', st.shotMode ? null : 'BOILER');
  archway(ctx, 1022, 240, 164, 348, st.flags.domeUnlocked ? '#2c5a50' : '#274b4a', st.shotMode ? null : 'ORCHID DOME');

  // The great Orchid Engine behind the central arch: gears, pipes, gauges.
  ctx.save();
  ctx.beginPath(); rr(ctx, 706, 216, 228, 330, 26); ctx.clip();
  const eg = ctx.createLinearGradient(0, 216, 0, 546);
  eg.addColorStop(0, '#17363c'); eg.addColorStop(1, '#0e2429');
  ctx.fillStyle = eg; ctx.fillRect(706, 216, 228, 330);
  const spin = st.flags.steam ? t * 0.9 : 0.4;
  gearShape(ctx, 782, 330, 62, 12, spin, '#8a6428', '#4c3a14');
  gearShape(ctx, 872, 404, 46, 10, -spin * 1.35 + 0.4, '#a87c33', '#4c3a14');
  gearShape(ctx, 770, 452, 34, 9, -spin * 1.8, '#6d5a28', '#3d2f0e');
  pipe(ctx, 720, 262, 920, 262, 16);
  pipe(ctx, 920, 262, 920, 520, 16);
  gauge(ctx, 872, 300, 27, st.flags.steam ? 0.78 + Math.sin(t * 3) * 0.03 : 0.08, 'STEAM');
  gauge(ctx, 762, 252, 0.1, 0, ''); // (kept tiny; real gauge below)
  gauge(ctx, 752, 300, 20, st.flags.orchidWatered ? 0.65 : 0.3, '');
  if (st.flags.steam) glow(ctx, 820, 380, 150, 'rgba(255,200,120,0.16)');
  ctx.restore();
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 6; rr(ctx, 706, 216, 228, 330, 26); ctx.stroke();
  if (!st.shotMode) {
    ctx.fillStyle = '#3a2a16'; rr(ctx, 742, 182, 156, 30, 8); ctx.fill();
    ctx.strokeStyle = '#c9973a'; ctx.lineWidth = 2; rr(ctx, 742, 182, 156, 30, 8); ctx.stroke();
    ctx.fillStyle = '#f3d894'; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('ORCHID ENGINE', 820, 202);
  }

  // Dome door: glass panes, brass frame, big lock if still locked.
  ctx.save();
  ctx.strokeStyle = 'rgba(190,230,240,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(1104, 252); ctx.lineTo(1104, 588); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1030, 400); ctx.lineTo(1178, 400); ctx.stroke();
  // A hint of the orchid glowing beyond the glass.
  glow(ctx, 1104, 360, 90, 'rgba(255,170,220,0.30)');
  glowFlower(ctx, 1104, 356, 15, 'rgba(255,170,220,A)', t, 0.7);
  if (!st.flags.domeUnlocked) {
    ellipse(ctx, 1104, 452, 21, 21, '#8a6428');
    ellipse(ctx, 1104, 452, 15, 15, '#d9ab55');
    ellipse(ctx, 1104, 447, 4.5, 4.5, '#3d2f0e');
    ctx.fillStyle = '#3d2f0e'; ctx.fillRect(1101.5, 447, 5, 12);
  } else {
    ellipse(ctx, 1082, 452, 7, 7, '#e8b94e');
    ellipse(ctx, 1126, 452, 7, 7, '#e8b94e');
  }
  ctx.restore();

  // Key pedestal: carved stone, velvet cushion, the key (until taken).
  ellipse(ctx, 593, 590, 74, 12, 'rgba(0,0,0,0.4)');
  const pg = ctx.createLinearGradient(548, 0, 638, 0);
  pg.addColorStop(0, '#5d6b60'); pg.addColorStop(0.5, '#8b9a8c'); pg.addColorStop(1, '#4c5a4e');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.moveTo(556, 588); ctx.lineTo(566, 478); ctx.lineTo(620, 478); ctx.lineTo(630, 588);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#74846f'; ctx.fillRect(546, 462, 94, 18);
  ctx.fillStyle = '#43523f'; ctx.fillRect(540, 584, 106, 12);
  ctx.strokeStyle = 'rgba(30,44,34,0.6)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(578, 500); ctx.lineTo(574, 570); ctx.moveTo(608, 500); ctx.lineTo(612, 570); ctx.stroke();
  // Cushion.
  ctx.fillStyle = '#7d2e3e'; rr(ctx, 552, 438, 82, 27, 11); ctx.fill();
  ctx.fillStyle = '#9c3d4f'; rr(ctx, 552, 438, 82, 12, 6); ctx.fill();
  if (!st.flags.hasKey) {
    glow(ctx, 593, 430, 62, `rgba(255,215,130,${0.3 + 0.12 * Math.sin(t * 2.4)})`);
    drawItemIcon(ctx, 'key', 593, 428, 1.15);
  }
  // Potted ferns flanking the pedestal + a watering bench with books.
  planter(ctx, 440, 556, 120); fern(ctx, 500, 560, 0.95, 136, Math.sin(t * 0.7) * 0.02);
  ctx.fillStyle = '#5d3d22'; ctx.fillRect(228, 540, 150, 12);
  ctx.fillRect(240, 552, 12, 42); ctx.fillRect(354, 552, 12, 42);
  const bookCols = ['#7d2e3e', '#2b5a72', '#2e7d52', '#8a6428'];
  bookCols.forEach((c, i) => {
    ctx.fillStyle = c; ctx.fillRect(252 + i * 17, 506 - (i % 2) * 5, 14, 34 + (i % 2) * 5);
    ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.fillRect(252 + i * 17, 512 - (i % 2) * 5, 14, 3);
  });
  glowFlower(ctx, 348, 522, 8, 'rgba(255,150,200,A)', t, 3.3);
  fern(ctx, 348, 542, 0.5, 150);

  drawOwl(ctx, 337, 330, t);
  lamp(ctx, 520, 210, t, 1);
  lamp(ctx, 962, 196, t, 4);
  fireflies(ctx, t, 77);
}

function steamPuffs(ctx, x, y, t, big = 1) {
  for (let i = 0; i < 14; i++) {
    const f = ((t * 0.55 + i / 14) % 1);
    const px = x + Math.sin(i * 2.4 + t) * 14 * f + f * 46;
    const py = y - f * 190 * big;
    const r = (13 + f * 44) * big;
    const a = 0.52 * (1 - f);
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(240,248,252,${a})`);
    g.addColorStop(1, 'rgba(240,248,252,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBoiler(ctx, st, t) {
  drawSky(ctx, t, 1);
  drawGlassDome(ctx, 640, 40, 500, 640);
  // Brick back wall.
  ctx.fillStyle = 'rgba(74,44,36,0.55)';
  ctx.fillRect(0, 300, W, 190);
  ctx.strokeStyle = 'rgba(30,18,14,0.4)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = 312 + row * 26;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const x = i * 96 + (row % 2) * 48;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
    }
  }
  backPlants(ctx, t, 97);
  drawFloor(ctx, '#4a4a3c', '#2a2c22');
  archway(ctx, 1122, 262, 124, 326, '#2c5a50', st.shotMode ? null : 'HALL');

  // The boiler: riveted iron belly, firebox glow, chimney pipe.
  ellipse(ctx, 335, 596, 215, 16, 'rgba(0,0,0,0.45)');
  const bg = ctx.createLinearGradient(160, 0, 510, 0);
  bg.addColorStop(0, '#2e3a40'); bg.addColorStop(0.35, '#5a6d75'); bg.addColorStop(0.62, '#43545c'); bg.addColorStop(1, '#222c31');
  ctx.fillStyle = bg;
  rr(ctx, 165, 252, 345, 338, 60); ctx.fill();
  ctx.strokeStyle = '#161e22'; ctx.lineWidth = 4; rr(ctx, 165, 252, 345, 338, 60); ctx.stroke();
  // Rivet bands.
  for (const y of [322, 442, 540]) {
    ctx.fillStyle = 'rgba(20,28,32,0.55)'; ctx.fillRect(168, y, 339, 13);
    ctx.fillStyle = '#93a5b1';
    for (let i = 0; i < 11; i++) ellipse(ctx, 196 + i * 29, y + 6.5, 3.4, 3.4, '#93a5b1');
  }
  // Firebox door with living coals.
  const fire = st.flags.steam ? 1 : 0.45;
  glow(ctx, 300, 502, 95 * fire, `rgba(255,140,50,${0.3 * fire + 0.05 * Math.sin(t * 7)})`);
  ctx.fillStyle = '#1c2226'; rr(ctx, 238, 452, 128, 104, 18); ctx.fill();
  ctx.strokeStyle = '#0f1417'; ctx.lineWidth = 4; rr(ctx, 238, 452, 128, 104, 18); ctx.stroke();
  const rand = rng(9);
  for (let i = 0; i < 16; i++) {
    const cxp = 256 + rand() * 92, cyp = 512 + rand() * 32;
    const fl = 0.6 + 0.4 * Math.sin(t * 6 + i * 1.9);
    ellipse(ctx, cxp, cyp, 9 + rand() * 7, 6 + rand() * 4,
      `rgba(${230 + Math.round(25 * fl)},${90 + Math.round(70 * fl * fire)},30,${0.55 + 0.4 * fire})`);
  }
  ctx.fillStyle = '#0f1417';
  for (let i = 0; i < 4; i++) ctx.fillRect(250, 466 + i * 15, 104, 6);
  // Gauges + nameplate.
  gauge(ctx, 268, 382, 34, st.flags.steam ? 0.8 + Math.sin(t * 3.2) * 0.03 : 0.1, 'PRESSURE');
  gauge(ctx, 404, 382, 27, st.flags.steam ? 0.68 : 0.22, 'TEMP');
  ctx.fillStyle = '#8a6428'; rr(ctx, 262, 272, 150, 30, 7); ctx.fill();
  ctx.fillStyle = '#2c1f08'; ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('No. 3 · “BESSIE”', 337, 293);
  // Chimney + pipes to the valve and beyond.
  pipe(ctx, 337, 252, 337, 128, 34);
  pipe(ctx, 337, 128, 646, 128, 24);
  pipe(ctx, 646, 128, 646, 392, 24);
  pipe(ctx, 646, 478, 646, 590, 22);
  pipe(ctx, 510, 330, 646, 330, 18);
  if (st.flags.steam) {
    steamPuffs(ctx, 337, 112, t, 0.9);
    steamPuffs(ctx, 706, 452, t + 0.4, 0.85);
    steamPuffs(ctx, 520, 322, t + 0.9, 0.55);
  }

  // The valve wheel on its stand.
  ellipse(ctx, 646, 594, 62, 10, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = '#43545c'; ctx.fillRect(630, 478, 32, 112);
  ctx.fillStyle = '#2e3a40'; ctx.fillRect(604, 584, 84, 12);
  const wheelRot = st.flags.steam ? 1.9 : (st.flags.valveOiled ? 0.35 : 0);
  ctx.save(); ctx.translate(646, 432); ctx.rotate(wheelRot);
  const rust = st.flags.valveOiled || st.flags.steam;
  ctx.strokeStyle = rust ? '#b23a2e' : '#8a4a30';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = rust ? '#d65444' : '#a85f3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 52, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  ctx.strokeStyle = rust ? '#b23a2e' : '#8a4a30'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 50, Math.sin(a) * 50); ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, 646, 432, 15, 15, '#d9ab55');
  ellipse(ctx, 646, 432, 7, 7, '#7a5a20');
  if (!rust) { // rust drips
    ctx.fillStyle = 'rgba(150,80,40,0.8)';
    for (const [dx, len] of [[-38, 34], [30, 26], [4, 44]]) ctx.fillRect(646 + dx, 470, 6, len);
  }

  // Supply shelf with the oil can, jars and a coiled hose.
  ctx.fillStyle = '#5d3d22'; ctx.fillRect(748, 402, 176, 13);
  ctx.fillRect(762, 415, 10, 34); ctx.fillRect(898, 415, 10, 34);
  ctx.fillStyle = '#4c3018'; ctx.fillRect(748, 322, 176, 11);
  for (const [jx, jc] of [[786, '#7fb3a8'], [824, '#c9a86a'], [862, '#9c7fb3']]) {
    ctx.fillStyle = jc; rr(ctx, jx - 13, 282, 26, 40, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(jx - 9, 288, 5, 26);
    ctx.fillStyle = '#3a2a16'; ctx.fillRect(jx - 10, 274, 20, 9);
  }
  if (!st.flags.hasOil) {
    glow(ctx, 832, 368, 56, `rgba(255,215,130,${0.26 + 0.1 * Math.sin(t * 2.4)})`);
    drawItemIcon(ctx, 'oil', 832, 366, 1.1);
  } else {
    ctx.strokeStyle = '#3f6d5a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(832, 374, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(832, 374, 14, 0, Math.PI * 2); ctx.stroke();
  }

  // Gear crate: the gear pops into view once steam shakes it loose.
  ellipse(ctx, 983, 596, 92, 11, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = '#6d4c2a'; rr(ctx, 906, 492, 154, 100, 6); ctx.fill();
  ctx.strokeStyle = '#4c3018'; ctx.lineWidth = 4; rr(ctx, 906, 492, 154, 100, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,38,18,0.8)'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(906, 525); ctx.lineTo(1060, 525); ctx.moveTo(906, 558); ctx.lineTo(1060, 558);
  ctx.moveTo(914, 500); ctx.lineTo(1052, 584); ctx.moveTo(1052, 500); ctx.lineTo(914, 584);
  ctx.stroke();
  if (st.flags.steam && !st.flags.hasGear) {
    glow(ctx, 983, 478, 66, `rgba(255,215,130,${0.3 + 0.12 * Math.sin(t * 2.6)})`);
    drawItemIcon(ctx, 'gear', 983, 474, 1.25);
  } else if (!st.flags.hasGear) {
    gearShape(ctx, 950, 492, 24, 10, 0.5, '#6d5a28', '#3d2f0e');
    gearShape(ctx, 1014, 496, 18, 9, 1.1, '#5d4c22', '#3d2f0e');
  }
  planter(ctx, 724, 586, 120); fern(ctx, 784, 590, 0.8, 128, Math.sin(t * 0.7 + 1) * 0.02);
  lamp(ctx, 560, 196, t, 7);
  lamp(ctx, 990, 182, t, 11);
  fireflies(ctx, t, 123);
}

function drawOrchid(ctx, st, t) {
  const cx = 750, baseY = 592;
  const blooming = st.flags.orchidWatered;
  const open = blooming ? 1 : 0.45;
  // Roots + great leaves.
  ctx.strokeStyle = '#2e6d4a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 8);
    ctx.quadraticCurveTo(cx + i * 66, baseY - 4, cx + i * 104, baseY + 8);
    ctx.stroke();
  }
  for (const [dx, rot, len] of [[-150, -0.5, 190], [150, 0.5, 190], [-105, -0.25, 150], [105, 0.25, 150], [0, 0, 120]]) {
    ctx.save(); ctx.translate(cx + dx * 0.55, baseY - 16); ctx.rotate(rot);
    const lg = ctx.createLinearGradient(0, 0, 0, -len);
    lg.addColorStop(0, '#1d5a3a'); lg.addColorStop(1, '#3fae6a');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(34, -len * 0.55, 6, -len);
    ctx.quadraticCurveTo(-30, -len * 0.5, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,255,210,0.35)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(4, -len * 0.5, 5, -len + 8); ctx.stroke();
    ctx.restore();
  }
  // Curving stem with buds.
  ctx.strokeStyle = '#2e7d52'; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 10);
  ctx.bezierCurveTo(cx - 26, 430, cx + 44, 360, cx + 6, 268);
  ctx.stroke();
  for (const [bx, by, br, sx, sy] of [[cx - 52, 392, 16, cx - 14, 408], [cx + 58, 336, 13, cx + 26, 352], [cx - 38, 300, 11, cx + 2, 312]]) {
    ctx.strokeStyle = '#2e7d52'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + bx) / 2, by + 16, bx, by + br * 0.7); ctx.stroke();
    const bg2 = ctx.createRadialGradient(bx - 4, by - 5, 2, bx, by, br);
    bg2.addColorStop(0, blooming ? '#ffd7ef' : '#c9a8c4');
    bg2.addColorStop(1, blooming ? '#e87fc0' : '#7d6480');
    ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.ellipse(bx, by, br * 0.72, br, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d52';
    ctx.beginPath(); ctx.ellipse(bx, by + br * 0.82, br * 0.5, br * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The great bloom.
  const fx = cx + 6, fy = 216;
  const glowA = blooming ? 0.5 + 0.1 * Math.sin(t * 2) : 0.18;
  glow(ctx, fx, fy, blooming ? 270 : 170, `rgba(255,160,220,${glowA})`);
  glow(ctx, fx, fy, 120, `rgba(255,230,250,${glowA * 0.8})`);
  // Two layers of broad, rounded petals.
  for (const layer of [0, 1]) {
    const count = layer === 0 ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2 + layer * 0.42 + Math.sin(t * 0.8) * 0.02;
      const len = (layer === 0 ? 104 : 78) * (0.72 + open * 0.36);
      const wid = len * 0.46;
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(a);
      const pg = ctx.createLinearGradient(0, 0, len, 0);
      if (layer === 0) {
        pg.addColorStop(0, blooming ? '#ffc4e6' : '#b394bc');
        pg.addColorStop(1, blooming ? '#dd6cb2' : '#6d5474');
      } else {
        pg.addColorStop(0, blooming ? '#fff0fa' : '#d8c4dc');
        pg.addColorStop(0.55, blooming ? '#ffb9e2' : '#a98bb4');
        pg.addColorStop(1, blooming ? '#e87fc0' : '#7d6480');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.3, -wid, len * 0.85, -wid * 0.72, len, 0);
      ctx.bezierCurveTo(len * 0.85, wid * 0.72, len * 0.3, wid, 0, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,70,130,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(len * 0.55, -len * 0.05, len - 12, 0); ctx.stroke();
      ctx.restore();
    }
  }
  const cg = ctx.createRadialGradient(fx - 8, fy - 8, 3, fx, fy, 34);
  cg.addColorStop(0, '#fff6cf'); cg.addColorStop(1, blooming ? '#f2a83b' : '#b98c5a');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(fx, fy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8432f';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ellipse(ctx, fx + Math.cos(a) * 16, fy + Math.sin(a) * 16, 3.4, 3.4, '#a8432f');
  }
  if (blooming) { // drifting pollen sparkles
    const rand = rng(31);
    for (let i = 0; i < 30; i++) {
      const bx = fx + (rand() - 0.5) * 420, by = fy + (rand() - 0.5) * 330;
      const yy = by + Math.sin(t * 0.9 + i * 1.7) * 14;
      const a = 0.3 + 0.6 * Math.abs(Math.sin(t * 1.6 + i * 2.3));
      ellipse(ctx, bx, yy, 2.6, 2.6, `rgba(255,240,190,${a})`);
    }
  }
  // Stone basin the orchid grows from.
  ellipse(ctx, cx, baseY + 6, 150, 15, 'rgba(0,0,0,0.42)');
  const bg3 = ctx.createLinearGradient(cx - 130, 0, cx + 130, 0);
  bg3.addColorStop(0, '#4c5a4e'); bg3.addColorStop(0.5, '#7d8f7a'); bg3.addColorStop(1, '#3d4a3e');
  ctx.fillStyle = bg3;
  ctx.beginPath();
  ctx.moveTo(cx - 128, baseY - 34); ctx.lineTo(cx + 128, baseY - 34);
  ctx.lineTo(cx + 96, baseY + 10); ctx.lineTo(cx - 96, baseY + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93a58c'; ctx.fillRect(cx - 138, baseY - 46, 276, 15);
  ellipse(ctx, cx, baseY - 38, 118, 9, '#2c4426');
}

function drawDome(ctx, st, t) {
  drawSky(ctx, t);
  drawGlassDome(ctx, 640, 14, 520, 680);
  backPlants(ctx, t, 61);
  drawFloor(ctx, '#3d5f52', '#213d33');
  archway(ctx, 46, 262, 124, 326, '#6b4420', st.shotMode ? null : 'HALL');

  // Moonwater vial on its stand.
  ellipse(ctx, 362, 592, 58, 10, 'rgba(0,0,0,0.4)');
  const sg = ctx.createLinearGradient(330, 0, 394, 0);
  sg.addColorStop(0, '#5d6b60'); sg.addColorStop(0.5, '#8b9a8c'); sg.addColorStop(1, '#4c5a4e');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(334, 588); ctx.lineTo(344, 486); ctx.lineTo(380, 486); ctx.lineTo(390, 588);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#74846f'; ctx.fillRect(326, 470, 72, 17);
  ctx.fillStyle = '#23403c'; rr(ctx, 330, 446, 64, 26, 9); ctx.fill();
  if (!st.flags.hasVial && !st.flags.orchidWatered) {
    drawItemIcon(ctx, 'vial', 362, 414, 1.2);
  }
  planter(ctx, 436, 566, 110); fern(ctx, 491, 570, 0.85, 142, Math.sin(t * 0.7 + 3) * 0.02);
  glowFlower(ctx, 452, 528, 8, 'rgba(150,220,255,A)', t, 2.2);

  drawOrchid(ctx, st, t);

  // Engine crank housing with flywheel; gear slot empty until fitted.
  ellipse(ctx, 1102, 596, 96, 12, 'rgba(0,0,0,0.42)');
  const hg = ctx.createLinearGradient(1020, 0, 1184, 0);
  hg.addColorStop(0, '#43545c'); hg.addColorStop(0.5, '#6d828c'); hg.addColorStop(1, '#2e3a40');
  ctx.fillStyle = hg; rr(ctx, 1024, 400, 156, 168, 20); ctx.fill();
  ctx.strokeStyle = '#1c262b'; ctx.lineWidth = 4; rr(ctx, 1024, 400, 156, 168, 20); ctx.stroke();
  ctx.fillStyle = '#2e3a40'; ctx.fillRect(1044, 568, 116, 26);
  pipe(ctx, 1102, 400, 1102, 300, 20);
  pipe(ctx, 1102, 300, 862, 300, 16);
  ellipse(ctx, 1102, 300, 15, 15, '#8a6428');
  ellipse(ctx, 862, 300, 13, 13, '#8a6428');
  gauge(ctx, 1102, 450, 30, st.flags.steam ? 0.75 : 0.1, 'ENGINE');
  if (st.flags.gearInstalled) {
    gearShape(ctx, 1062, 522, 27, 12, st.flags.won ? t * 1.6 : 0.4, '#d9ab55', '#7a5a20');
  } else {
    ctx.strokeStyle = 'rgba(20,28,32,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(1062, 522, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(230,240,235,0.75)'; ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('gear?', 1062, 526);
  }
  // Crank handle.
  const crankA = st.flags.won ? t * 2.2 : -0.6;
  ctx.save(); ctx.translate(1148, 522); ctx.rotate(crankA);
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(38, 0); ctx.stroke();
  ctx.fillStyle = '#7a4a30'; rr(ctx, 32, -9, 30, 18, 8); ctx.fill();
  ctx.restore();
  ellipse(ctx, 1148, 522, 11, 11, '#d9ab55');
  if (st.flags.steam) steamPuffs(ctx, 1102, 292, t + 0.8, 0.55);

  lamp(ctx, 300, 200, t, 5);
  lamp(ctx, 1010, 176, t, 9);
  fireflies(ctx, t, 55);
}

// ------------------------------------------------------------------------ UI
function labelPill(ctx, x, y, text, active) {
  ctx.font = '700 19px Georgia, serif';
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = active ? 'rgba(58,42,16,0.94)' : 'rgba(10,32,38,0.88)';
  rr(ctx, x - w / 2, y - 17, w, 34, 17); ctx.fill();
  ctx.strokeStyle = active ? '#ffd98a' : 'rgba(201,151,58,0.85)';
  ctx.lineWidth = active ? 2.6 : 1.8;
  rr(ctx, x - w / 2, y - 17, w, 34, 17); ctx.stroke();
  ctx.fillStyle = active ? '#ffeec2' : '#f3e6c4';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.textBaseline = 'alphabetic';
  // Little pointer diamond under the pill.
  ctx.fillStyle = active ? '#ffd98a' : 'rgba(201,151,58,0.9)';
  ctx.save(); ctx.translate(x, y + 23); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore();
}

function drawHotspotHints(ctx, st, t) {
  const scene = SCENES[st.scene];
  for (const hs of scene.hotspots) {
    const label = hotspotLabel(hs.id, st.flags) || hs.label;
    const active = st.hoverId === hs.id;
    if (st.shotMode || active) {
      labelPill(ctx, hs.labelX, hs.labelY, label, active || st.shotMode);
    }
    // Sparkle motes drifting over usable things.
    const cx = hs.x + hs.w / 2, cy = hs.y + hs.h * 0.42;
    for (let i = 0; i < 3; i++) {
      const a = t * 1.7 + i * 2.1 + hs.x * 0.01;
      const sx = cx + Math.cos(a) * hs.w * 0.3;
      const sy = cy + Math.sin(a * 1.3) * 22;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.6 + i * 1.8 + hs.y));
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
      ctx.fillStyle = `rgba(255,236,170,${0.75 * tw})`;
      const r = 6.5 * tw + 2;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r); ctx.fill();
      ctx.restore();
    }
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export const DIALOGUE_RECT = { x: 86, y: 566, w: 1108, h: 130 };
export const CHOICE_Y = 644;

function drawDialogue(ctx, st, t) {
  const d = st.dialogue;
  if (!d) return;
  const { x, w } = DIALOGUE_RECT;
  // Choice dialogues get a taller box so text and buttons never collide.
  const y = d.choices ? DIALOGUE_RECT.y - 30 : DIALOGUE_RECT.y;
  const h = d.choices ? DIALOGUE_RECT.h + 30 : DIALOGUE_RECT.h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(16,44,50,0.96)'); g.addColorStop(1, 'rgba(9,30,38,0.97)');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9973a'; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,190,0.35)'; ctx.lineWidth = 1.2; rr(ctx, x + 6, y + 6, w - 12, h - 12, 15); ctx.stroke();
  // Speaker pill.
  ctx.font = '700 20px Georgia, serif';
  const sw = ctx.measureText(d.who).width + 34;
  const whoColor = d.who === 'Wren' ? '#2b7a72' : (d.who.includes('Owl') ? '#8a6428' : '#4c5a72');
  ctx.fillStyle = whoColor; rr(ctx, x + 26, y - 19, sw, 38, 19); ctx.fill();
  ctx.strokeStyle = '#e8c56e'; ctx.lineWidth = 2; rr(ctx, x + 26, y - 19, sw, 38, 19); ctx.stroke();
  ctx.fillStyle = '#fff6dd'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(d.who, x + 26 + sw / 2, y + 1);
  ctx.textBaseline = 'alphabetic';
  // Typewriter text.
  const shown = d.text.slice(0, Math.floor(d.chars));
  ctx.font = '26px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#f7efda'; ctx.textAlign = 'left';
  const lines = wrapText(ctx, shown, w - 84);
  lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, x + 42, y + 50 + i * 35));
  const done = d.chars >= d.text.length;
  if (d.choices && done) {
    // Choice buttons along the bottom of the box.
    let cx = x + 42;
    ctx.font = '700 20px Georgia, serif';
    d.choices.forEach((choice, i) => {
      const cw = ctx.measureText(choice.label).width + 44;
      const hot = st.hoverChoice === i;
      ctx.fillStyle = hot ? 'rgba(201,151,58,0.95)' : 'rgba(30,70,76,0.95)';
      rr(ctx, cx, CHOICE_Y, cw, 42, 21); ctx.fill();
      ctx.strokeStyle = '#e8c56e'; ctx.lineWidth = 2; rr(ctx, cx, CHOICE_Y, cw, 42, 21); ctx.stroke();
      ctx.fillStyle = hot ? '#2c1f08' : '#ffeec2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(choice.label, cx + cw / 2, CHOICE_Y + 22);
      ctx.textBaseline = 'alphabetic';
      choice._x = cx; choice._w = cw;
      cx += cw + 18;
    });
  } else if (done) {
    const bob = Math.sin(t * 4) * 3;
    ctx.fillStyle = '#ffd98a'; ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText('click ▸', x + w - 34, y + h - 22 + bob * 0.4);
  }
}

export const SLOT = { x: 196, y: INVENTORY_Y + 12, w: 104, h: 68, gap: 14 };

function drawInventory(ctx, st) {
  // Wood-and-brass strip.
  const g = ctx.createLinearGradient(0, INVENTORY_Y, 0, H);
  g.addColorStop(0, '#3a2a18'); g.addColorStop(0.12, '#2c1f10'); g.addColorStop(1, '#1c130a');
  ctx.fillStyle = g; ctx.fillRect(0, INVENTORY_Y, W, H - INVENTORY_Y);
  ctx.fillStyle = '#c9973a'; ctx.fillRect(0, INVENTORY_Y, W, 3);
  ctx.fillStyle = 'rgba(255,233,190,0.25)'; ctx.fillRect(0, INVENTORY_Y + 3, W, 1.5);
  ctx.fillStyle = '#e8c56e'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('SATCHEL', 34, INVENTORY_Y + 34);
  ctx.fillStyle = 'rgba(243,230,196,0.72)'; ctx.font = '14.5px Georgia, serif';
  if (st.selected) {
    ctx.fillText('Using:', 34, INVENTORY_Y + 58);
    ctx.fillText(ITEMS[st.selected].name, 34, INVENTORY_Y + 78);
  } else {
    ctx.fillText('Click an item,', 34, INVENTORY_Y + 58);
    ctx.fillText('then a thing', 34, INVENTORY_Y + 78);
  }

  for (let i = 0; i < 5; i++) {
    const x = SLOT.x + i * (SLOT.w + SLOT.gap);
    const id = st.inventory[i];
    const selected = id && st.selected === id;
    const sg = ctx.createLinearGradient(0, SLOT.y, 0, SLOT.y + SLOT.h);
    sg.addColorStop(0, selected ? '#6d5426' : '#26343a');
    sg.addColorStop(1, selected ? '#4c3a14' : '#16222a');
    ctx.fillStyle = sg; rr(ctx, x, SLOT.y, SLOT.w, SLOT.h, 12); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd98a' : 'rgba(201,151,58,0.55)';
    ctx.lineWidth = selected ? 3 : 1.8;
    rr(ctx, x, SLOT.y, SLOT.w, SLOT.h, 12); ctx.stroke();
    if (id) {
      drawItemIcon(ctx, id, x + SLOT.w / 2, SLOT.y + 28, 0.72);
      ctx.fillStyle = selected ? '#ffeec2' : '#f3e6c4';
      ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(ITEMS[id].name, x + SLOT.w / 2, SLOT.y + SLOT.h - 8);
    } else {
      ctx.fillStyle = 'rgba(243,230,196,0.28)';
      ctx.font = 'italic 14px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('empty', x + SLOT.w / 2, SLOT.y + 40);
    }
  }
  // Controls reminder, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(243,230,196,0.85)'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Click to walk & use · ←/→ or A/D walk', W - 30, INVENTORY_Y + 36);
  ctx.fillText('E interact · Esc put away · M sound', W - 30, INVENTORY_Y + 62);
}

function drawObjective(ctx, st) {
  ctx.fillStyle = 'rgba(7,24,32,0.78)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(201,151,58,0.8)'; ctx.fillRect(0, 46, W, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 21px Georgia, serif';
  ctx.fillText('❧ The Clockwork Conservatory', 24, 31);
  ctx.fillStyle = 'rgba(247,239,218,0.95)'; ctx.font = '19px Georgia, serif';
  ctx.fillText(`—  ${SCENES[st.scene].title}`, 404, 31);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#bfe3d8'; ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(st.objective, W - 24, 31);
}

function drawWin(ctx, st, t) {
  ctx.fillStyle = 'rgba(6,18,26,0.55)';
  ctx.fillRect(0, 0, W, INVENTORY_Y);
  const x = 340, y = 150, w = 600, h = 330;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 34;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(22,58,60,0.97)'); g.addColorStop(1, 'rgba(12,38,46,0.97)');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 26); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#e8c56e'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 26); ctx.stroke();
  glowFlower(ctx, x + w / 2, y + 78, 26, 'rgba(255,170,220,A)', t, 1.1);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffeec2'; ctx.font = '700 42px Georgia, serif';
  ctx.fillText('The Orchid Blooms', x + w / 2, y + 158);
  ctx.fillStyle = '#e9f2e4'; ctx.font = '21px Georgia, serif';
  const lines = wrapText(ctx,
    'Steam sings through the pipes, the Engine turns, and the moon orchid opens ' +
    'its silver petals to a dawn that can wait. Professor Owl approves. Mostly.',
    w - 110);
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 198 + i * 30));
  const bx = x + w / 2 - 130, by = y + h - 72;
  ctx.fillStyle = st.hoverRestart ? '#e8b94e' : '#c9973a';
  rr(ctx, bx, by, 260, 50, 25); ctx.fill();
  ctx.fillStyle = '#2c1f08'; ctx.font = '700 22px Georgia, serif'; ctx.textBaseline = 'middle';
  ctx.fillText('Play again  (R)', x + w / 2, by + 26);
  ctx.textBaseline = 'alphabetic';
  st._restartRect = { x: bx, y: by, w: 260, h: 50 };
}

export function draw(ctx, st, t) {
  ctx.clearRect(0, 0, W, H);
  if (st.scene === 'hall') drawHall(ctx, st, t);
  else if (st.scene === 'boiler') drawBoiler(ctx, st, t);
  else drawDome(ctx, st, t);
  drawWren(ctx, st.wren, t);
  foreground(ctx, t, 7);
  fireflies(ctx, t + 3, 201);
  // Vignette.
  const v = ctx.createRadialGradient(640, 370, 340, 640, 370, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,10,16,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, INVENTORY_Y);
  drawHotspotHints(ctx, st, t);
  drawObjective(ctx, st);
  drawDialogue(ctx, st, t);
  drawInventory(ctx, st);
  if (st.won && !st.dialogue) drawWin(ctx, st, t);
}
