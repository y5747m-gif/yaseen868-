// ═══════════════════════════════════════════════════════
// المسرح — عرض المشهد + تفاعل مباشر مع الطبقات
// ═══════════════════════════════════════════════════════
import { state, getSelectedLayer, pushHistory, notifyChange } from './state.js';
import { renderStage, getBBox } from './renderer.js';

let canvas, wrap;
let drag = null;   // {mode:'move'|'scale'|'rotate', ...}

export function initStage(cv, wr) {
  canvas = cv; wrap = wr;
  fitStage();

  window.addEventListener('resize', fitStage);
  window.addEventListener('tbe:img', renderOnce);

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
}

export function renderOnce() {
  if (!canvas) return;
  renderStage(canvas, state.project, state.time, {
    editor: true,
    showGrid: state.showGrid,
    showSafe: state.showSafe,
    selectionId: state.selectedLayerId,
  });
}

export function fitStage() {
  if (!canvas || !wrap) return;
  const P = state.project;
  if (canvas.width !== P.w) canvas.width = P.w;
  if (canvas.height !== P.h) canvas.height = P.h;
  const availW = wrap.clientWidth - 28;
  const availH = wrap.clientHeight - 28;
  const scale = Math.min(availW / P.w, availH / P.h) * state.zoom;
  canvas.style.width = Math.max(50, P.w * scale) + 'px';
  canvas.style.height = Math.max(30, P.h * scale) + 'px';
}

export function setZoom(z) {
  state.zoom = Math.min(3, Math.max(0.2, z));
  fitStage();
}

// ── تحويل إحداثيات المؤشر إلى إحداثيات المشروع ──
function toProject(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (state.project.w / r.width),
    y: (e.clientY - r.top) * (state.project.h / r.height),
  };
}

function handles(L, t) {
  const b = getBBox(L, t);
  return {
    bbox: b,
    corners: [
      { x: b.x, y: b.y, mode: 'scale' },
      { x: b.x + b.w, y: b.y, mode: 'scale' },
      { x: b.x, y: b.y + b.h, mode: 'scale' },
      { x: b.x + b.w, y: b.y + b.h, mode: 'scale' },
    ],
    rotate: { x: b.cx, y: b.y - 26, mode: 'rotate' },
  };
}

function hitHandle(L, p) {
  const h = handles(L, state.time);
  const tol = 12 * (state.project.w / canvas.getBoundingClientRect().width);
  for (const c of h.corners) {
    if (Math.abs(p.x - c.x) < tol && Math.abs(p.y - c.y) < tol) return c;
  }
  if (Math.abs(p.x - h.rotate.x) < tol && Math.abs(p.y - h.rotate.y) < tol) return h.rotate;
  return null;
}

function pointInBBox(b, p, tol = 0) {
  return p.x >= b.x - tol && p.x <= b.x + b.w + tol && p.y >= b.y - tol && p.y <= b.y + b.h + tol;
}

function onDown(e) {
  const p = toProject(e);
  const L = getSelectedLayer();

  // 1) مقابض الطبقة المحددة
  if (L && L.visible && !L.locked) {
    const h = hitHandle(L, p);
    if (h) {
      const b = getBBox(L, state.time);
      drag = {
        mode: h.mode, layer: L,
        start: p,
        cx: b.cx, cy: b.cy,
        startScaleX: L.scaleX, startScaleY: L.scaleY, startRot: L.rotation,
        startDist: Math.max(1, Math.hypot(p.x - b.cx, p.y - b.cy)),
        startAngle: Math.atan2(p.y - b.cy, p.x - b.cx),
      };
      pushHistory();
      canvas.setPointerCapture(e.pointerId);
      return;
    }
  }

  // 2) اصطدام بالطبقات (من العلوية إلى السفلية)
  const ordered = state.project.layers; // الأولى علوية
  for (let i = 0; i < ordered.length; i++) {
    const lay = ordered[i];
    if (!lay.visible || lay.locked) continue;
    const b = getBBox(lay, state.time);
    if (pointInBBox(b, p)) {
      state.selectedLayerId = lay.id;
      state.selKf = null;
      notifyChange();
      drag = { mode: 'move', layer: lay, start: p, startX: lay.x, startY: lay.y };
      pushHistory();
      canvas.setPointerCapture(e.pointerId);
      return;
    }
  }

  // 3) نقر على فراغ = إلغاء التحديد
  if (state.selectedLayerId) {
    state.selectedLayerId = null;
    state.selKf = null;
    notifyChange();
  }
}

function onMove(e) {
  if (!drag) {
    updateCursor(e);
    return;
  }
  const p = toProject(e);
  const L = drag.layer;

  if (drag.mode === 'move') {
    let nx = drag.startX + (p.x - drag.start.x);
    let ny = drag.startY + (p.y - drag.start.y);
    if (state.snap) {
      // محاذاة لمركز المسرح
      const P = state.project;
      if (Math.abs(nx - P.w / 2) < 10) nx = P.w / 2;
      if (Math.abs(ny - P.h / 2) < 10) ny = P.h / 2;
    }
    L.x = Math.round(nx * 10) / 10;
    L.y = Math.round(ny * 10) / 10;
  } else if (drag.mode === 'scale') {
    const d = Math.max(1, Math.hypot(p.x - drag.cx, p.y - drag.cy));
    const f = d / drag.startDist;
    L.scaleX = Math.max(.01, Math.round(drag.startScaleX * f * 100) / 100);
    L.scaleY = Math.max(.01, Math.round(drag.startScaleY * f * 100) / 100);
  } else if (drag.mode === 'rotate') {
    const a = Math.atan2(p.y - drag.cy, p.x - drag.cx);
    let deg = drag.startRot + (a - drag.startAngle) * 180 / Math.PI;
    if (state.snap) deg = Math.round(deg / 15) * 15;
    L.rotation = Math.round(deg * 10) / 10;
  }
  renderOnce();
}

function onUp() {
  if (!drag) return;
  drag = null;
  notifyChange();
}

function updateCursor(e) {
  const p = toProject(e);
  const L = getSelectedLayer();
  let cur = 'default';
  if (L && L.visible && !L.locked) {
    const h = hitHandle(L, p);
    if (h) cur = h.mode === 'rotate' ? 'crosshair' : 'nwse-resize';
    else if (pointInBBox(getBBox(L, state.time), p)) cur = 'move';
  }
  canvas.style.cursor = cur;
}
