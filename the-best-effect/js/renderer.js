// ═══════════════════════════════════════════════════════
// محرك الرسم — يرسم المشهد عند زمن معيّن على Canvas
// ═══════════════════════════════════════════════════════
import { ease } from './easing.js';
import { getShape } from './shapes.js';

export const PROPS = ['x', 'y', 'scaleX', 'scaleY', 'rotation', 'opacity', 'reveal', 'wave', 'glow'];
export const PROP_NAMES = {
  x: 'الموضع س', y: 'الموضع ص',
  scaleX: 'التكبير س', scaleY: 'التكبير ص',
  rotation: 'الدوران', opacity: 'الشفافية',
  reveal: 'كشف النص', wave: 'الموجة', glow: 'التوهج',
};
export const PROP_COLORS = {
  x: '#4fc3f7', y: '#81c784', scaleX: '#ba68c8', scaleY: '#e081cb',
  rotation: '#ffb74d', opacity: '#e6edf3', reveal: '#4db6ac', wave: '#f06292', glow: '#fff176',
};

/** قياس قيمة خاصية عند زمن: تجمع بين القيمة الأساسية والمفاتيح */
export function sample(layer, prop, t) {
  const base = layer[prop];
  const kfs = layer.keyframes[prop];
  if (!kfs || !kfs.length) return base;
  const s = kfs.slice().sort((a, b) => a.t - b.t);
  if (t <= s[0].t) return s[0].v;
  const last = s[s.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i], b = s[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = (t - a.t) / Math.max(1e-6, b.t - a.t);
      return a.v + (b.v - a.v) * ease(a.ease, p);
    }
  }
  return base;
}

export function sampleAll(layer, t) {
  const o = {};
  for (const p of PROPS) o[p] = sample(layer, p, t);
  return o;
}

// ── قياس النصوص ──
let _mctx = null;
export function measureCtx() {
  if (!_mctx) _mctx = document.createElement('canvas').getContext('2d');
  return _mctx;
}

const LS_SUPPORTED = (() => {
  try { return 'letterSpacing' in document.createElement('canvas').getContext('2d'); }
  catch (e) { return false; }
})();

export function fontOf(L) {
  return `${L.fontWeight} ${L.fontSize}px "${L.fontFamily}", Tahoma, sans-serif`;
}

export function textLines(L) {
  return String(L.text || '').split('\n');
}

export function textSize(L) {
  const c = measureCtx();
  c.font = fontOf(L);
  const lines = textLines(L);
  const ls = L.letterSpacing || 0;
  if (LS_SUPPORTED) { try { c.letterSpacing = ls + 'px'; } catch (e) {} }
  let w = 0;
  for (const line of lines) {
    let lw = c.measureText(line).width;
    if (!LS_SUPPORTED) lw += Math.max(0, [...line].length - 1) * ls;
    w = Math.max(w, lw);
  }
  if (LS_SUPPORTED) { try { c.letterSpacing = '0px'; } catch (e) {} }
  const h = L.fontSize * L.lineHeight * Math.max(1, lines.length);
  return { w, h, lines };
}

export function layerSize(L) {
  if (L.type === 'text') return textSize(L);
  return { w: L.w || 100, h: L.h || 100 };
}

/** الصندوق المحيط بعد التحويلات — يُستخدم للتحديد والمقابض */
export function getBBox(L, t) {
  const { w, h } = layerSize(L);
  const p = sampleAll(L, t);
  const pts = [
    [-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2],
  ];
  const rad = (p.rotation * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const [x, y] of pts) {
    const sx = x * p.scaleX, sy = y * p.scaleY;
    const rx = sx * cos - sy * sin + p.x;
    const ry = sx * sin + sy * cos + p.y;
    minX = Math.min(minX, rx); maxX = Math.max(maxX, rx);
    minY = Math.min(minY, ry); maxY = Math.max(maxY, ry);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

// ── الصور المخزنة ──
const imgCache = {};
export function getImage(src) {
  if (!imgCache[src]) {
    const im = new Image();
    im.src = src;
    im.onload = () => window.dispatchEvent(new Event('tbe:img'));
    imgCache[src] = im;
  }
  return imgCache[src];
}

// ═══════════════════════════════════════════════════════
// الرسم الرئيسي
// ═══════════════════════════════════════════════════════
export function renderStage(canvas, project, t, opts = {}) {
  const ctx = canvas.getContext('2d');
  const sx = canvas.width / project.w, sy = canvas.height / project.h;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);

  // الخلفية
  ctx.fillStyle = project.background;
  ctx.fillRect(0, 0, project.w, project.h);

  if (opts.editor) drawGuides(ctx, project, opts);

  // الطبقات — الأولى في القائمة هي العلوية (تُرسم أخيراً)
  for (let i = project.layers.length - 1; i >= 0; i--) {
    const L = project.layers[i];
    if (!L.visible) continue;
    drawLayer(ctx, L, project, t);
  }

  if (opts.editor && opts.selectionId) {
    const L = project.layers.find(l => l.id === opts.selectionId);
    if (L && L.visible) drawSelection(ctx, L, t);
  }
}

function drawGuides(ctx, project, opts) {
  const { w, h } = project;
  if (opts.showGrid) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 40; x < w; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 40; y < h; y += 40) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(108,92,231,.25)';
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.restore();
  }
  if (opts.showSafe) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,210,255,.28)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(w * .05, h * .05, w * .9, h * .9);   // هوامش الأمان 5%
    ctx.strokeStyle = 'rgba(255,211,42,.22)';
    ctx.strokeRect(w * .1, h * .1, w * .8, h * .8);     // 10%
    ctx.restore();
  }
}

function drawLayer(ctx, L, project, t) {
  const p = sampleAll(L, t);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity));
  ctx.translate(p.x, p.y);
  ctx.rotate((p.rotation * Math.PI) / 180);
  ctx.scale(Math.max(.0001, p.scaleX), Math.max(.0001, p.scaleY));

  switch (L.type) {
    case 'shape': drawShapeLayer(ctx, L, p); break;
    case 'text': drawTextLayer(ctx, L, p, t); break;
    case 'solid': drawSolidLayer(ctx, L, p); break;
    case 'image': drawImageLayer(ctx, L, p); break;
  }
  ctx.restore();
}

function fillStyle(ctx, L, w, h) {
  if (L.fillType === 'gradient') {
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, L.fill || '#6c5ce7');
    g.addColorStop(1, L.color2 || '#00d2ff');
    return g;
  }
  return L.fill || '#6c5ce7';
}

function applyGlow(ctx, L, p, color) {
  if (p.glow > 0.01) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 60 * p.glow;
  }
}

function drawShapeLayer(ctx, L, p) {
  const w = L.w, h = L.h;
  ctx.beginPath();
  getShape(L.shape).draw(ctx, w, h, L);
  if (L.fill && L.fill !== 'none') {
    ctx.fillStyle = fillStyle(ctx, L, w, h);
    applyGlow(ctx, L, p, L.fillType === 'gradient' ? (L.fill || '#6c5ce7') : L.fill);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  if (L.stroke && L.stroke !== 'none' && L.strokeWidth > 0) {
    ctx.strokeStyle = L.stroke;
    ctx.lineWidth = L.strokeWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function drawSolidLayer(ctx, L, p) {
  const w = L.w, h = L.h;
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  if (L.fill && L.fill !== 'none') {
    ctx.fillStyle = fillStyle(ctx, L, w, h);
    ctx.fill();
  }
}

function drawImageLayer(ctx, L, p) {
  const im = getImage(L.src);
  if (!im || !im.complete || !im.naturalWidth) {
    // عنصر نائب أثناء التحميل
    ctx.fillStyle = '#1c2534';
    ctx.fillRect(-L.w / 2, -L.h / 2, L.w, L.h);
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(-L.w / 2, -L.h / 2, L.w, L.h);
  ctx.clip();
  const ir = im.naturalWidth / im.naturalHeight, br = L.w / L.h;
  let dw, dh;
  if (L.fit === 'contain') {
    if (ir > br) { dw = L.w; dh = L.w / ir; } else { dh = L.h; dw = L.h * ir; }
  } else { // cover
    if (ir > br) { dh = L.h; dw = L.h * ir; } else { dw = L.w; dh = L.w / ir; }
  }
  ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

function drawTextLayer(ctx, L, p, t) {
  const { w: totalW, h: totalH, lines } = textSize(L);
  const fs = L.fontSize;
  ctx.font = fontOf(L);
  ctx.textBaseline = 'middle';
  try { if (LS_SUPPORTED) ctx.letterSpacing = (L.letterSpacing || 0) + 'px'; } catch (e) {}

  // كشف النص (آلة كاتبة / حروف)
  let reveal = Math.max(0, Math.min(1, p.reveal));
  if (L.revealMode === 'letters') {
    const n = Math.max(1, [...String(L.text || '')].length);
    reveal = Math.floor(reveal * n) / n;
  }

  ctx.save();
  if (reveal < 1 && L.revealMode !== 'normal') {
    ctx.beginPath();
    const rw = totalW * reveal;
    ctx.rect(-totalW / 2 + (totalW - rw), -totalH / 2 - fs * .7, rw, totalH + fs * 1.4);
    ctx.clip();
  }
  // الموجة — طفو مستمر
  const bob = Math.sin(t * 3.2) * (p.wave || 0);
  ctx.translate(0, bob);

  // التوهج
  if (p.glow > 0.01) {
    ctx.shadowColor = L.color;
    ctx.shadowBlur = 45 * p.glow;
  }

  // الظل ثلاثي الأبعاد
  if (L.shadow > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    for (let i = Math.ceil(L.shadow); i >= 1; i--) {
      drawLines(ctx, L, lines, totalW, totalH, fs, (i / L.shadow) * L.shadow * .5, (i / L.shadow) * L.shadow * .5);
    }
    ctx.shadowBlur = 0;
  }

  // الحدود ثم التعبئة
  if (L.strokeWidth > 0) {
    ctx.lineWidth = L.strokeWidth;
    ctx.strokeStyle = L.stroke || '#000';
    ctx.lineJoin = 'round';
    drawLines(ctx, L, lines, totalW, totalH, fs, 0, 0, 'stroke');
  }
  ctx.fillStyle = fillStyle(ctx, L, totalW, totalH);
  drawLines(ctx, L, lines, totalW, totalH, fs, 0, 0, 'fill');

  ctx.restore();
  try { if (LS_SUPPORTED) ctx.letterSpacing = '0px'; } catch (e) {}
}

function drawLines(ctx, L, lines, totalW, totalH, fs, ox, oy, mode) {
  const lh = fs * L.lineHeight;
  lines.forEach((line, i) => {
    const y = -totalH / 2 + lh * i + lh / 2 + oy;
    let x;
    if (L.align === 'right') { ctx.textAlign = 'right'; x = totalW / 2 + ox; }
    else if (L.align === 'left') { ctx.textAlign = 'left'; x = -totalW / 2 + ox; }
    else { ctx.textAlign = 'center'; x = ox; }
    if (mode === 'fill') ctx.fillText(line, x, y);
    else ctx.strokeText(line, x, y);
  });
}

// ── التحديد والمقابض ──
function drawSelection(ctx, L, t) {
  const b = getBBox(L, t);
  ctx.save();
  ctx.strokeStyle = '#00d2ff';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.setLineDash([]);

  const hs = 8;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#00d2ff';
  ctx.lineWidth = 2;
  const corners = [
    [b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h],
  ];
  for (const [x, y] of corners) {
    ctx.beginPath(); ctx.rect(x - hs / 2, y - hs / 2, hs, hs); ctx.fill(); ctx.stroke();
  }
  // مقبض الدوران
  const rx = b.cx, ry = b.y - 26;
  ctx.beginPath(); ctx.moveTo(b.cx, b.y); ctx.lineTo(rx, ry); ctx.stroke();
  ctx.beginPath(); ctx.arc(rx, ry, 6, 0, Math.PI * 2); ctx.fillStyle = '#00d2ff'; ctx.fill();
  ctx.restore();
}
