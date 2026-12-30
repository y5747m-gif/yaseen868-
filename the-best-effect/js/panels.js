// ═══════════════════════════════════════════════════════
// اللوحات الجانبية — الطبقات / الخصائص / الأشكال / التأثيرات / المشروع
// ═══════════════════════════════════════════════════════
import {
  state, mutate, notifyChange, autosave, getSelectedLayer, pushHistory,
  deleteLayer, duplicateLayer, moveLayer, createTextLayer, createShapeLayer,
  createSolidLayer, kfAt,
} from './state.js';
import { PROPS, PROP_NAMES, sample, renderStage } from './renderer.js';
import { getShape } from './shapes.js';
import { SHAPES, shapeDefaults } from './shapes.js';
import { PRESETS, FX_CATS } from './presets.js';
import { toggleKey } from './timeline.js';
import { renderOnce } from './stage.js';
import { EASINGS, EASING_KEYS } from './easing.js';

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/** إدخال مباشر مع سجل: لقطة عند التركيز، تحديث حي أثناء الكتابة */
function liveInput(input, apply) {
  input.addEventListener('focus', () => { if (!input._h) { pushHistory(); input._h = true; } });
  input.addEventListener('input', () => { apply(input); renderOnce(); autosave(); });
  input.addEventListener('blur', () => { input._h = false; });
}

/** جسر استدعاء التأثيرات (تُحقن من main لتفادي الاعتماد الدائري) */
let applyFxFn = () => {};
export function setEffectApplier(fn) { applyFxFn = fn; }

// ═══════════════════════════════════════════════════════
// الطبقات
// ═══════════════════════════════════════════════════════
export function renderLayers() {
  const box = document.getElementById('layerList');
  if (!box) return;
  box.innerHTML = '';
  const layers = state.project.layers;

  if (!layers.length) {
    box.appendChild(el('p', 'hint', 'لا توجد طبقات — أضف أول عنصر من الأزرار أعلاه ✨'));
    return;
  }

  layers.forEach((L, idx) => {
    const item = el('div', 'layer-item' + (L.id === state.selectedLayerId ? ' sel' : ''));
    item.dataset.id = L.id;

    const icon = { text: '🅣', shape: '◆', solid: '▮', image: '🖼' }[L.type] || '◆';
    item.appendChild(el('span', 'li-icon', icon));

    const name = document.createElement('input');
    name.className = 'li-name';
    name.value = L.name;
    name.dir = 'rtl';
    name.title = 'اضغط لإعادة التسمية';
    liveInput(name, inp => { L.name = inp.value; });
    name.addEventListener('keydown', e => { if (e.key === 'Enter') name.blur(); e.stopPropagation(); });
    item.appendChild(name);

    const btns = el('div', 'li-btns');
    const mk = (title, html, cls, fn) => {
      const b = el('button', 'li-btn ' + (cls || ''), html);
      b.title = title;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => { e.stopPropagation(); fn(); });
      btns.appendChild(b);
    };
    mk('إلى الأمام ▲', '▲', '', () => mutate(() => moveLayer(L.id, -1)));
    mk('إلى الخلف ▼', '▼', '', () => mutate(() => moveLayer(L.id, 1)));
    mk(L.visible ? 'إظهار' : 'إخفاء', L.visible ? '👁' : '🚫', L.visible ? '' : 'off', () => mutate(() => { L.visible = !L.visible; }));
    mk(L.locked ? 'فك القفل' : 'قفل', L.locked ? '🔒' : '🔓', L.locked ? 'off' : '', () => mutate(() => { L.locked = !L.locked; }));
    mk('نسخ', '⧉', '', () => mutate(() => { duplicateLayer(L.id); }));
    mk('حذف', '✕', 'danger', () => mutate(() => deleteLayer(L.id)));

    item.appendChild(btns);
    item.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || e.target.tagName === 'INPUT') return;
      state.selectedLayerId = L.id;
      state.selKf = null;
      notifyChange();
    });
    box.appendChild(item);
  });
}

// ═══════════════════════════════════════════════════════
// الخصائص
// ═══════════════════════════════════════════════════════
export function renderProps() {
  const box = document.getElementById('propsBody');
  if (!box) return;
  box.innerHTML = '';
  const L = getSelectedLayer();
  if (!L) {
    box.appendChild(el('p', 'hint', 'اختر طبقة من قائمة الطبقات أو من المسرح لعرض خصائصها وتعديلها هنا.'));
    return;
  }

  // ── الاسم ──
  box.appendChild(el('div', 'sec-title', '📛 الطبقة'));
  const nameRow = el('div', 'prop-row');
  nameRow.appendChild(el('label', '', 'الاسم'));
  const nameInp = document.createElement('input');
  nameInp.type = 'text'; nameInp.value = L.name; nameInp.dir = 'rtl';
  liveInput(nameInp, inp => { L.name = inp.value; });
  nameInp.addEventListener('keydown', e => { if (e.key === 'Enter') nameInp.blur(); e.stopPropagation(); });
  nameRow.appendChild(nameInp);
  box.appendChild(nameRow);

  // ── التحويل ──
  box.appendChild(el('div', 'sec-title', '🎯 التحويل والحركة'));
  const defs = [
    ['x', 'الموضع س', 1], ['y', 'الموضع ص', 1],
    ['scaleX', 'التكبير س', .01], ['scaleY', 'التكبير ص', .01],
    ['rotation', 'الدوران°', .1], ['opacity', 'الشفافية', .01],
  ];
  for (const [prop, label, step] of defs) {
    box.appendChild(propRow(L, prop, label, step, 'number'));
  }

  // ── محرر المفتاح المحدد ──
  renderKfEditor(box, L);

  // ── خصائص النوع ──
  if (L.type === 'text') renderTextProps(box, L);
  else if (L.type === 'shape') renderShapeProps(box, L);
  else if (L.type === 'solid') renderSolidProps(box, L);
  else if (L.type === 'image') renderImageProps(box, L);

  // ── إجراءات ──
  box.appendChild(el('div', 'sec-title', '🛠 إجراءات'));
  const row = el('div', 'btn-row');
  const bDup = el('button', 'mini-btn', '⧉ نسخ الطبقة');
  bDup.addEventListener('click', () => mutate(() => duplicateLayer(L.id)));
  const bDel = el('button', 'mini-btn danger', '🗑 حذف الطبقة');
  bDel.addEventListener('click', () => mutate(() => deleteLayer(L.id)));
  row.appendChild(bDup); row.appendChild(bDel);
  box.appendChild(row);
}

function propRow(L, prop, label, step, type) {
  const row = el('div', 'prop-row');
  row.appendChild(el('label', '', label));
  const inp = document.createElement('input');
  inp.type = type;
  inp.dir = 'ltr';
  inp.step = step;
  inp.min = prop === 'opacity' ? 0 : '';
  inp.max = prop === 'opacity' ? 1 : '';
  inp.value = typeof L[prop] === 'number' ? +(+L[prop].toFixed(3)) : L[prop];
  liveInput(inp, i => {
    let v = parseFloat(i.value);
    if (isNaN(v)) return;
    if (prop === 'opacity') v = Math.max(0, Math.min(1, v));
    if (prop.startsWith('scale')) v = Math.max(.01, v);
    L[prop] = Math.round(v * 1000) / 1000;
  });
  row.appendChild(inp);

  // زر المفتاح
  const kb = el('button', 'kf-toggle', '◆');
  kb.title = `مفتاح حركة عند مؤشر التشغيل (${PROP_NAMES[prop]})`;
  const refresh = () => {
    const has = (L.keyframes[prop] || []).length > 0;
    const at = kfAt(L, prop, state.time) >= 0;
    kb.classList.toggle('has', has);
    kb.classList.toggle('atplay', at);
  };
  refresh();
  kb.addEventListener('click', () => toggleKey(L, prop));
  row.appendChild(kb);
  return row;
}

function renderKfEditor(box, L) {
  const s = state.selKf;
  if (!s || s.layerId !== L.id) return;
  const kfs = L.keyframes[s.prop];
  const k = kfs && kfs[s.index];
  if (!k) { state.selKf = null; return; }

  box.appendChild(el('div', 'sec-title', '🔑 المفتاح المحدد'));
  const ed = el('div', 'kf-editor');

  const r1 = el('div', 'prop-row');
  r1.appendChild(el('label', '', 'الخاصية'));
  r1.appendChild(el('span', '', `<b style="color:var(--warn)">${PROP_NAMES[s.prop]}</b>`));
  ed.appendChild(r1);

  const r2 = el('div', 'prop-row');
  r2.appendChild(el('label', '', 'الزمن (ث)'));
  const tInp = document.createElement('input');
  tInp.type = 'number'; tInp.dir = 'ltr'; tInp.step = .1; tInp.min = 0;
  tInp.value = k.t;
  tInp.addEventListener('change', () => {
    mutate(() => {
      k.t = Math.max(0, Math.min(state.project.duration, parseFloat(tInp.value) || 0));
      kfs.sort((a, b) => a.t - b.t);
      s.index = kfs.indexOf(k);
    });
  });
  r2.appendChild(tInp);
  ed.appendChild(r2);

  const r3 = el('div', 'prop-row');
  r3.appendChild(el('label', '', 'القيمة'));
  const vInp = document.createElement('input');
  vInp.type = 'number'; vInp.dir = 'ltr'; vInp.step = .1;
  vInp.value = k.v;
  vInp.addEventListener('change', () => {
    mutate(() => { k.v = parseFloat(vInp.value) || 0; });
  });
  r3.appendChild(vInp);
  ed.appendChild(r3);

  const r4 = el('div', 'prop-row');
  r4.appendChild(el('label', '', 'التخفيف'));
  const sel = document.createElement('select');
  sel.className = 'kf-easing';
  for (const key of EASING_KEYS) {
    const o = document.createElement('option');
    o.value = key; o.textContent = EASINGS[key].name;
    if (k.ease === key) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => mutate(() => { k.ease = sel.value; }));
  r4.appendChild(sel);
  ed.appendChild(r4);

  const r5 = el('div', 'btn-row');
  const bDel = el('button', 'mini-btn danger', '🗑 حذف المفتاح');
  bDel.addEventListener('click', () => mutate(() => {
    kfs.splice(kfs.indexOf(k), 1);
    state.selKf = null;
  }));
  r5.appendChild(bDel);
  ed.appendChild(r5);

  box.appendChild(ed);
}

// ── خصائص النص ──
function renderTextProps(box, L) {
  box.appendChild(el('div', 'sec-title', '🅣 النص'));

  const r0 = el('div', 'prop-row');
  r0.appendChild(el('label', '', 'المحتوى'));
  const ta = document.createElement('textarea');
  ta.rows = 2; ta.value = L.text; ta.dir = 'rtl';
  ta.style.resize = 'vertical';
  liveInput(ta, i => { L.text = i.value; });
  r0.appendChild(ta);
  box.appendChild(r0);

  const r1 = el('div', 'prop-2');
  box.appendChild(r1);
  r1.appendChild(numProp(L, 'fontSize', 'الحجم', 1, 8, 400));
  r1.appendChild(numProp(L, 'fontWeight', 'السماكة', 100, 100, 900));

  // الخط
  const rf = el('div', 'prop-row');
  rf.appendChild(el('label', '', 'الخط'));
  const fsel = document.createElement('select');
  for (const f of [['Cairo', 'القاهرة'], ['Tajawal', 'تجوال'], ['Changa', 'تشانجا'], ['Tahoma', 'النظام']]) {
    const o = document.createElement('option');
    o.value = f[0]; o.textContent = f[1];
    if (L.fontFamily === f[0]) o.selected = true;
    fsel.appendChild(o);
  }
  fsel.addEventListener('change', () => mutate(() => { L.fontFamily = fsel.value; }));
  rf.appendChild(fsel);
  box.appendChild(rf);

  const r2 = el('div', 'prop-2');
  box.appendChild(r2);
  r2.appendChild(numProp(L, 'lineHeight', 'تباعد الأسطر', .05, .8, 3));
  r2.appendChild(numProp(L, 'letterSpacing', 'تباعد الأحرف', .5, -5, 40));

  // المحاذاة
  const ra = el('div', 'prop-row');
  ra.appendChild(el('label', '', 'المحاذاة'));
  const asel = document.createElement('select');
  for (const a of [['right', 'يمين'], ['center', 'وسط'], ['left', 'يسار']]) {
    const o = document.createElement('option');
    o.value = a[0]; o.textContent = a[1];
    if (L.align === a[0]) o.selected = true;
    asel.appendChild(o);
  }
  asel.addEventListener('change', () => mutate(() => { L.align = asel.value; }));
  ra.appendChild(asel);
  box.appendChild(ra);

  // الألوان
  const rc = el('div', 'prop-row');
  rc.appendChild(el('label', '', 'اللون'));
  const c1 = document.createElement('input');
  c1.type = 'color'; c1.value = L.color;
  c1.addEventListener('input', () => { L.color = c1.value; renderOnce(); autosave(); });
  rc.appendChild(c1);
  const grad = document.createElement('label');
  grad.style.cssText = 'font-size:11px;color:var(--muted);display:flex;align-items:center;gap:4px;';
  const gchk = document.createElement('input');
  gchk.type = 'checkbox'; gchk.checked = L.fillType === 'gradient';
  gchk.addEventListener('change', () => mutate(() => { L.fillType = gchk.checked ? 'gradient' : 'solid'; }));
  grad.appendChild(gchk); grad.appendChild(document.createTextNode('تدرج'));
  rc.appendChild(grad);
  const c2 = document.createElement('input');
  c2.type = 'color'; c2.value = L.color2; c2.title = 'اللون الثاني للتدرج';
  c2.addEventListener('input', () => { L.color2 = c2.value; if (L.fillType !== 'gradient') L.fillType = 'gradient'; renderOnce(); autosave(); });
  rc.appendChild(c2);
  box.appendChild(rc);

  // الحدود
  const rs = el('div', 'prop-2');
  box.appendChild(rs);
  rs.appendChild(numProp(L, 'strokeWidth', 'سماكة الحد', .5, 0, 40));
  const rsc = el('div', 'prop-row');
  rsc.appendChild(el('label', '', 'لون الحد'));
  const c3 = document.createElement('input');
  c3.type = 'color'; c3.value = L.stroke;
  c3.addEventListener('input', () => { L.stroke = c3.value; renderOnce(); autosave(); });
  rsc.appendChild(c3);
  rs.appendChild(rsc);

  // كشف النص
  const rm = el('div', 'prop-row');
  rm.appendChild(el('label', '', 'نمط الكشف'));
  const msel = document.createElement('select');
  for (const m of [['normal', 'عادي'], ['type', 'آلة كاتبة'], ['letters', 'حروف متقطعة']]) {
    const o = document.createElement('option');
    o.value = m[0]; o.textContent = m[1];
    if (L.revealMode === m[0]) o.selected = true;
    msel.appendChild(o);
  }
  msel.addEventListener('change', () => mutate(() => { L.revealMode = msel.value; }));
  rm.appendChild(msel);
  box.appendChild(rm);

  const rg = el('div', 'prop-row');
  rg.appendChild(el('label', '', 'التوهج'));
  const gsl = document.createElement('input');
  gsl.type = 'range'; gsl.min = 0; gsl.max = 1; gsl.step = .05; gsl.value = L.glow;
  gsl.addEventListener('input', () => { L.glow = parseFloat(gsl.value); renderOnce(); autosave(); });
  rg.appendChild(gsl);
  box.appendChild(rg);

  const rsh = el('div', 'prop-row');
  rsh.appendChild(el('label', '', 'الظل 3D'));
  const sh = document.createElement('input');
  sh.type = 'range'; sh.min = 0; sh.max = 20; sh.step = 1; sh.value = L.shadow;
  sh.addEventListener('input', () => { L.shadow = parseFloat(sh.value); renderOnce(); autosave(); });
  rsh.appendChild(sh);
  box.appendChild(rsh);
}

// ── خصائص الشكل ──
function renderShapeProps(box, L) {
  box.appendChild(el('div', 'sec-title', '◆ الشكل'));

  const rsel = el('div', 'prop-row');
  rsel.appendChild(el('label', '', 'الشكل'));
  const ssel = document.createElement('select');
  for (const s of SHAPES) {
    const o = document.createElement('option');
    o.value = s.id; o.textContent = s.name;
    if (L.shape === s.id) o.selected = true;
    ssel.appendChild(o);
  }
  ssel.addEventListener('change', () => mutate(() => { L.shape = ssel.value; }));
  rsel.appendChild(ssel);
  box.appendChild(rsel);

  const r1 = el('div', 'prop-2');
  box.appendChild(r1);
  r1.appendChild(numProp(L, 'w', 'العرض', 1, 1, 2000));
  r1.appendChild(numProp(L, 'h', 'الارتفاع', 1, 1, 2000));
  r1.appendChild(numProp(L, 'cornerRadius', 'استدارة', 1, 0, 200));

  const rc = el('div', 'prop-row');
  rc.appendChild(el('label', '', 'التعبئة'));
  const c1 = document.createElement('input');
  c1.type = 'color'; c1.value = L.fill === 'none' ? '#6c5ce7' : L.fill;
  c1.addEventListener('input', () => { L.fill = c1.value; renderOnce(); autosave(); });
  rc.appendChild(c1);
  const noneL = document.createElement('label');
  noneL.style.cssText = 'font-size:11px;color:var(--muted);display:flex;align-items:center;gap:4px;';
  const noneChk = document.createElement('input');
  noneChk.type = 'checkbox'; noneChk.checked = L.fill === 'none';
  noneChk.addEventListener('change', () => mutate(() => { L.fill = noneChk.checked ? 'none' : '#6c5ce7'; }));
  noneL.appendChild(noneChk); noneL.appendChild(document.createTextNode('بلا'));
  rc.appendChild(noneL);
  const grad = document.createElement('label');
  grad.style.cssText = 'font-size:11px;color:var(--muted);display:flex;align-items:center;gap:4px;';
  const gchk = document.createElement('input');
  gchk.type = 'checkbox'; gchk.checked = L.fillType === 'gradient';
  gchk.addEventListener('change', () => mutate(() => { L.fillType = gchk.checked ? 'gradient' : 'solid'; }));
  grad.appendChild(gchk); grad.appendChild(document.createTextNode('تدرج'));
  rc.appendChild(grad);
  const c2 = document.createElement('input');
  c2.type = 'color'; c2.value = L.color2; c2.title = 'اللون الثاني';
  c2.addEventListener('input', () => { L.color2 = c2.value; if (L.fillType !== 'gradient') L.fillType = 'gradient'; renderOnce(); autosave(); });
  rc.appendChild(c2);
  box.appendChild(rc);

  const rs = el('div', 'prop-2');
  box.appendChild(rs);
  rs.appendChild(numProp(L, 'strokeWidth', 'سماكة الحد', .5, 0, 100));
  const rsc = el('div', 'prop-row');
  rsc.appendChild(el('label', '', 'لون الحد'));
  const c3 = document.createElement('input');
  c3.type = 'color'; c3.value = L.stroke === 'none' ? '#ffffff' : L.stroke;
  c3.addEventListener('input', () => { L.stroke = c3.value; renderOnce(); autosave(); });
  rsc.appendChild(c3);
  rs.appendChild(rsc);

  const rg = el('div', 'prop-row');
  rg.appendChild(el('label', '', 'التوهج'));
  const gsl = document.createElement('input');
  gsl.type = 'range'; gsl.min = 0; gsl.max = 1; gsl.step = .05; gsl.value = L.glow;
  gsl.addEventListener('input', () => { L.glow = parseFloat(gsl.value); renderOnce(); autosave(); });
  rg.appendChild(gsl);
  box.appendChild(rg);
}

// ── خصائص اللون الصلب ──
function renderSolidProps(box, L) {
  box.appendChild(el('div', 'sec-title', '▮ اللون الصلب'));
  const r1 = el('div', 'prop-2');
  box.appendChild(r1);
  r1.appendChild(numProp(L, 'w', 'العرض', 1, 1, 4000));
  r1.appendChild(numProp(L, 'h', 'الارتفاع', 1, 1, 4000));

  const rc = el('div', 'prop-row');
  rc.appendChild(el('label', '', 'اللون'));
  const c1 = document.createElement('input');
  c1.type = 'color'; c1.value = L.fill;
  c1.addEventListener('input', () => { L.fill = c1.value; renderOnce(); autosave(); });
  rc.appendChild(c1);
  const grad = document.createElement('label');
  grad.style.cssText = 'font-size:11px;color:var(--muted);display:flex;align-items:center;gap:4px;';
  const gchk = document.createElement('input');
  gchk.type = 'checkbox'; gchk.checked = L.fillType === 'gradient';
  gchk.addEventListener('change', () => mutate(() => { L.fillType = gchk.checked ? 'gradient' : 'solid'; }));
  grad.appendChild(gchk); grad.appendChild(document.createTextNode('تدرج'));
  rc.appendChild(grad);
  const c2 = document.createElement('input');
  c2.type = 'color'; c2.value = L.color2;
  c2.addEventListener('input', () => { L.color2 = c2.value; if (L.fillType !== 'gradient') L.fillType = 'gradient'; renderOnce(); autosave(); });
  rc.appendChild(c2);
  box.appendChild(rc);
}

// ── خصائص الصورة ──
function renderImageProps(box, L) {
  box.appendChild(el('div', 'sec-title', '🖼 الصورة'));
  const r1 = el('div', 'prop-2');
  box.appendChild(r1);
  r1.appendChild(numProp(L, 'w', 'العرض', 1, 1, 4000));
  r1.appendChild(numProp(L, 'h', 'الارتفاع', 1, 1, 4000));

  const rf = el('div', 'prop-row');
  rf.appendChild(el('label', '', 'الملاءمة'));
  const fsel = document.createElement('select');
  for (const f of [['cover', 'تغطية (قصّ)'], ['contain', 'احتواء (كامل)']]) {
    const o = document.createElement('option');
    o.value = f[0]; o.textContent = f[1];
    if (L.fit === f[0]) o.selected = true;
    fsel.appendChild(o);
  }
  fsel.addEventListener('change', () => mutate(() => { L.fit = fsel.value; }));
  rf.appendChild(fsel);
  box.appendChild(rf);

  const rbtn = el('div', 'btn-row');
  const bCh = el('button', 'mini-btn', '🔁 استبدال الصورة');
  bCh.addEventListener('click', () => document.getElementById('imageFile').click());
  rbtn.appendChild(bCh);
  box.appendChild(rbtn);
}

/** صف خاصية رقمية داخل شبكة عمودين */
function numProp(L, prop, label, step, min, max, isSelect) {
  const row = el('div', 'prop-row');
  row.appendChild(el('label', '', label));
  const inp = document.createElement('input');
  inp.type = 'number'; inp.dir = 'ltr'; inp.step = step;
  if (min !== undefined && min !== null) inp.min = min;
  if (max !== undefined && max !== null) inp.max = max;
  inp.value = L[prop];
  liveInput(inp, i => {
    let v = parseFloat(i.value);
    if (isNaN(v)) return;
    if (min !== undefined && min !== null) v = Math.max(min, v);
    if (max !== undefined && max !== null) v = Math.min(max, v);
    L[prop] = v;
  });
  row.appendChild(inp);
  return row;
}

// ═══════════════════════════════════════════════════════
// الأشكال
// ═══════════════════════════════════════════════════════
export function renderShapes() {
  const grid = document.getElementById('shapeGrid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const s of SHAPES) {
    const card = el('div', 'shape-card');
    card.title = `إضافة ${s.name}`;
    const cv = document.createElement('canvas');
    cv.width = 104; cv.height = 104;
    const ctx = cv.getContext('2d');
    const d = shapeDefaults(s.id);
    ctx.translate(52, 52);
    ctx.scale(.42, .42);
    ctx.beginPath();
    s.draw(ctx, 120, 120, { cornerRadius: 14 });
    if (d.fill !== 'none') { ctx.fillStyle = d.fill; ctx.fill(); }
    if (d.stroke && d.stroke !== 'none' && d.strokeWidth > 0) {
      ctx.strokeStyle = d.stroke; ctx.lineWidth = d.strokeWidth / 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.stroke();
    }
    card.appendChild(cv);
    card.appendChild(el('span', '', s.name));
    card.addEventListener('click', () => {
      mutate(() => {
        const L = createShapeLayer(s.id, state.project);
        state.project.layers.unshift(L);
        state.selectedLayerId = L.id;
      });
    });
    grid.appendChild(card);
  }
}

// ═══════════════════════════════════════════════════════
// التأثيرات
// ═══════════════════════════════════════════════════════
export function renderEffects() {
  const box = document.getElementById('effectsList');
  if (!box) return;
  box.innerHTML = '';
  for (const cat of FX_CATS) {
    box.appendChild(el('div', 'fx-group-title', { 'دخول': '🚀 دخول', 'نصوص': '🔤 نصوص', 'تأكيد': '🎯 تأكيد وانتباه', 'خروج': '🌫 خروج' }[cat] || cat));
    for (const p of PRESETS.filter(x => x.cat === cat)) {
      const item = el('button', 'fx-item');
      item.appendChild(el('span', 'fx-ico', p.icon));
      const txt = el('span', '', `<span class="fx-name">${esc(p.name)}</span><span class="fx-desc">${esc(p.desc)}</span>`);
      item.appendChild(txt);
      item.addEventListener('click', () => applyFxFn(p.id));
      box.appendChild(item);
    }
  }
}

// ═══════════════════════════════════════════════════════
// إعدادات المشروع
// ═══════════════════════════════════════════════════════
export function renderProject() {
  const box = document.getElementById('projBody');
  if (!box) return;
  box.innerHTML = '';
  const P = state.project;

  box.appendChild(el('div', 'sec-title', '🎬 إعدادات المشروع'));

  const rn = el('div', 'prop-row');
  rn.appendChild(el('label', '', 'الاسم'));
  const nameInp = document.createElement('input');
  nameInp.type = 'text'; nameInp.value = P.name;
  liveInput(nameInp, i => { P.name = i.value; document.getElementById('projectName').value = i.value; });
  nameInp.addEventListener('keydown', e => { if (e.key === 'Enter') nameInp.blur(); e.stopPropagation(); });
  rn.appendChild(nameInp);
  box.appendChild(rn);

  const rres = el('div', 'prop-row');
  rres.appendChild(el('label', '', 'الأبعاد'));
  const resSel = document.createElement('select');
  for (const r of [[1280, 720, '1280×720 (YouTube)'], [1920, 1080, '1920×1080 (Full HD)'], [1080, 1080, '1080×1080 (مربع)'], [1080, 1920, '1080×1920 (ستوري)']]) {
    const o = document.createElement('option');
    o.value = `${r[0]}x${r[1]}`; o.textContent = r[2];
    if (P.w === r[0] && P.h === r[1]) o.selected = true;
    resSel.appendChild(o);
  }
  resSel.addEventListener('change', () => mutate(() => {
    const [w, h] = resSel.value.split('x').map(Number);
    P.w = w; P.h = h;
  }));
  rres.appendChild(resSel);
  box.appendChild(rres);

  const rfp = el('div', 'prop-row');
  rfp.appendChild(el('label', '', 'الإطارات/ث'));
  const fpsSel = document.createElement('select');
  for (const f of [24, 25, 30, 60]) {
    const o = document.createElement('option');
    o.value = f; o.textContent = f + ' fps';
    if (P.fps === f) o.selected = true;
    fpsSel.appendChild(o);
  }
  fpsSel.addEventListener('change', () => mutate(() => { P.fps = parseInt(fpsSel.value); }));
  rfp.appendChild(fpsSel);
  box.appendChild(rfp);

  const rd = el('div', 'prop-row');
  rd.appendChild(el('label', '', 'المدة (ث)'));
  const durInp = document.createElement('input');
  durInp.type = 'number'; durInp.dir = 'ltr'; durInp.min = 1; durInp.max = 300; durInp.step = 1;
  durInp.value = P.duration;
  durInp.addEventListener('change', () => mutate(() => {
    P.duration = Math.max(1, Math.min(300, parseFloat(durInp.value) || 10));
    state.time = Math.min(state.time, P.duration);
  }));
  rd.appendChild(durInp);
  box.appendChild(rd);

  const rb = el('div', 'prop-row');
  rb.appendChild(el('label', '', 'الخلفية'));
  const bgInp = document.createElement('input');
  bgInp.type = 'color'; bgInp.value = P.background;
  bgInp.addEventListener('input', () => { P.background = bgInp.value; renderOnce(); autosave(); });
  rb.appendChild(bgInp);
  box.appendChild(rb);

  const rcl = el('div', 'btn-row');
  const bClear = el('button', 'mini-btn danger', '🗑 مسح كل الطبقات');
  bClear.addEventListener('click', () => {
    if (confirm('سيتم حذف كل الطبقات نهائياً. متأكد؟')) mutate(() => { P.layers = []; state.selectedLayerId = null; });
  });
  rcl.appendChild(bClear);
  box.appendChild(rcl);

  box.appendChild(el('div', 'sec-title', '⌨ اختصارات'));
  box.appendChild(el('p', 'hint',
    'مسافة: تشغيل/إيقاف · Delete: حذف الطبقة · Ctrl+Z: تراجع · Ctrl+D: نسخ الطبقة · الأسهم: تحريك الطبقة · Home/End: بداية/نهاية المدة'));
}
