// اختبار دخاني للمنطق الداخلي — node test/smoke.mjs
import { PRESETS } from '../js/presets.js';
import { buildTemplate, TEMPLATES } from '../js/templates.js';
import { createTextLayer, createShapeLayer, defaultProject } from '../js/state.js';
import { EASING_KEYS, ease } from '../js/easing.js';
import { SHAPES } from '../js/shapes.js';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { console.error('✗ FAIL:', msg); fails++; } };

// ── التخفيف ──
for (const k of EASING_KEYS) {
  ok(typeof ease(k, .5) === 'number' && !isNaN(ease(k, .5)), 'easing ' + k);
  ok(Math.abs(ease(k, 0)) < 1e-9, k + ' عند 0');
  ok(Math.abs(ease(k, 1) - 1) < 1e-9, k + ' عند 1');
}

// ── الأشكال ──
ok(SHAPES.length >= 15, 'عدد الأشكال: ' + SHAPES.length);
for (const s of SHAPES) ok(typeof s.draw === 'function' && s.name, 'شكل ' + s.id);

// ── القوالب ──
for (const t of TEMPLATES) {
  const p = buildTemplate(t.id);
  ok(p.w > 0 && p.h > 0 && Array.isArray(p.layers), 'قالب ' + t.id);
  for (const L of p.layers) ok(L.id && L.type && L.keyframes, 'طبقة في ' + t.id);
  for (const L of p.layers) {
    for (const prop of Object.keys(L.keyframes)) {
      const arr = L.keyframes[prop];
      for (let i = 0; i < arr.length; i++) {
        ok(typeof arr[i].t === 'number' && typeof arr[i].v === 'number', `مفتاح صالح ${t.id}/${L.name}/${prop}`);
        if (i > 0) ok(arr[i].t >= arr[i - 1].t, `ترتيب المفاتيح ${t.id}/${L.name}/${prop}`);
      }
    }
  }
}

// ── التأثيرات ──
const P = defaultProject();
const dummyText = createTextLayer('اختبار النص');
const dummyShape = createShapeLayer('star', P);
for (const p of PRESETS) {
  const L = JSON.parse(JSON.stringify(p.target === 'text' ? dummyText : dummyShape));
  try {
    p.apply(L, 1, P);
    const total = Object.values(L.keyframes).reduce((a, b) => a + b.length, 0);
    ok(total > 0, p.id + ' يضيف مفاتيح');
  } catch (e) {
    ok(false, p.id + ' رمى خطأ: ' + e.message);
  }
}

console.log(`\nالنتيجة: ${fails ? fails + ' أخطاء' : 'كل الاختبارات نجحت ✓'} (${PRESETS.length} تأثير، ${SHAPES.length} شكل، ${TEMPLATES.length} قوالب)`);
process.exit(fails ? 1 : 0);
