// Motion Pro — نسخة الويب التجريبية.
// نفس نموذج البيانات والتخفيف والتأثيرات والقوالب في تطبيق الأندرويد.

/* ───────────── أدوات عامة ───────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clone = (o) => JSON.parse(JSON.stringify(o));
const KEY = 'mp-projects-v1';
const COLORS = ['#7C3AED', '#3B82F6', '#22D3EE', '#FFFFFF', '#F59E0B', '#F43F5E'];
const C = { PURPLE: '#7C3AED', BLUE: '#3B82F6', CYAN: '#22D3EE', WHITE: '#EDEBFF' };
const SHAPES = [['rect', 'مربع'], ['circle', 'دائرة'], ['triangle', 'مثلث'], ['star', 'نجمة'], ['ring', 'حلقة'], ['line', 'خط']];
const shapeName = (id) => (SHAPES.find((s) => s[0] === id) || [0, 'شكل'])[1];
const PRESETS_IN = [['fade', 'ظهور تدريجي'], ['slideUp', 'صعود'], ['zoom', 'تكبير'], ['pop', 'نطّة']];
const PRESETS_LOOP = [['float', 'طفو'], ['pulse', 'نبض'], ['spin', 'دوران'], ['shake', 'اهتزاز']];
const EASINGS = [['linear', 'خطي'], ['easeIn', 'تسارع'], ['easeOut', 'تباطؤ'], ['easeInOut', 'تنعيم']];

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.remove('show'), 2200);
}
const fmt = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`;
};

/* ───────────── التخفيف والقيم (نفس منطق valueAt في Kotlin) ───────────── */
function ease(name, t) {
  switch (name) {
    case 'easeIn': return t * t;
    case 'easeOut': return 1 - (1 - t) * (1 - t);
    case 'easeInOut': return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    default: return t;
  }
}
function valueAt(kfs, t, def) {
  if (!kfs.length) return def;
  const s = [...kfs].sort((a, b) => a.timeMs - b.timeMs);
  if (t <= s[0].timeMs) return s[0].value;
  if (t >= s[s.length - 1].timeMs) return s[s.length - 1].value;
  const a = s.filter((k) => k.timeMs <= t).pop();
  const b = s.find((k) => k.timeMs > t);
  const raw = (t - a.timeMs) / (b.timeMs - a.timeMs);
  return a.value + (b.value - a.value) * ease(b.easing, raw);
}
function stateAt(l, t) {
  const p = (name, def) => valueAt(l.keyframes.filter((k) => k.property === name), t, def);
  return {
    x: p('x', l.x), y: p('y', l.y), scale: p('scale', l.scale),
    rotation: p('rotation', l.rotation), opacity: Math.min(1, Math.max(0, p('opacity', l.opacity))),
  };
}
function halfExt(p, l, s) {
  if (l.type === 'text') {
    const w = (l.text || ' ').length * l.fontSize * 0.6;
    return [(w / 2 / p.width) * s, ((l.fontSize * 1.2) / 2 / p.height) * s];
  }
  return [(120 / p.width) * s, (120 / p.height) * s];
}
function hitTest(p, t, nx, ny) {
  const cand = p.layers
    .filter((l) => t >= l.startMs && t < l.endMs && !(l.type === 'shape' && l.shape === 'fill'))
    .sort((a, b) => b.zIndex - a.zIndex);
  for (const l of cand) {
    const st = stateAt(l, t);
    const [hw, hh] = halfExt(p, l, st.scale);
    if (Math.abs(nx - st.x) <= hw && Math.abs(ny - st.y) <= hh) return l.id;
  }
  return null;
}

/* ───────────── الحركات الجاهزة (نفس presets في Kotlin) ───────────── */
const kf = (timeMs, property, value, easing = 'linear') => ({ timeMs, property, value, easing });
function loopK(prop, base, amp, period, s, e) {
  const out = [];
  let t = s;
  let up = true;
  while (t < e) {
    out.push(kf(t, prop, up ? base + amp : base - amp, 'easeInOut'));
    up = !up;
    t += period;
  }
  out.push(kf(e, prop, base, 'easeInOut'));
  return out;
}
function applyPreset(l, key) {
  const s = l.startMs, e = l.endMs;
  const b = { x: l.x, y: l.y, scale: l.scale, rotation: l.rotation };
  const d = Math.max(100, Math.min(600, (e - s) / 2));
  let k;
  switch (key) {
    case 'fade': k = [kf(s, 'opacity', 0, 'easeOut'), kf(s + d, 'opacity', l.opacity)]; break;
    case 'slideUp': k = [kf(s, 'y', b.y + 0.15, 'easeOut'), kf(s + d, 'y', b.y)]; break;
    case 'zoom': k = [kf(s, 'scale', 0, 'easeOut'), kf(s + d, 'scale', b.scale)]; break;
    case 'pop': k = [kf(s, 'scale', 0.3, 'easeOut'), kf(s + d / 2, 'scale', b.scale * 1.15, 'easeInOut'), kf(s + d, 'scale', b.scale, 'easeInOut')]; break;
    case 'float': k = loopK('y', b.y, 0.02, 1600, s, e); break;
    case 'pulse': k = loopK('scale', b.scale, b.scale * 0.08, 800, s, e); break;
    case 'spin': k = [kf(s, 'rotation', b.rotation), kf(e, 'rotation', b.rotation + 360)]; break;
    case 'shake': k = loopK('rotation', b.rotation, 6, 150, s, e); break;
    default: return l;
  }
  const props = new Set(k.map((x) => x.property));
  return { ...l, keyframes: [...l.keyframes.filter((x) => !props.has(x.property)), ...k] };
}

/* ───────────── بناء الطبقات والمشاريع ───────────── */
function makeLayer(type, name, start, end, z, fields) {
  return { id: uid(), type, name, startMs: start, endMs: end, zIndex: z, x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1, keyframes: [], color: C.PURPLE, ...fields };
}
function textLayer(text, s, e, y, size, color, z, anim) {
  const l = makeLayer('text', text.slice(0, 14), s, e, z, { text, y, fontSize: size, color });
  return anim ? applyPreset(l, anim) : l;
}
function shapeLayer(shape, s, e, x, y, scale, color, z, anim) {
  const l = makeLayer('shape', shapeName(shape), s, e, z, { shape, x, y, scale, color });
  return anim ? applyPreset(l, anim) : l;
}
function newProject(name = 'مشروع جديد', w = 1080, h = 1920, dur = 10000, layers = [], background = '#07091A') {
  return { id: uid(), name, width: w, height: h, fps: 30, durationMs: dur, background, layers };
}
const TEMPLATES = [
  {
    id: 'intro', name: 'انترو احترافي', category: 'افتتاحيات',
    build: () => newProject('انترو احترافي', 1080, 1920, 6000, [
      shapeLayer('ring', 0, 6000, 0.5, 0.42, 1.4, C.CYAN, 1, 'spin'),
      shapeLayer('circle', 200, 6000, 0.5, 0.42, 0.5, C.PURPLE, 2, 'pop'),
      textLayer('موشن برو', 300, 6000, 0.56, 120, C.WHITE, 3, 'slideUp'),
      textLayer('Motion Graphics', 900, 6000, 0.63, 48, C.CYAN, 4, 'fade'),
    ]),
  },
  {
    id: 'ad', name: 'إعلان تجاري', category: 'إعلانات', bg: '#111433',
    build: () => newProject('إعلان تجاري', 1080, 1920, 6000, [
      textLayer('عرض خاص', 0, 6000, 0.38, 110, C.WHITE, 2, 'pop'),
      textLayer('خصم 50%', 500, 6000, 0.5, 150, C.CYAN, 3, 'zoom'),
      shapeLayer('star', 800, 6000, 0.5, 0.7, 1.2, C.PURPLE, 4, 'pulse'),
      textLayer('اطلب الآن', 1400, 6000, 0.82, 64, C.WHITE, 5, 'fade'),
    ], '#111433'),
  },
  {
    id: 'quote', name: 'اقتباس متحرك', category: 'نصوص', bg: '#0B0E26',
    build: () => newProject('اقتباس متحرك', 1080, 1920, 6000, [
      textLayer('ابدأ الآن', 0, 6000, 0.42, 96, C.WHITE, 2, 'slideUp'),
      textLayer('ولا تنتظر الظروف', 700, 6000, 0.54, 64, C.CYAN, 3, 'fade'),
      shapeLayer('line', 300, 6000, 0.5, 0.5, 1, C.PURPLE, 1, 'zoom'),
    ], '#0B0E26'),
  },
  {
    id: 'logo', name: 'كشف شعار', category: 'عناصر',
    build: () => newProject('كشف شعار', 1080, 1080, 5000, [
      shapeLayer('circle', 0, 5000, 0.5, 0.45, 1.1, C.PURPLE, 1, 'zoom'),
      shapeLayer('triangle', 400, 5000, 0.5, 0.45, 0.6, C.WHITE, 2, 'pop'),
      textLayer('اسم علامتك', 1000, 5000, 0.75, 80, C.WHITE, 3, 'slideUp'),
    ]),
  },
];
function effectDemo(key, label) {
  const l = applyPreset(shapeLayer('rect', 0, 4000, 0.5, 0.5, 1, C.PURPLE, 1), key);
  l.name = label;
  return newProject('تجربة: ' + label, 1080, 1920, 4000, [l]);
}

/* ───────────── التخزين ───────────── */
function loadAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
function saveProject(p) {
  const all = loadAll();
  const i = all.findIndex((x) => x.id === p.id);
  if (i >= 0) all[i] = p; else all.unshift(p);
  try { localStorage.setItem(KEY, JSON.stringify(all)); }
  catch { toast('مساحة التخزين ممتلئة. احذف مشاريع قديمة أو صورًا كبيرة.'); }
}
function deleteProject(id) {
  localStorage.setItem(KEY, JSON.stringify(loadAll().filter((x) => x.id !== id)));
}

/* ───────────── الرسم ───────────── */
const imageCache = new Map();
function drawShape(c, shape, b) {
  const h = b / 2;
  c.beginPath();
  switch (shape) {
    case 'circle': c.arc(0, 0, h, 0, Math.PI * 2); c.fill(); break;
    case 'ring': c.lineWidth = b * 0.08; c.arc(0, 0, h * 0.92, 0, Math.PI * 2); c.stroke(); break;
    case 'triangle': c.moveTo(0, -h); c.lineTo(h, h); c.lineTo(-h, h); c.closePath(); c.fill(); break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? h * 0.45 : h;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath(); c.fill(); break;
    case 'line': c.fillRect(-h, -b * 0.02, b, b * 0.04); break;
    default: c.fillRect(-h, -h, b, b);
  }
}
function drawLayer(c, p, l, st) {
  const W = p.width, H = p.height;
  c.save();
  if (l.type === 'shape' && l.shape === 'fill') {
    c.globalAlpha = st.opacity; c.fillStyle = l.color; c.fillRect(0, 0, W, H);
    c.restore(); return;
  }
  c.translate(st.x * W, st.y * H);
  c.rotate((st.rotation * Math.PI) / 180);
  c.scale(st.scale, st.scale);
  c.globalAlpha = st.opacity;
  c.fillStyle = l.color;
  c.strokeStyle = l.color;
  if (l.type === 'text') {
    c.font = `900 ${l.fontSize}px Cairo, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(l.text || '', 0, 0);
  } else if (l.type === 'image') {
    const img = imageCache.get(l.id);
    if (img && img.complete) {
      const w = 480, h = (480 * img.naturalHeight) / img.naturalWidth;
      c.drawImage(img, -w / 2, -h / 2, w, h);
    }
  } else {
    drawShape(c, l.shape, 240);
  }
  c.restore();
}
function drawProject(c, p, t, live) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = p.background;
  c.fillRect(0, 0, p.width, p.height);
  for (const l of [...p.layers].sort((a, b) => a.zIndex - b.zIndex)) {
    if (t < l.startMs || t >= l.endMs) continue;
    let st = stateAt(l, t);
    if (live && live.id === l.id) st = { ...st, x: live.x, y: live.y };
    drawLayer(c, p, l, st);
  }
}
function drawThumb(canvas, p, t, maxW) {
  const s = Math.min(maxW / p.width, 320 / p.height);
  canvas.width = Math.round(p.width * s);
  canvas.height = Math.round(p.height * s);
  const c = canvas.getContext('2d');
  c.setTransform(s, 0, 0, s, 0, 0);
  drawProject(c, p, t);
}
function ensureImages(p) {
  for (const l of p.layers) {
    if (l.type === 'image' && l.src && !imageCache.has(l.id)) {
      const img = new Image();
      img.src = l.src;
      img.onload = () => drawNow();
      imageCache.set(l.id, img);
    }
  }
}

/* ───────────── الحالة (المحرر) ───────────── */
let proj = null;
let selId = null;
let playhead = 0;
let playing = false;
let dpx = 0.12;
let easing = 'easeInOut';
let drag = null;   // سحب الطبقة على المعاينة
let tdrag = null;  // سحب شريط على الخط الزمني
const past = [];
const future = [];
let lastKey = null;
let lastKeyAt = 0;
let saveTimer = null;

const sel = () => proj && proj.layers.find((l) => l.id === selId);

/** تعديل مع Undo. لو key متكرر خلال 900 ms بيتدمج في خطوة واحدة (زي سحب المنزلق). */
function commit(fn, key = null) {
  const now = Date.now();
  if (!(key && key === lastKey && now - lastKeyAt < 900 && past.length)) {
    past.push(JSON.stringify(proj));
    if (past.length > 60) past.shift();
    future.length = 0;
  }
  proj = fn(proj);
  lastKey = key;
  lastKeyAt = now;
  // أثناء سحب المنزلقات (key) لا نعيد بناء لوحة الخصائص حتى لا يضيع التركيز
  refresh({ inspector: key == null });
}
function mutLayer(id, fn, key = null) {
  commit((p) => ({ ...p, layers: p.layers.map((l) => (l.id === id ? fn(clone(l)) : l)) }), key);
}
function upsertK(list, k) {
  return list.filter((x) => !(x.property === k.property && Math.abs(x.timeMs - k.timeMs) < 16)).concat(k);
}
function setValues(id, values, key) {
  mutLayer(id, (l) => {
    const animated = Object.keys(values).filter((k) => l.keyframes.some((x) => x.property === k));
    for (const [k, v] of Object.entries(values)) {
      if (!animated.includes(k)) l[k] = v;
    }
    for (const k of animated) l.keyframes = upsertK(l.keyframes, kf(playhead, k, values[k], 'easeInOut'));
    return l;
  }, key);
}
function undo() {
  if (!past.length) return;
  future.push(JSON.stringify(proj));
  proj = JSON.parse(past.pop());
  if (selId && !proj.layers.some((l) => l.id === selId)) selId = null;
  refresh();
}
function redo() {
  if (!future.length) return;
  past.push(JSON.stringify(proj));
  proj = JSON.parse(future.pop());
  refresh();
}
const nextZ = () => (proj.layers.reduce((m, l) => Math.max(m, l.zIndex), 0) + 1);
function addLayer(l) {
  commit((p) => ({ ...p, layers: [...p.layers, l] }));
  selId = l.id;
  refresh();
}
function clipEnd(s) {
  return Math.max(s + 500, Math.min(proj.durationMs, s + 3000));
}

/* ───────────── المعاينة ───────────── */
const stage = $('#stage');
const sctx = stage.getContext('2d');

function sizeStage() {
  if (!proj) return;
  const wrap = $('#previewWrap');
  const maxW = wrap.clientWidth - 20;
  const maxH = wrap.clientHeight - 20;
  const s = Math.min(maxW / proj.width, maxH / proj.height);
  if (stage.width !== proj.width) stage.width = proj.width;
  if (stage.height !== proj.height) stage.height = proj.height;
  stage.style.width = proj.width * s + 'px';
  stage.style.height = proj.height * s + 'px';
}
function drawNow() {
  if (!proj) return;
  if (stage.width !== proj.width) sizeStage();
  const live = drag ? { id: drag.id, x: drag.bx + drag.dx, y: drag.by + drag.dy } : null;
  drawProject(sctx, proj, playhead, live);
  const l = sel();
  if (l && playhead >= l.startMs && playhead < l.endMs) {
    let st = stateAt(l, playhead);
    if (live && live.id === l.id) st = { ...st, x: live.x, y: live.y };
    const [hw, hh] = halfExt(proj, l, st.scale);
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.strokeStyle = C.CYAN;
    sctx.lineWidth = 3;
    sctx.setLineDash([10, 6]);
    sctx.strokeRect((st.x - hw) * proj.width, (st.y - hh) * proj.height, 2 * hw * proj.width, 2 * hh * proj.height);
    sctx.setLineDash([]);
  }
}

stage.addEventListener('pointerdown', (e) => {
  const r = stage.getBoundingClientRect();
  const id = hitTest(proj, playhead, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  selId = id;
  if (id) {
    const st = stateAt(proj.layers.find((l) => l.id === id), playhead);
    drag = { id, bx: st.x, by: st.y, dx: 0, dy: 0, sx: e.clientX, sy: e.clientY, W: r.width, H: r.height };
    stage.setPointerCapture(e.pointerId);
  }
  refresh();
});
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dx = (e.clientX - drag.sx) / drag.W;
  drag.dy = (e.clientY - drag.sy) / drag.H;
  drawNow();
});
stage.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.dx || d.dy) setValues(d.id, { x: d.bx + d.dx, y: d.by + d.dy });
  else refresh();
});

/* ───────────── التشغيل ───────────── */
let lastFrame = 0;
function tick(now) {
  if (!playing) return;
  if (!lastFrame) lastFrame = now;
  playhead += now - lastFrame;
  lastFrame = now;
  if (playhead >= proj.durationMs) { playhead = proj.durationMs; setPlaying(false); }
  updateTime();
  drawNow();
  if (playing) requestAnimationFrame(tick);
}
function setPlaying(v) {
  playing = v;
  lastFrame = 0;
  $('#playBtn').textContent = v ? '❚❚' : '▶';
  if (v) {
    if (playhead >= proj.durationMs) playhead = 0;
    requestAnimationFrame(tick);
  }
}
function seek(ms) {
  playhead = Math.max(0, Math.min(proj.durationMs, ms));
  refresh({ inspector: false });
}
$('#playBtn').addEventListener('click', () => setPlaying(!playing));
$('#scrub').addEventListener('input', (e) => {
  setPlaying(false);
  seek((e.target.value / 1000) * proj.durationMs);
});

function updateTime() {
  $('#timeLbl').textContent = `${fmt(playhead)} / ${fmt(proj.durationMs)}`;
  $('#scrub').value = Math.round((playhead / proj.durationMs) * 1000);
  $('#playhead').style.left = 8 + playhead * dpx + 'px';
}

/* ───────────── الخط الزمني ───────────── */
function renderTimeline() {
  const dur = proj.durationMs;
  const inner = $('#tlInner');
  const width = Math.max(dur * dpx + 80, $('#tlScroll').clientWidth);
  inner.style.width = width + 'px';

  const ruler = $('#ruler');
  ruler.innerHTML = '';
  ruler.style.width = width + 'px';
  for (let t = 0; t <= dur; t += 500) {
    const major = t % 1000 === 0;
    const tick = document.createElement('div');
    tick.style.cssText = `position:absolute;bottom:0;left:${8 + t * dpx}px;width:1px;height:${major ? 10 : 5}px;background:var(--muted)`;
    ruler.appendChild(tick);
    if (major) {
      const lbl = document.createElement('span');
      lbl.textContent = `${t / 1000}s`;
      lbl.style.left = 8 + t * dpx + 'px';
      ruler.appendChild(lbl);
    }
  }
  ruler.onpointerdown = (e) => {
    const r = ruler.getBoundingClientRect();
    setPlaying(false);
    seek((e.clientX - r.left - 8) / dpx);
  };

  const tracks = $('#tracks');
  tracks.innerHTML = '';
  tracks.style.width = width + 'px';
  [...proj.layers].sort((a, b) => b.zIndex - a.zIndex).forEach((l) => {
    const row = document.createElement('div');
    row.className = 'track';
    const bar = document.createElement('div');
    bar.className = 'bar' + (l.id === selId ? ' sel' : '');
    const color = l.type === 'text' ? C.CYAN : l.type === 'image' ? C.BLUE : C.PURPLE;
    bar.style.background = color;
    bar.style.opacity = l.id === selId ? 1 : 0.75;
    bar.style.left = 8 + l.startMs * dpx + 'px';
    bar.style.width = Math.max(12, (l.endMs - l.startMs) * dpx) + 'px';
    bar.textContent = l.name;
    [...new Set(l.keyframes.map((k) => k.timeMs))].forEach((t) => {
      if (t < l.startMs || t > l.endMs) return;
      const d = document.createElement('div');
      d.className = 'kf';
      d.style.left = (t - l.startMs) * dpx + 'px';
      bar.appendChild(d);
    });
    bindBar(bar, l.id);
    row.appendChild(bar);
    tracks.appendChild(row);
  });
  updateTime();
}

function bindBar(el, id) {
  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    const l = proj.layers.find((x) => x.id === id);
    const r = el.getBoundingClientRect();
    const off = e.clientX - r.left;
    const mode = off < 8 ? 'start' : off > r.width - 8 ? 'end' : 'move';
    selId = id;
    tdrag = { id, mode, sx: e.clientX, s: l.startMs, e: l.endMs, ns: l.startMs, ne: l.endMs, moved: false };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!tdrag || tdrag.id !== id) return;
    const dms = (e.clientX - tdrag.sx) / dpx;
    tdrag.moved = Math.abs(e.clientX - tdrag.sx) > 2;
    if (tdrag.mode === 'move') {
      tdrag.ns = Math.max(0, tdrag.s + dms);
      tdrag.ne = tdrag.ns + (tdrag.e - tdrag.s);
    } else if (tdrag.mode === 'start') {
      tdrag.ns = Math.min(Math.max(0, tdrag.s + dms), tdrag.e - 100);
      tdrag.ne = tdrag.e;
    } else {
      tdrag.ns = tdrag.s;
      tdrag.ne = Math.max(tdrag.e + dms, tdrag.s + 100);
    }
    el.style.left = 8 + tdrag.ns * dpx + 'px';
    el.style.width = Math.max(12, (tdrag.ne - tdrag.ns) * dpx) + 'px';
  });
  el.addEventListener('pointerup', () => {
    const d = tdrag;
    tdrag = null;
    if (!d) return;
    if (!d.moved) { refresh(); return; }
    const shift = d.mode === 'move' ? Math.round(d.ns - d.s) : 0;
    const ns = Math.round(d.ns), ne = Math.round(d.ne);
    mutLayer(id, (l) => ({
      ...l,
      startMs: ns,
      endMs: ne,
      keyframes: shift ? l.keyframes.map((k) => ({ ...k, timeMs: k.timeMs + shift })) : l.keyframes,
    }));
  });
}

/* ───────────── لوحة الخصائص ───────────── */
function renderInspector() {
  const el = $('#inspector');
  const l = sel();
  if (!l) {
    el.innerHTML = `
      <b>إعدادات المشروع</b>
      <div class="row"><button class="chip" id="durMinus">−1 ث</button><button class="chip" id="durPlus">+1 ث</button>
        <span style="color:var(--muted);font-size:12px">المدة: ${proj.durationMs / 1000} ث</span></div>
      <div class="chips">
        <button class="chip ${proj.width * 16 === proj.height * 9 ? 'on' : ''}" data-canvas="1080x1920">9:16 عمودي</button>
        <button class="chip ${proj.width * 9 === proj.height * 16 ? 'on' : ''}" data-canvas="1920x1080">16:9 أفقي</button>
        <button class="chip ${proj.width === proj.height ? 'on' : ''}" data-canvas="1080x1080">1:1 مربع</button>
        <button class="chip ${proj.width * 5 === proj.height * 4 ? 'on' : ''}" data-canvas="1080x1350">4:5 بوست</button>
      </div>
      <span style="color:var(--muted);font-size:12px">اختر طبقة من المعاينة أو الخط الزمني لتعديلها. الحركة تُسجَّل كمفاتيح عند المؤشر.</span>`;
    $('#durMinus').onclick = () => commit((p) => ({ ...p, durationMs: Math.max(1000, p.durationMs - 1000) }));
    $('#durPlus').onclick = () => commit((p) => ({ ...p, durationMs: Math.min(600000, p.durationMs + 1000) }));
    $$('[data-canvas]', el).forEach((b) => b.onclick = () => {
      const [w, h] = b.dataset.canvas.split('x').map(Number);
      commit((p) => ({ ...p, width: w, height: h }));
    });
    return;
  }
  const st = stateAt(l, playhead);
  const palette = COLORS.map((c) => `<button data-color="${c}" class="${l.color.toUpperCase() === c ? 'on' : ''}" style="background:${c}"></button>`).join('');
  const props = [['x', 'X', 0, 1, 0.01, st.x], ['y', 'Y', 0, 1, 0.01, st.y], ['scale', 'الحجم', 0.1, 3, 0.01, st.scale], ['rotation', 'الدوران', -180, 180, 1, st.rotation], ['opacity', 'الشفافية', 0, 1, 0.01, st.opacity]];
  el.innerHTML = `
    <div class="row" style="justify-content:space-between">
      <b style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${l.name}</b>
      <button class="chip" data-act="up">أمام ↑</button><button class="chip" data-act="down">خلف ↓</button>
    </div>
    ${l.type === 'text' ? `
      <input type="text" id="txtIn" value="${(l.text || '').replace(/"/g, '&quot;')}">
      <div class="prow"><span>حجم الخط</span><input type="range" min="16" max="220" step="1" data-fs value="${l.fontSize}"><span>${Math.round(l.fontSize)}</span></div>` : ''}
    ${l.type !== 'image' ? `<div class="palette">${palette}</div>` : ''}
    ${props.map(([k, label, mn, mx, stp, v]) => `
      <div class="prow"><span>${label}</span><input type="range" min="${mn}" max="${mx}" step="${stp}" value="${v}" data-prop="${k}"><span>${Number(v).toFixed(2)}</span></div>`).join('')}
    <label>تأثيرات الدخول</label>
    <div class="chips">${PRESETS_IN.map(([k, lb]) => `<button class="chip" data-preset="${k}">${lb}</button>`).join('')}</div>
    <label>حركات مستمرة</label>
    <div class="chips">${PRESETS_LOOP.map(([k, lb]) => `<button class="chip" data-preset="${k}">${lb}</button>`).join('')}</div>
    <label>منحنى الانتقال — المفاتيح: ${l.keyframes.length}</label>
    <div class="chips">${EASINGS.map(([k, lb]) => `<button class="chip ${easing === k ? 'on' : ''}" data-ease="${k}">${lb}</button>`).join('')}</div>
    <div class="row">
      <button class="btn primary" id="addKf">◆ مفتاح عند المؤشر</button>
      <button class="btn danger" id="clearKf">مسح المفاتيح</button>
    </div>`;

  const txt = $('#txtIn', el);
  if (txt) txt.oninput = (e) => mutLayer(l.id, (x) => ({ ...x, text: e.target.value, name: e.target.value.slice(0, 14) }), 'text');
  const fs = $('[data-fs]', el);
  if (fs) fs.oninput = (e) => { mutLayer(l.id, (x) => ({ ...x, fontSize: +e.target.value }), 'fs'); };
  $$('[data-color]', el).forEach((b) => b.onclick = () => commit((p) => ({ ...p, layers: p.layers.map((x) => (x.id === l.id ? { ...x, color: b.dataset.color } : x)) })));
  $$('[data-prop]', el).forEach((inp) => {
    inp.oninput = (e) => {
      const k = inp.dataset.prop;
      const v = +e.target.value;
      inp.nextElementSibling.textContent = v.toFixed(2);
      setValues(l.id, { [k]: v }, 'prop-' + k);
      refreshTimelineOnly();
    };
  });
  $$('[data-preset]', el).forEach((b) => b.onclick = () => mutLayer(l.id, (x) => applyPreset(x, b.dataset.preset)));
  $$('[data-ease]', el).forEach((b) => b.onclick = () => { easing = b.dataset.ease; renderInspector(); });
  $('#addKf', el).onclick = () => {
    const cur = stateAt(l, playhead);
    const vals = { x: cur.x, y: cur.y, scale: cur.scale, rotation: cur.rotation, opacity: cur.opacity };
    mutLayer(l.id, (x) => {
      for (const [k, v] of Object.entries(vals)) x.keyframes = upsertK(x.keyframes, kf(playhead, k, v, easing));
      return x;
    });
  };
  $('#clearKf', el).onclick = () => mutLayer(l.id, (x) => ({ ...x, keyframes: [] }));
  $$('[data-act]', el).forEach((b) => b.onclick = () => reorder(b.dataset.act === 'up' ? 1 : -1));
}

function reorder(delta) {
  const sorted = [...proj.layers].sort((a, b) => a.zIndex - b.zIndex);
  const i = sorted.findIndex((l) => l.id === selId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= sorted.length) return;
  const a = sorted[i], b = sorted[j];
  commit((p) => ({ ...p, layers: p.layers.map((l) => (l.id === a.id ? { ...l, zIndex: b.zIndex } : l.id === b.id ? { ...l, zIndex: a.zIndex } : l)) }));
}

/* ───────────── التحديث العام ───────────── */
function refreshTimelineOnly() {
  renderTimeline();
  drawNow();
  scheduleSave();
}
function refresh(opts = {}) {
  if (!proj) return;
  if ($('#projName').value !== proj.name) $('#projName').value = proj.name;
  $('#projMeta').textContent = `${proj.width}×${proj.height} · ${proj.fps} fps · ${proj.layers.length} طبقة`;
  $('#undoBtn').disabled = !past.length;
  $('#redoBtn').disabled = !future.length;
  sizeStage();
  renderTimeline();
  if (opts.inspector !== false) renderInspector();
  drawNow();
  scheduleSave();
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveProject(proj), 800);
}

/* ───────────── فتح/إغلاق المحرر ───────────── */
function openEditor(p) {
  proj = p;
  ensureImages(p);
  selId = null;
  playhead = 0;
  past.length = 0;
  future.length = 0;
  setPlaying(false);
  $('#editor').classList.remove('hidden');
  $('#tlScroll').scrollLeft = 0;
  requestAnimationFrame(() => refresh());
}
function closeEditor() {
  setPlaying(false);
  if (proj) saveProject(proj);
  clearTimeout(saveTimer);
  proj = null;
  $('#editor').classList.add('hidden');
  renderHome();
  renderProjects();
}

$('#edBack').onclick = closeEditor;
$('#projName').oninput = (e) => commit((p) => ({ ...p, name: e.target.value }), 'name');
$('#undoBtn').onclick = undo;
$('#redoBtn').onclick = redo;
$('#zoomIn').onclick = () => { dpx = Math.min(1, dpx * 1.25); renderTimeline(); };
$('#zoomOut').onclick = () => { dpx = Math.max(0.02, dpx * 0.8); renderTimeline(); };
$('#addText').onclick = () => {
  const s = playhead;
  addLayer(textLayer('نص جديد', s, clipEnd(s), 0.5, 72, C.WHITE, nextZ()));
};
$$('[data-shape]').forEach((b) => b.onclick = () => {
  const s = playhead;
  addLayer(shapeLayer(b.dataset.shape, s, clipEnd(s), 0.5, 0.5, 1, C.PURPLE, nextZ()));
});
$('#addImage').onclick = () => $('#imgInput').click();
$('#imgInput').onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (reader.result.length > 1_500_000) { toast('الصورة كبيرة. اختر صورة أصغر (أقل من 1 ميغا).'); return; }
    const s = playhead;
    const l = makeLayer('image', 'صورة', s, clipEnd(s), nextZ(), { src: reader.result });
    imageCache.set(l.id, Object.assign(new Image(), { src: reader.result, onload: () => drawNow() }));
    addLayer(l);
  };
  reader.readAsDataURL(f);
};
$('#delLayer').onclick = () => {
  if (!selId) return;
  const id = selId;
  selId = null;
  commit((p) => ({ ...p, layers: p.layers.filter((l) => l.id !== id) }));
};
$('#dupLayer').onclick = () => {
  const l = sel();
  if (!l) return;
  addLayer({ ...clone(l), id: uid(), name: l.name + ' (نسخة)', zIndex: nextZ() });
};
$('#upLayer').onclick = () => reorder(1);
$('#downLayer').onclick = () => reorder(-1);

/* ───────────── التصدير ───────────── */
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function exportMenu() {
  let m = $('#exportMenu');
  if (m) { m.remove(); return; }
  m = document.createElement('div');
  m.id = 'exportMenu';
  m.className = 'card';
  m.style.cssText = 'position:absolute;top:52px;left:8px;right:8px;z-index:30;display:flex;flex-direction:column;gap:8px';
  m.innerHTML = `
    <button class="btn primary" data-x="webm">فيديو WebM (يسجّل تشغيل المشهد كامل)</button>
    <button class="btn" data-x="png">صورة PNG للإطار الحالي</button>
    <button class="btn" data-x="json">ملف المشروع JSON</button>
    <span style="color:var(--muted);font-size:11px">MP4 يحتاج FFmpeg ولم يُربط في هذه النسخة. WebM يُصدَّر من المتصفح مباشرة.</span>`;
  $('#editor').appendChild(m);
  $$('[data-x]', m).forEach((b) => b.onclick = () => {
    m.remove();
    if (b.dataset.x === 'webm') exportWebM();
    if (b.dataset.x === 'png') stage.toBlob((blob) => download(blob, `${proj.name}.png`), 'image/png');
    if (b.dataset.x === 'json') download(new Blob([JSON.stringify(proj, null, 2)], { type: 'application/json' }), `${proj.name}.json`);
  });
}
$('#exportBtn').onclick = exportMenu;

function exportWebM() {
  if (!window.MediaRecorder) { toast('المتصفح لا يدعم تسجيل الفيديو'); return; }
  const type = ['video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const fps = proj.fps;
  const stream = stage.captureStream(fps);
  const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 8_000_000 } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    download(new Blob(chunks, { type: 'video/webm' }), `${proj.name}.webm`);
    setPlaying(false);
    toast('تم تصدير الفيديو');
  };
  setPlaying(false);
  playhead = 0;
  rec.start();
  toast('جارٍ التسجيل...');
  let last = 0;
  const step = (now) => {
    if (!last) last = now;
    playhead += now - last;
    last = now;
    if (playhead >= proj.durationMs) {
      playhead = proj.durationMs;
      drawNow();
      rec.stop();
      return;
    }
    updateTime();
    drawNow();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ───────────── شاشات التطبيق ───────────── */
function thumbTile(p, t, label, sub, onClick) {
  const div = document.createElement('div');
  div.className = 'tile';
  const cv = document.createElement('canvas');
  div.appendChild(cv);
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.innerHTML = `${label}<small>${sub}</small>`;
  div.appendChild(meta);
  div.onclick = onClick;
  requestAnimationFrame(() => drawThumb(cv, p, t, 360));
  return div;
}
function renderHome() {
  const tw = $('#homeTemplates');
  tw.innerHTML = '';
  TEMPLATES.forEach((t) => {
    const p = t.build();
    tw.appendChild(thumbTile(p, 2500, t.name, t.category, () => openEditor(t.build())));
  });
  const rec = loadAll().slice(0, 6);
  $('#recent').innerHTML = '';
  $('#recentHead').classList.toggle('hidden', !rec.length);
  $('#recent').classList.toggle('hidden', !rec.length);
  rec.forEach((p) => $('#recent').appendChild(thumbTile(p, Math.floor(p.durationMs / 2), p.name, `${p.layers.length} طبقة`, () => openEditor(p))));
}
function renderProjects() {
  const list = $('#projectList');
  const all = loadAll();
  list.innerHTML = '';
  $('#noProjects').classList.toggle('hidden', all.length > 0);
  $('#accCount').textContent = `عدد المشاريع المحفوظة: ${all.length}`;
  all.forEach((p) => {
    const row = document.createElement('div');
    row.className = 'pj';
    const cv = document.createElement('canvas');
    cv.onclick = () => openEditor(p);
    const info = document.createElement('div');
    info.className = 'info';
    info.innerHTML = `<b>${p.name}</b><small>${p.layers.length} طبقة · ${p.durationMs / 1000} ث · ${p.width}×${p.height}</small>`;
    info.onclick = () => openEditor(p);
    const del = document.createElement('button');
    del.className = 'btn danger';
    del.textContent = 'حذف';
    del.onclick = () => { deleteProject(p.id); renderProjects(); renderHome(); };
    row.append(cv, info, del);
    list.appendChild(row);
    requestAnimationFrame(() => drawThumb(cv, p, Math.floor(p.durationMs / 2), 192));
  });
}

let libTab = 'templates';
let libCat = 'الكل';
function renderLibrary() {
  $$('[data-lib]').forEach((b) => b.classList.toggle('on', b.dataset.lib === libTab));
  const q = $('#libSearch').value.trim();
  const cats = $('#libCats');
  const body = $('#libBody');
  body.innerHTML = '';
  cats.innerHTML = '';
  if (libTab === 'templates') {
    ['الكل', 'افتتاحيات', 'إعلانات', 'نصوص', 'عناصر'].forEach((c) => {
      const b = document.createElement('button');
      b.className = 'chip' + (libCat === c ? ' on' : '');
      b.textContent = c;
      b.onclick = () => { libCat = c; renderLibrary(); };
      cats.appendChild(b);
    });
    const grid = document.createElement('div');
    grid.className = 'grid';
    TEMPLATES.filter((t) => (libCat === 'الكل' || t.category === libCat) && (!q || t.name.includes(q)))
      .forEach((t) => grid.appendChild(thumbTile(t.build(), 2500, t.name, t.category, () => openEditor(t.build()))));
    body.appendChild(grid);
  } else if (libTab === 'elements') {
    const grid = document.createElement('div');
    grid.className = 'grid3';
    SHAPES.filter((s) => !q || s[1].includes(q)).forEach(([id, label]) => {
      const tile = document.createElement('div');
      tile.className = 'shape-tile';
      const cv = document.createElement('canvas');
      cv.width = 64; cv.height = 64;
      tile.append(cv, label);
      tile.onclick = () => {
        const s = 0;
        openEditor(newProject('عنصر: ' + label, 1080, 1920, 10000, [shapeLayer(id, s, 10000, 0.5, 0.5, 1, C.PURPLE, 1)]));
      };
      grid.appendChild(tile);
      const c = cv.getContext('2d');
      c.fillStyle = C.PURPLE;
      c.setTransform(1, 0, 0, 1, 32, 32);
      drawShape(c, id, 44);
    });
    body.appendChild(grid);
  } else {
    const filt = (list) => list.filter(([, lb]) => !q || lb.includes(q));
    const sec = (title) => { const h = document.createElement('div'); h.className = 'sec'; h.innerHTML = `<h2>${title}</h2>`; body.appendChild(h); };
    sec('دخول');
    filt(PRESETS_IN).forEach(([k, lb]) => body.appendChild(effectRow(lb, 'تأثير دخول: يبدأ العنصر من حالة مختلفة ثم يستقر', k)));
    sec('حركات مستمرة');
    filt(PRESETS_LOOP).forEach(([k, lb]) => body.appendChild(effectRow(lb, 'حركة تتكرر طوال مدة الطبقة', k)));
  }
}
function effectRow(label, desc, key) {
  const d = document.createElement('div');
  d.className = 'eff';
  d.innerHTML = `<b>${label}</b><small>${desc}</small>`;
  d.onclick = () => openEditor(effectDemo(key, label));
  return d;
}

/* ───────────── التنقل ───────────── */
function showTab(name) {
  $$('section[data-view]').forEach((s) => s.classList.toggle('hidden', s.dataset.view !== name));
  $$('nav.bottom [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  if (name === 'home') renderHome();
  if (name === 'projects') renderProjects();
  if (name === 'library') renderLibrary();
  if (name === 'account') renderProjects();
}
$$('nav.bottom [data-tab]').forEach((b) => b.onclick = () => showTab(b.dataset.tab));
$$('[data-go]').forEach((el) => el.onclick = () => {
  const go = el.dataset.go;
  if (go === 'projects') return showTab('projects');
  libTab = go === 'elements' ? 'elements' : go === 'effects' ? 'effects' : 'templates';
  showTab('library');
});
$$('[data-lib]').forEach((b) => b.onclick = () => { libTab = b.dataset.lib; renderLibrary(); });
$('#libSearch').oninput = () => renderLibrary();
$('#heroNew').onclick = () => openEditor(newProject());
$('#plusBtn').onclick = () => openEditor(newProject());

document.addEventListener('keydown', (e) => {
  if ($('#editor').classList.contains('hidden')) return;
  if (e.target.matches('input,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
  if (e.key === 'Delete' || e.key === 'Backspace') $('#delLayer').click();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
});
window.addEventListener('resize', () => { if (proj) refresh({ inspector: false }); });

/* ───────────── الإقلاع ───────────── */
document.fonts && document.fonts.ready.then(() => { if (proj) drawNow(); });
showTab('home');
