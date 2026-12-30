// ═══════════════════════════════════════════════════════
// الخط الزمني — مساطر، ممرات خصائص، مفاتيح حركة قابلة للسحب
// ═══════════════════════════════════════════════════════
import { state, layerColor, kfAt, pushHistory, notifyChange } from './state.js';
import { PROPS, PROP_NAMES, PROP_COLORS } from './renderer.js';

const NAME_W = 172;
const collapsed = {};   // layerId -> true/false

export function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function renderTimeline() {
  const inner = document.getElementById('tlInner');
  if (!inner) return;
  const scroll = document.getElementById('tlScroll');
  const sl = scroll.scrollLeft;
  const P = state.project;
  const trackW = Math.max(P.duration * state.pxPerSec + 60, 100);

  let html = '';

  // ── المسطر ──
  html += `<div class="tl-row ruler"><div class="tl-name"><span>المدة: ${fmtTime(P.duration)}</span></div>`;
  html += `<div class="tl-track" style="width:${trackW}px"><div id="tlRuler">${ticksHTML(P.duration, state.pxPerSec)}</div></div></div>`;

  // ── الطبقات ──
  if (!P.layers.length) {
    html += `<div class="tl-empty">لا توجد طبقات بعد — أضف نصاً أو شكلاً من اللوحة الجانبية 👇</div>`;
  }

  P.layers.forEach((L, idx) => {
    const sel = L.id === state.selectedLayerId;
    html += `<div class="tl-row${sel ? ' sel-row' : ''}" data-id="${L.id}">`;
    html += `<div class="tl-name" data-id="${L.id}" title="${esc(L.name)}">
      <span class="dot" style="background:${layerColor(idx)}"></span>
      <span class="nm">${esc(L.name)}</span>
      <button class="tl-kf" data-id="${L.id}" title="إضافة مفتاح لكل الخصائص عند مؤشر التشغيل">◆</button>
      <button class="tl-col" data-id="${L.id}" title="طي/فتح ممرات المفاتيح">${collapsed[L.id] ? '▸' : '▾'}</button>
    </div>`;
    html += `<div class="tl-track" style="width:${trackW}px"><div class="tl-lanes">`;
    if (!collapsed[L.id]) {
      for (const prop of PROPS) {
        html += `<div class="tl-lane" data-prop="${prop}" title="${PROP_NAMES[prop]}">`;
        for (const k of L.keyframes[prop] || []) {
          const isSel = sel && state.selKf && state.selKf.prop === prop && state.selKf.layerId === L.id;
          html += `<span class="kf${isSel ? ' sel' : ''}" data-id="${L.id}" data-prop="${prop}" data-t="${k.t}"
            style="left:${k.t * state.pxPerSec}px;--kc:${PROP_COLORS[prop]}"
            title="${PROP_NAMES[prop]} · ${k.t.toFixed(2)}ث · ${k.v}"></span>`;
        }
        html += `</div>`;
      }
    }
    html += `</div></div></div>`;
  });

  inner.style.width = NAME_W + trackW + 'px';
  inner.innerHTML = html;

  // ── مؤشر التشغيل ──
  const ph = document.createElement('div');
  ph.id = 'tlPlayhead';
  inner.appendChild(ph);

  bindEvents(inner);
  updatePlayhead();
  scroll.scrollLeft = sl;
}

function ticksHTML(duration, pxPerSec) {
  const steps = [0.1, 0.2, 0.5, 1, 2, 5, 10, 30];
  let step = steps[steps.length - 1];
  for (const s of steps) { if (s * pxPerSec >= 72) { step = s; break; } }
  let html = '';
  for (let t = 0; t <= duration + 1e-6; t += step) {
    const major = Math.abs(t - Math.round(t)) < 1e-6;
    html += `<div class="tick${major ? ' major' : ''}" style="left:${t * pxPerSec}px"><span>${fmtTime(t)}</span></div>`;
  }
  return html;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ── أحداث ──
function bindEvents(inner) {
  // طلب زمن من المسطر
  const ruler = inner.querySelector('#tlRuler');
  if (ruler) {
    ruler.addEventListener('pointerdown', e => {
      e.preventDefault();
      const move = ev => seekFromEvent(ruler, ev);
      move(e);
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }

  // نقر اسم الطبقة = تحديد
  inner.querySelectorAll('.tl-name[data-id]').forEach(el => {
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      state.selectedLayerId = el.dataset.id;
      state.selKf = null;
      notifyChange();
    });
  });

  // زر مفتاح الكل
  inner.querySelectorAll('.tl-kf').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      addAllKeys(btn.dataset.id);
    });
  });

  // طي/فتح
  inner.querySelectorAll('.tl-col').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      e.stopPropagation();
      const id = btn.dataset.id;
      collapsed[id] = !collapsed[id];
      notifyChange();
    });
  });

  // سحب المفاتيح + التحديد
  inner.querySelectorAll('.kf').forEach(el => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      const id = el.dataset.id, prop = el.dataset.prop;
      const L = state.project.layers.find(l => l.id === id);
      if (!L) return;
      const kfs = L.keyframes[prop];
      const k = kfs.find(k => Math.abs(k.t - parseFloat(el.dataset.t)) < 1e-4);
      if (!k) return;

      state.selectedLayerId = id;
      const idx = kfs.indexOf(k);
      state.selKf = { layerId: id, prop, index: idx };

      pushHistory();
      const startX = e.clientX;
      const startT = k.t;
      let moved = false;

      const move = ev => {
        const dt = (ev.clientX - startX) / state.pxPerSec;
        let nt = Math.max(0, Math.min(state.project.duration, startT + dt));
        if (state.snap) nt = Math.round(nt * state.project.fps) / state.project.fps;
        nt = Math.round(nt * 1000) / 1000;
        if (nt !== k.t) {
          k.t = nt;
          el.dataset.t = nt;
          el.style.left = nt * state.pxPerSec + 'px';
          moved = true;
        }
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        kfs.sort((a, b) => a.t - b.t);
        state.selKf.index = kfs.indexOf(k);
        if (moved) notifyChange();
        else notifyChange();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  });
}

function seekFromEvent(ruler, e) {
  const rect = ruler.getBoundingClientRect();
  let t = (e.clientX - rect.left) / state.pxPerSec;
  t = Math.max(0, Math.min(state.project.duration, t));
  state.time = Math.round(t * 1000) / 1000;
  updatePlayhead();
}

export function updatePlayhead() {
  const ph = document.getElementById('tlPlayhead');
  if (ph) ph.style.left = NAME_W + state.time * state.pxPerSec + 'px';
  const lbl = document.getElementById('tlTime');
  if (lbl) {
    const f = Math.round(state.time * state.project.fps);
    lbl.textContent = `${fmtTime(state.time)} · f${f}`;
  }
}

/** مفتاح عند مؤشر التشغيل لخاصية: إضافة أو حذف */
export function toggleKey(layer, prop) {
  const t = Math.round(state.time * 1000) / 1000;
  const i = kfAt(layer, prop, t);
  if (i >= 0) layer.keyframes[prop].splice(i, 1);
  else layer.keyframes[prop].push({ t, v: layer[prop], ease: 'easeOutCubic' });
  layer.keyframes[prop].sort((a, b) => a.t - b.t);
  state.selKf = null;
  notifyChange();
}

/** مفاتيح لكل الخصائص عند مؤشر التشغيل */
export function addAllKeys(layerId) {
  const L = state.project.layers.find(l => l.id === layerId);
  if (!L) return;
  const t = Math.round(state.time * 1000) / 1000;
  for (const prop of PROPS) {
    const i = kfAt(L, prop, t);
    if (i >= 0) L.keyframes[prop].splice(i, 1);
    else L.keyframes[prop].push({ t, v: L[prop], ease: 'easeOutCubic' });
    L.keyframes[prop].sort((a, b) => a.t - b.t);
  }
  state.selectedLayerId = layerId;
  state.selKf = null;
  notifyChange();
}

/** تحريك مفتاح محدد بمقدار إطار */
export function nudgeSelectedKeyframe(frames) {
  const s = state.selKf;
  if (!s) return;
  const L = state.project.layers.find(l => l.id === s.layerId);
  if (!L) return;
  const k = L.keyframes[s.prop][s.index];
  if (!k) return;
  const dt = frames / state.project.fps;
  k.t = Math.max(0, Math.min(state.project.duration, Math.round((k.t + dt) * 1000) / 1000));
  L.keyframes[s.prop].sort((a, b) => a.t - b.t);
  s.index = L.keyframes[s.prop].indexOf(k);
  notifyChange();
}
