// ═══════════════════════════════════════════════════════
// قوالب جاهزة — مشاريع كاملة قابلة للتشغيل والتعديل
// الطبقات مرتبة: الأولى = العلوية (تُرسم فوق الباقي)
// ═══════════════════════════════════════════════════════
import {
  defaultProject, createTextLayer, createShapeLayer,
  createSolidLayer, createImageLayer,
} from './state.js';
import { getPreset } from './presets.js';

function applyTo(L, id, start) {
  const p = getPreset(id);
  if (p) p.apply(L, start, { w: 1280, h: 720 });
  return L;
}

// ── قالب 1: عنوان افتتاحي ──
function buildIntro(P) {
  const bg = createSolidLayer(P);
  bg.fill = '#0b0e14'; bg.color2 = '#141a2e'; bg.fillType = 'gradient';

  const circle = createShapeLayer('circle', P);
  circle.w = 340; circle.h = 340; circle.fill = '#6c5ce7';
  circle.x = P.w / 2; circle.y = P.h / 2 - 20;
  applyTo(circle, 'bounceIn', 0);

  const ring = createShapeLayer('ring', P);
  ring.w = 470; ring.h = 470; ring.stroke = '#00d2ff'; ring.strokeWidth = 5;
  ring.x = P.w / 2; ring.y = P.h / 2 - 20;
  applyTo(ring, 'zoomIn', .25);

  const line = createShapeLayer('rect', P);
  line.w = 460; line.h = 6; line.fill = '#00d2ff'; line.cornerRadius = 3;
  line.x = P.w / 2; line.y = 520;
  applyTo(line, 'zoomIn', .8);

  const title = createTextLayer('موشن جرافيك');
  title.fontSize = 110; title.fontWeight = 900; title.fontFamily = 'Cairo';
  title.x = P.w / 2; title.y = P.h / 2 - 30;
  title.color = '#ffffff'; title.fillType = 'gradient'; title.color2 = '#00d2ff';
  applyTo(title, 'letters', .45);

  const sub = createTextLayer('تعلّم · صمّم · أبدع');
  sub.fontSize = 34; sub.fontWeight = 500; sub.color = '#8b98a9';
  sub.x = P.w / 2; sub.y = 430;
  applyTo(sub, 'fadeIn', 1.1);

  return [title, sub, line, ring, circle, bg];
}

// ── قالب 2: شعار نامي ──
function buildLogo(P) {
  const bg = createSolidLayer(P);
  bg.fill = '#0b0e14'; bg.color2 = '#101828'; bg.fillType = 'gradient';

  const halo = createShapeLayer('circle', P);
  halo.w = 300; halo.h = 300; halo.fill = '#6c5ce7'; halo.fillType = 'gradient'; halo.color2 = '#00d2ff';
  halo.x = P.w / 2; halo.y = 300; halo.opacity = .9;
  applyTo(halo, 'zoomIn', 0);

  const star = createShapeLayer('star', P);
  star.w = 150; star.h = 150; star.fill = '#ffd32a';
  star.x = P.w / 2; star.y = 300;
  applyTo(star, 'rotateIn', .35);

  const name = createTextLayer('شعارك هنا');
  name.fontSize = 74; name.fontWeight = 800; name.color = '#ffffff';
  name.x = P.w / 2; name.y = 520;
  applyTo(name, 'slideBottom', .9);

  const tag = createTextLayer('هوية بصرية مميزة');
  tag.fontSize = 26; tag.fontWeight = 500; tag.color = '#8b98a9';
  tag.x = P.w / 2; tag.y = 590;
  applyTo(tag, 'fadeIn', 1.3);

  return [tag, name, star, halo, bg];
}

// ── قالب 3: إعلان نصي ──
function buildAd(P) {
  const bg = createSolidLayer(P);
  bg.fill = '#1a1a2e'; bg.color2 = '#16213e'; bg.fillType = 'gradient';

  const badge = createShapeLayer('star', P);
  badge.w = 110; badge.h = 110; badge.fill = '#ffd32a';
  badge.x = 1060; badge.y = 130;
  applyTo(badge, 'pulse', 1.2);

  const bar1 = createShapeLayer('rect', P);
  bar1.w = 120; bar1.h = 8; bar1.fill = '#6c5ce7'; bar1.cornerRadius = 4;
  bar1.x = 180; bar1.y = 150;
  applyTo(bar1, 'zoomIn', .3);

  const bar2 = createShapeLayer('rect', P);
  bar2.w = 70; bar2.h = 8; bar2.fill = '#00d2ff'; bar2.cornerRadius = 4;
  bar2.x = 250; bar2.y = 220;
  applyTo(bar2, 'zoomIn', .5);

  const headline = createTextLayer('عروض نهاية العام');
  headline.fontSize = 92; headline.fontWeight = 900; headline.fontFamily = 'Changa';
  headline.fillType = 'gradient'; headline.color2 = '#00d2ff';
  headline.x = P.w / 2; headline.y = 330;
  applyTo(headline, 'letters', .3);

  const sub = createTextLayer('خصومات تصل إلى 50% لفترة محدودة');
  sub.fontSize = 32; sub.fontWeight = 500; sub.color = '#c6d0dd';
  sub.x = P.w / 2; sub.y = 420;
  applyTo(sub, 'slideBottom', .8);

  const cta = createShapeLayer('rect', P);
  cta.w = 300; cta.h = 76; cta.cornerRadius = 38; cta.fill = '#00d2ff';
  cta.x = P.w / 2; cta.y = 540;
  applyTo(cta, 'bounceIn', 1.1);

  const ctaText = createTextLayer('تسوّق الآن');
  ctaText.fontSize = 32; ctaText.fontWeight = 800; ctaText.color = '#0b0e14';
  ctaText.x = P.w / 2; ctaText.y = 540;
  applyTo(ctaText, 'fadeIn', 1.5);

  return [ctaText, cta, sub, headline, bar2, bar1, badge, bg];
}

export const TEMPLATES = [
  { id: 'intro', name: '🎬 عنوان افتتاحي', desc: 'عنوان كبير مع формы وحركات دخول' },
  { id: 'logo', name: '⭐ شعار نامي', desc: 'شعار يدور ويكبر مع اسم' },
  { id: 'ad', name: '🛍 إعلان نصي', desc: 'إعلان متكامل مع زر وتأثيرات' },
  { id: 'empty', name: '📄 مشروع فارغ', desc: 'ابدأ من الصفر بلوحة نظيفة' },
];

export function buildTemplate(id) {
  const P = defaultProject();
  let layers = [];
  if (id === 'intro') { P.name = 'عنوان افتتاحي'; layers = buildIntro(P); }
  else if (id === 'logo') { P.name = 'شعار نامي'; layers = buildLogo(P); }
  else if (id === 'ad') { P.name = 'إعلان نصي'; layers = buildAd(P); }
  else { P.name = 'مشروع دون عنوان'; }
  P.layers = layers;
  return P;
}
