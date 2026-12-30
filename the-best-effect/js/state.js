// ═══════════════════════════════════════════════════════
// حالة المشروع + السجل (Undo/Redo) + الحفظ التلقائي
// ═══════════════════════════════════════════════════════

export const state = {
  project: null,
  selectedLayerId: null,
  selKf: null,            // { prop, index }
  time: 0,
  playing: false,
  loop: true,
  pxPerSec: 60,
  zoom: 1,
  snap: true,
  showGrid: false,
  showSafe: true,
};

export function uid() {
  return 'L' + Math.random().toString(36).slice(2, 10);
}

export function emptyKfs() {
  return { x: [], y: [], scaleX: [], scaleY: [], rotation: [], opacity: [], reveal: [], wave: [], glow: [] };
}

export function defaultProject() {
  return {
    name: 'مشروع دون عنوان',
    w: 1280, h: 720,
    fps: 30,
    duration: 10,
    background: '#0b0e14',
    layers: [],
  };
}

// ── مصانع الطبقات ──
export function createTextLayer(text = 'نص جديد') {
  return Object.assign(baseLayer('text', 'نص'), {
    text, fontSize: 72, fontFamily: 'Cairo', fontWeight: 800,
    color: '#ffffff', color2: '#00d2ff', fillType: 'solid',
    align: 'center', lineHeight: 1.25, letterSpacing: 0,
    strokeWidth: 0, stroke: '#000000', revealMode: 'normal', shadow: 0,
  });
}

export function createShapeLayer(shapeId, project) {
  const d = shapeDefaultsFor(shapeId);
  return Object.assign(baseLayer('shape', 'شكل'), {
    shape: shapeId, w: 220, h: 220,
    fill: d.fill, color2: '#00d2ff', fillType: 'solid',
    stroke: d.stroke, strokeWidth: d.strokeWidth, cornerRadius: d.cornerRadius,
  }, { x: project.w / 2, y: project.h / 2 });
}

export function createSolidLayer(project) {
  return Object.assign(baseLayer('solid', 'خلفية لونية'), {
    w: project.w, h: project.h,
    fill: '#141a26', color2: '#1f2a44', fillType: 'gradient',
  }, { x: project.w / 2, y: project.h / 2 });
}

export function createImageLayer(src, project) {
  return Object.assign(baseLayer('image', 'صورة'), {
    src, w: 480, h: 270, fit: 'cover',
  }, { x: project.w / 2, y: project.h / 2 });
}

function baseLayer(type, name) {
  return {
    id: uid(), type, name,
    visible: true, locked: false,
    x: 640, y: 360,
    scaleX: 1, scaleY: 1, rotation: 0,
    opacity: 1, reveal: 1, wave: 0, glow: 0,
    keyframes: emptyKfs(),
  };
}

// استيراد داخلي بسيط لتجنب الاعتماد الدائري
import { shapeDefaults as shapeDefaultsFor } from './shapes.js';

// ── الوصول السريع ──
export function getSelectedLayer() {
  return state.project.layers.find(l => l.id === state.selectedLayerId) || null;
}

export function getLayer(id) {
  return state.project.layers.find(l => l.id === id) || null;
}

export const LAYER_COLORS = ['#00d2ff', '#ffd32a', '#ff6b81', '#2ed573', '#6c5ce7', '#f7b731', '#70a1ff', '#ff4757', '#4ecdc4', '#c8d6e5'];

export function layerColor(index) {
  return LAYER_COLORS[index % LAYER_COLORS.length];
}

// ── السجل ──
const history = { stack: [], i: -1 };
const HISTORY_MAX = 60;

let onChangeCb = () => {};
export function onChange(cb) { onChangeCb = cb; }

/** إشعار الواجهة بعد تعديل مع حفظ تلقائي */
export function notifyChange() {
  autosave();
  onChangeCb();
}

/** تعديل مع سجل: لقطة قبل التعديل ثم تحديث الواجهة */
export function mutate(fn) {
  pushHistory();
  fn();
  notifyChange();
}

export function pushHistory() {
  try {
    history.stack = history.stack.slice(0, history.i + 1);
    history.stack.push(JSON.stringify(state.project));
    if (history.stack.length > HISTORY_MAX) history.stack.shift();
    history.i = history.stack.length - 1;
    refreshUndoButtons();
  } catch (e) { /* تجاهل أخطاء الذاكرة */ }
}

export function undo() {
  if (history.i <= 0) return;
  history.i--;
  restore(history.stack[history.i]);
}

export function redo() {
  if (history.i >= history.stack.length - 1) return;
  history.i++;
  restore(history.stack[history.i]);
}

function restore(data) {
  try {
    state.project = JSON.parse(data);
    if (!getSelectedLayer()) state.selectedLayerId = null;
    state.selKf = null;
    autosave();
    onChangeCb();
    refreshUndoButtons();
  } catch (e) { /* تجاهل */ }
}

function refreshUndoButtons() {
  const u = document.getElementById('btnUndo');
  const r = document.getElementById('btnRedo');
  if (u) u.disabled = history.i <= 0;
  if (r) r.disabled = history.i >= history.stack.length - 1;
}

// ── الحفظ التلقائي ──
const STORAGE_KEY = 'tbe-project-v1';
let saveTimer = null;

export function autosave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.project));
      const el = document.getElementById('saveState');
      if (el) { el.textContent = 'تم الحفظ ✓'; el.style.color = 'var(--ok)'; }
    } catch (e) {
      const el = document.getElementById('saveState');
      if (el) { el.textContent = 'تعذّر الحفظ'; el.style.color = 'var(--danger)'; }
    }
  }, 400);
}

export function loadSavedProject() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || !Array.isArray(p.layers) || !p.w || !p.h) return null;
    return p;
  } catch (e) { return null; }
}

export function clearSaved() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
}

// ── دوال مساعدة للمشروع ──
export function setProject(p) {
  state.project = p;
  state.selectedLayerId = null;
  state.selKf = null;
  state.time = 0;
}

export function deleteLayer(id) {
  const i = state.project.layers.findIndex(l => l.id === id);
  if (i < 0) return;
  state.project.layers.splice(i, 1);
  if (state.selectedLayerId === id) { state.selectedLayerId = null; state.selKf = null; }
}

export function duplicateLayer(id) {
  const src = getLayer(id);
  if (!src) return null;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = uid();
  copy.name = src.name + ' نسخة';
  const i = state.project.layers.findIndex(l => l.id === id);
  state.project.layers.splice(Math.max(0, i), 0, copy);
  state.selectedLayerId = copy.id;
  return copy;
}

export function moveLayer(id, dir) { // dir: -1 أعلى في القائمة (أمام) / +1 أسفل (خلف)
  const i = state.project.layers.findIndex(l => l.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= state.project.layers.length) return;
  const [L] = state.project.layers.splice(i, 1);
  state.project.layers.splice(j, 0, L);
}

/** هل توجد مفتاح عند زمن معيّن لخاصية؟ */
export function kfAt(layer, prop, t, eps = 1 / (state.project.fps * 4)) {
  const kfs = layer.keyframes[prop] || [];
  return kfs.findIndex(k => Math.abs(k.t - t) <= eps);
}
