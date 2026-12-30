// ═══════════════════════════════════════════════════════
// The best Effect — الملف الرئيسي
// ═══════════════════════════════════════════════════════
import {
  state, setProject, pushHistory, notifyChange, onChange, autosave,
  loadSavedProject, getSelectedLayer, mutate, undo, redo, deleteLayer, duplicateLayer,
  createTextLayer, createShapeLayer, createSolidLayer, createImageLayer,
} from './state.js';
import { renderTimeline, updatePlayhead, fmtTime, addAllKeys } from './timeline.js';
import { initStage, renderOnce, fitStage, setZoom } from './stage.js';
import {
  renderLayers, renderProps, renderShapes, renderEffects, renderProject, setEffectApplier,
} from './panels.js';
import { initLessons, toggleLessons } from './lessons.js';
import { buildTemplate, TEMPLATES } from './templates.js';
import { getPreset } from './presets.js';
import { exportPNG, exportWebM, exportJSON, importJSONFile } from './export.js';

const $ = id => document.getElementById(id);

// ── تنبيهات ──
let toastTimer = null;
function toast(text, err = false) {
  const t = $('toast');
  t.textContent = text;
  t.classList.toggle('err', err);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

// ── تحديث كل الواجهة ──
function refreshAll() {
  renderLayers();
  renderProps();
  renderTimeline();
  renderProject();
  renderOnce();
  updatePlayhead();
  $('timeDur').textContent = fmtTime(state.project.duration);
  $('stageHint').classList.toggle('hidden', state.project.layers.length > 0);
  fitStage();
}

onChange(refreshAll);

// ── التشغيل ──
function setPlaying(v) {
  state.playing = v;
  $('btnPlay').style.boxShadow = v ? '0 0 0 2px #00d2ff inset' : 'none';
}

function togglePlay() {
  if (!state.project.layers.length) { toast('أضف عناصر أولاً ثم شغّل المشهد', true); return; }
  if (state.playing) { setPlaying(false); }
  else {
    if (state.time >= state.project.duration - 1e-3) state.time = 0;
    setPlaying(true);
  }
}

// ── حلقة الرسم ──
let last = performance.now();
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000);
  last = now;
  if (state.playing) {
    state.time += dt;
    if (state.time >= state.project.duration) {
      if (state.loop) state.time = state.time % state.project.duration;
      else { state.time = state.project.duration; setPlaying(false); }
    }
    updatePlayhead();
  }
  renderOnce();
  $('timeCur').textContent = fmtTime(state.time);
  requestAnimationFrame(loop);
}

// ── التأثيرات ──
function applyPresetToSelection(id) {
  const L = getSelectedLayer();
  const p = getPreset(id);
  if (!p) return;
  if (!L) { toast('اختر طبقة من قائمة الطبقات أولاً ✨', true); return; }
  if (p.target === 'text' && L.type !== 'text') { toast('هذا التأثير مخصص للنصوص — أضف طبقة نص أولاً 🅣', true); return; }
  mutate(() => p.apply(L, state.time, state.project));
  toast(`تم تطبيق «${p.name}» عند ${fmtTime(state.time)} ✓`);
}

/** للدروس: إن لم توجد طبقة نص مناسبة، يُنشئ واحدة ثم يطبّق */
function applyPresetOrDemo(id) {
  const p = getPreset(id);
  if (!p) return;
  let L = getSelectedLayer();
  if (p.target === 'text' && (!L || L.type !== 'text')) {
    mutate(() => {
      L = createTextLayer('نص جميل');
      L.x = state.project.w / 2; L.y = state.project.h / 2;
      state.project.layers.unshift(L);
      state.selectedLayerId = L.id;
    });
  } else if (!L) {
    toast('اختر طبقة أولاً ✨', true);
    return;
  }
  mutate(() => p.apply(L, state.time, state.project));
  toast(`تم تطبيق «${p.name}» ✓`);
}

// ── تجارب الدروس ──
function experimentEasing() {
  mutate(() => {
    const P = state.project;
    P.layers = [];
    const bg = createSolidLayer(P); bg.fill = '#0b0e14'; bg.color2 = '#141a2e'; bg.fillType = 'gradient';
    P.layers.push(bg);

    const mk = (y, ease, label) => {
      const box = createShapeLayer('rect', P);
      box.w = 130; box.h = 130; box.cornerRadius = 18; box.fill = '#6c5ce7';
      box.x = -300; box.y = y;
      box.keyframes.x.push({ t: 0, v: -300, ease });
      box.keyframes.x.push({ t: 1.6, v: P.w / 2, ease: 'line' });
      box.keyframes.opacity.push({ t: 0, v: 0, ease: 'easeOutQuad' });
      box.keyframes.opacity.push({ t: .3, v: 1 });
      const lbl = createTextLayer(label);
      lbl.fontSize = 26; lbl.fontWeight = 700; lbl.color = '#8b98a9';
      lbl.x = P.w / 2; lbl.y = y - 110;
      P.layers.unshift(box, lbl);
    };
    mk(300, 'line', 'حركة خطية (ميكانيكية)');
    mk(520, 'easeOutCubic', 'تباطؤ خارج (طبيعية)');
    state.selectedLayerId = null;
  });
  state.time = 0;
  setPlaying(true);
  toast('شغّل المشهد وقارن بين الحركتين 👀');
}

function experimentKeys() {
  mutate(() => {
    const P = state.project;
    const L = createTextLayer('اسحبني بالمفاتيح ◆');
    L.fontSize = 64; L.fontWeight = 800; L.color = '#00d2ff';
    L.x = P.w / 2; L.y = P.h / 2;
    L.keyframes.x.push({ t: 0, v: -400, ease: 'line' });
    L.keyframes.x.push({ t: 2, v: P.w / 2 });
    L.keyframes.y.push({ t: 0, v: P.h / 2, ease: 'easeInOutSine' });
    L.keyframes.y.push({ t: 2, v: P.h / 2 - 120 });
    P.layers.unshift(L);
    state.selectedLayerId = L.id;
  });
  state.time = 0;
  setPlaying(true);
  toast('المفاتيح ظاهرة على الخط الزمني — اسحبها! 🔑');
}

function experimentTypewriter() {
  applyPresetOrDemo('typewriter');
}

function experimentStar() {
  mutate(() => {
    const L = createShapeLayer('star', state.project);
    L.w = 180; L.h = 180; L.fill = '#ffd32a';
    state.project.layers.unshift(L);
    state.selectedLayerId = L.id;
  });
  applyPresetOrDemo('pulse');
  toast('نجمة نابضة أُضيفت ⭐');
}

function addSolid() {
  mutate(() => {
    const L = createSolidLayer(state.project);
    state.project.layers.push(L);
    state.selectedLayerId = L.id;
  });
  toast('أُضيفت طبقة لون صلب في أسفل المشهد ▮');
}

// ── القوالب ──
function loadTemplate(id) {
  if (state.project.layers.length && !confirm('سيتم استبدال المشروع الحالي بالقالب. متابعة؟')) return;
  pushHistory();
  setProject(buildTemplate(id));
  notifyChange();
  toast('تم تحميل القالب — شغّله وشاهد الحركة 🎬');
}

// ── التهيئة ──
function init() {
  const canvas = $('stage');
  const wrap = $('stageWrap');

  // المشروع: المحفوظ أو قالب البداية
  const saved = loadSavedProject();
  setProject(saved || buildTemplate('intro'));
  pushHistory();

  initStage(canvas, wrap);
  setEffectApplier(applyPresetToSelection);
  initLessons(app);

  buildTemplateOptions();
  bindTopbar();
  bindTransport();
  bindSidebar();
  bindKeyboard();
  bindGlobalEvents();

  refreshAll();
  setPlaying(false);

  // تحميل الخطوط ثم إعادة الرسم
  const loads = [];
  for (const w of [400, 500, 700, 800, 900]) {
    loads.push(document.fonts.load(`${w} 40px Cairo`));
    loads.push(document.fonts.load(`${w} 40px Tajawal`));
    loads.push(document.fonts.load(`${w} 40px Changa`));
  }
  Promise.allSettled(loads).then(() => renderOnce());
  document.fonts.ready.then(() => renderOnce());

  requestAnimationFrame(loop);
  rotateTips();
}

// ── شريط الأدوات ──
function bindTopbar() {
  $('projectName').value = state.project.name;
  $('projectName').addEventListener('input', e => {
    state.project.name = e.target.value;
    autosave();
  });

  $('btnUndo').addEventListener('click', undo);
  $('btnRedo').addEventListener('click', redo);

  $('btnSnap').addEventListener('click', () => {
    state.snap = !state.snap;
    $('btnSnap').classList.toggle('on', state.snap);
    $('btnTlSnap').classList.toggle('on', state.snap);
  });
  $('btnGrid').addEventListener('click', () => {
    state.showGrid = !state.showGrid;
    $('btnGrid').classList.toggle('on', state.showGrid);
    renderOnce();
  });
  $('btnSafe').addEventListener('click', () => {
    state.showSafe = !state.showSafe;
    $('btnSafe').classList.toggle('on', state.showSafe);
    renderOnce();
  });

  $('btnZoomIn').addEventListener('click', () => setZoom(state.zoom * 1.25));
  $('btnZoomOut').addEventListener('click', () => setZoom(state.zoom / 1.25));
  $('btnZoomFit').addEventListener('click', () => { state.zoom = 1; fitStage(); });

  $('btnLessons').addEventListener('click', toggleLessons);
  $('btnNew').addEventListener('click', () => {
    if (confirm('بدء مشروع جديد فارغ؟ سيتم استبدال المشروع الحالي.')) loadTemplate('empty');
  });
  $('btnImport').addEventListener('click', () => $('importFile').click());

  $('btnExport').addEventListener('click', e => {
    e.stopPropagation();
    $('exportMenu').classList.toggle('hidden');
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.tb-wrap')) $('exportMenu').classList.add('hidden');
  });
  $('expPNG').addEventListener('click', () => { $('exportMenu').classList.add('hidden'); exportPNG(); });
  $('expWebM').addEventListener('click', () => { $('exportMenu').classList.add('hidden'); exportWebM(); });
  $('expJSON').addEventListener('click', () => { $('exportMenu').classList.add('hidden'); exportJSON(); });

  $('btnHintLessons').addEventListener('click', toggleLessons);
}

function buildTemplateOptions() {
  const sel = $('templateSelect');
  for (const t of TEMPLATES) {
    const o = document.createElement('option');
    o.value = t.id; o.textContent = t.name;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => {
    if (sel.value) loadTemplate(sel.value);
    sel.value = '';
  });
}

// ── التشغيل ──
function bindTransport() {
  $('btnPlay').addEventListener('click', togglePlay);
  $('btnPause').addEventListener('click', () => setPlaying(false));
  $('btnStop').addEventListener('click', () => { setPlaying(false); state.time = 0; updatePlayhead(); });
  $('btnLoop').addEventListener('click', () => {
    state.loop = !state.loop;
    $('btnLoop').classList.toggle('on', state.loop);
  });

  $('btnAddAllKeys').addEventListener('click', () => {
    const L = getSelectedLayer();
    if (!L) { toast('اختر طبقة أولاً ✨', true); return; }
    mutate(() => addAllKeys(L.id));
    toast('أُضيفت مفاتيح لكل الخصائص عند المؤشر ◆');
  });
  $('btnTlSnap').addEventListener('click', () => {
    state.snap = !state.snap;
    $('btnTlSnap').classList.toggle('on', state.snap);
    $('btnSnap').classList.toggle('on', state.snap);
  });
  $('btnTlZoomIn').addEventListener('click', () => {
    state.pxPerSec = Math.min(400, state.pxPerSec * 1.3);
    renderTimeline();
  });
  $('btnTlZoomOut').addEventListener('click', () => {
    state.pxPerSec = Math.max(15, state.pxPerSec / 1.3);
    renderTimeline();
  });
}

// ── اللوحة الجانبية ──
function bindSidebar() {
  document.querySelectorAll('.side-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.side-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.side-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      $('tab-' + tab.dataset.tab).classList.add('active');
    });
  });

  $('addText').addEventListener('click', () => {
    mutate(() => {
      const L = createTextLayer('نص جديد');
      L.x = state.project.w / 2; L.y = state.project.h / 2;
      state.project.layers.unshift(L);
      state.selectedLayerId = L.id;
    });
  });
  $('addShape').addEventListener('click', () => {
    document.querySelector('.side-tab[data-tab="shapes"]').click();
  });
  $('addSolid').addEventListener('click', addSolid);
  $('addImage').addEventListener('click', () => $('imageFile').click());
}

// ── لوحة المفاتيح ──
function bindKeyboard() {
  let nudgeTimer = null;
  window.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = ['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable;

    if (e.code === 'Space' && !typing) { e.preventDefault(); togglePlay(); return; }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault(); e.shiftKey ? redo() : undo(); return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      const L = getSelectedLayer(); if (L) mutate(() => duplicateLayer(L.id)); return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); exportJSON(); return; }

    if (typing) return;

    const L = getSelectedLayer();
    if ((e.key === 'Delete' || e.key === 'Backspace') && L) {
      e.preventDefault(); mutate(() => deleteLayer(L.id)); return;
    }
    if (e.key.startsWith('Arrow') && L && !L.locked) {
      e.preventDefault();
      if (!nudgeTimer) pushHistory();
      clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(() => { nudgeTimer = null; }, 900);
      const d = e.shiftKey ? 12 : 2;
      if (e.key === 'ArrowLeft') L.x -= d;
      if (e.key === 'ArrowRight') L.x += d;
      if (e.key === 'ArrowUp') L.y -= d;
      if (e.key === 'ArrowDown') L.y += d;
      renderOnce();
      return;
    }
    if (e.key === 'Home') { state.time = 0; updatePlayhead(); }
    if (e.key === 'End') { state.time = state.project.duration; updatePlayhead(); }
  });
}

// ── أحداث عامة ──
function bindGlobalEvents() {
  window.addEventListener('tbe:toast', e => toast(e.detail.text, e.detail.err));
  window.addEventListener('tbe:export', e => {
    const { active, progress } = e.detail;
    $('btnExport').disabled = active;
    $('expWebM').disabled = active;
    const s = $('saveState');
    if (active) { s.textContent = `تصدير ${Math.round(progress * 100)}%`; s.style.color = 'var(--accent2)'; }
    else { s.textContent = 'تم الحفظ ✓'; s.style.color = 'var(--ok)'; }
  });

  $('imageFile').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result;
      const im = new Image();
      im.onload = () => {
        mutate(() => {
          const L = createImageLayer(src, state.project);
          const maxW = state.project.w * .6;
          const ar = im.naturalWidth / im.naturalHeight || 1;
          L.w = maxW; L.h = maxW / ar;
          state.project.layers.unshift(L);
          state.selectedLayerId = L.id;
        });
      };
      im.src = src;
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  });

  $('importFile').addEventListener('change', e => {
    const f = e.target.files[0];
    if (f) importJSONFile(f);
    e.target.value = '';
  });

  window.addEventListener('tbe:img', renderOnce);

  // لقطة سجل قبل أول تفاعل مع منتقيات اللون والمنزلقات
  document.addEventListener('pointerdown', e => {
    const t = e.target;
    if (t && t.matches && t.matches('input[type=color],input[type=range]') && !t._h) {
      pushHistory();
      t._h = true;
    }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t && t.matches && t.matches('input[type=color],input[type=range]')) t._h = false;
  });
}

// ── نصائح دوّارة ──
const TIPS = [
  '💡 التخفيف (Easing) هو سرّ الحركة الطبيعية — جرّب «تباطؤ خارج»',
  '🎬 الحركات المتتابعة (Stagger) تجعل المشهد احترافياً',
  '⌨️ اضغط ◆ عند مؤشر التشغيل لإضافة مفتاح لأي خاصية',
  '🖱 اسحب الطبقة على المسرح لتحريكها مباشرة',
  '🔑 انقر على ماس المفتاح لتغيير التخفيف من «المفتاح المحدد»',
  '🎨 لا تستخدم أكثر من لونين رئيسيين في المشهد',
  '📐 أبقِ النصوص المهمة داخل هوامش الأمان 5%',
  '⏱ الحركات القصيرة ٠٫٣–٠٫٦ ث — الطويلة للراحة فقط',
  '🧲 فعّل المحاذاة 🧲 لتلتصق المفاتيح بحدود الإطارات',
  '📚 تبويب «الدروس» يعلّمك المبادئ خطوة بخطوة',
];
let tipIdx = 0;
function rotateTips() {
  const el = $('tipText');
  setInterval(() => {
    el.textContent = TIPS[tipIdx % TIPS.length];
    tipIdx++;
  }, 9000);
  el.textContent = TIPS[0];
}

// ── واجهة الدروس (App API) ──
const app = {
  loadTemplate,
  applyPresetOrDemo,
  addSolid,
  experimentEasing,
  experimentKeys,
  experimentTypewriter,
  experimentStar,
  exportWebM,
  toast,
};

init();
