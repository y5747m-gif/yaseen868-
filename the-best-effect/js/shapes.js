// ═══════════════════════════════════════════════════════
// مكتبة الأشكال — كل شكل يرسم مساره حول نقطة الأصل (0,0)
// بمضخّل w×h — الارسم يتم تعبئته/حدّه لاحقاً بواسطة المحرك
// ═══════════════════════════════════════════════════════

function roundedRectPath(ctx, w, h, r) {
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function polyPath(ctx, w, h, n, rot = -Math.PI / 2) {
  const R = Math.min(w, h) / 2;
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const px = Math.cos(a) * R, py = Math.sin(a) * R;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function starPath(ctx, w, h, points = 5, inner = 0.45) {
  const R = Math.min(w, h) / 2, r = R * inner;
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i / (points * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? R : r;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heartPath(ctx, w, h) {
  const s = Math.min(w, h) / 100;
  ctx.scale(s, s);
  ctx.moveTo(0, 32);
  ctx.bezierCurveTo(-55, -8, -38, -52, 0, -28);
  ctx.bezierCurveTo(38, -52, 55, -8, 0, 32);
  ctx.closePath();
}

function arrowPath(ctx, w, h) {
  const head = Math.min(h, w * .45);
  const shaftH = h * .36;
  ctx.moveTo(-w / 2, -shaftH / 2);
  ctx.lineTo(w / 2 - head, -shaftH / 2);
  ctx.lineTo(w / 2 - head, -h / 2);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w / 2 - head, h / 2);
  ctx.lineTo(w / 2 - head, shaftH / 2);
  ctx.lineTo(-w / 2, shaftH / 2);
  ctx.closePath();
}

function bubblePath(ctx, w, h, r) {
  const bx = -w / 2, by = -h / 2 + 6;
  roundedRectPath(ctx, w, h - 12, r);
  ctx.moveTo(-w * .18, by + h - 12);
  ctx.lineTo(-w * .30, by + h + 12);
  ctx.lineTo(-w * .02, by + h - 12);
}

export const SHAPES = [
  { id: 'rect',     name: 'مستطيل',      strokeOnly: false, draw: (c, w, h, L) => roundedRectPath(c, w, h, L.cornerRadius || 0) },
  { id: 'circle',   name: 'دائرة',       strokeOnly: false, draw: (c, w, h) => { c.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2); } },
  { id: 'ellipse',  name: 'قطع ناقص',    strokeOnly: false, draw: (c, w, h) => { c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); } },
  { id: 'triangle', name: 'مثلث',        strokeOnly: false, draw: (c, w, h) => polyPath(c, w, h, 3) },
  { id: 'diamond',  name: 'معيّن',        strokeOnly: false, draw: (c, w, h) => polyPath(c, w, h, 4) },
  { id: 'star',     name: 'نجمة',        strokeOnly: false, draw: (c, w, h) => starPath(c, w, h, 5, .45) },
  { id: 'star6',    name: 'نجمة 6',      strokeOnly: false, draw: (c, w, h) => starPath(c, w, h, 6, .55) },
  { id: 'pentagon', name: 'خماسي',       strokeOnly: false, draw: (c, w, h) => polyPath(c, w, h, 5) },
  { id: 'hexagon',  name: 'سداسي',       strokeOnly: false, draw: (c, w, h) => polyPath(c, w, h, 6) },
  { id: 'heart',    name: 'قلب',         strokeOnly: false, draw: (c, w, h) => heartPath(c, w, h) },
  { id: 'arrow',    name: 'سهم',         strokeOnly: false, draw: (c, w, h) => arrowPath(c, w, h) },
  { id: 'ring',     name: 'حلقة',        strokeOnly: true,  draw: (c, w, h) => { c.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2); } },
  { id: 'line',     name: 'خط',          strokeOnly: true,  draw: (c, w, h) => { c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); } },
  { id: 'bubble',   name: 'فقاعة حوار',  strokeOnly: false, draw: (c, w, h, L) => bubblePath(c, w, h, L.cornerRadius || 16) },
  { id: 'plus',     name: 'علامة +',     strokeOnly: false, draw: (c, w, h) => {
      const t = Math.min(w, h) * .3;
      roundedRectPath(c, w, t, t / 2);
      roundedRectPath(c, t, h, t / 2);
    } },
  { id: 'check',    name: 'علامة صح',    strokeOnly: true,  draw: (c, w, h) => {
      c.moveTo(-w * .38, 0);
      c.lineTo(-w * .1, h * .3);
      c.lineTo(w * .4, -h * .32);
    } },
  { id: 'play',     name: 'مثلث تشغيل',  strokeOnly: false, draw: (c, w, h) => {
      c.moveTo(-w * .28, -h * .36);
      c.lineTo(w * .38, 0);
      c.lineTo(-w * .28, h * .36);
      c.closePath();
    } },
  { id: 'semi',     name: 'نصف دائرة',   strokeOnly: false, draw: (c, w, h) => {
      c.moveTo(-w / 2, 0);
      c.arc(0, 0, w / 2, Math.PI, 0);
      c.closePath();
    } },
];

export function getShape(id) {
  return SHAPES.find(s => s.id === id) || SHAPES[0];
}

/** إعدادات افتراضية لكل شكل عند الإنشاء */
export function shapeDefaults(id) {
  const map = {
    rect:     { fill: '#6c5ce7', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 14 },
    circle:   { fill: '#00d2ff', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    ellipse:  { fill: '#00d2ff', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    triangle: { fill: '#f7b731', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    diamond:  { fill: '#ff6b81', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    star:     { fill: '#ffd32a', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    star6:    { fill: '#ffd32a', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    pentagon: { fill: '#2ed573', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    hexagon:  { fill: '#2ed573', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    heart:    { fill: '#ff4757', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    arrow:    { fill: '#70a1ff', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    ring:     { fill: 'none', stroke: '#00d2ff', strokeWidth: 16, cornerRadius: 0 },
    line:     { fill: 'none', stroke: '#e6edf3', strokeWidth: 6, cornerRadius: 0 },
    bubble:   { fill: '#f1f2f6', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 16 },
    plus:     { fill: '#2ed573', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    check:    { fill: 'none', stroke: '#2ed573', strokeWidth: 10, cornerRadius: 0 },
    play:     { fill: '#e6edf3', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
    semi:     { fill: '#f7b731', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 },
  };
  return Object.assign({ fill: '#6c5ce7', stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 }, map[id] || {});
}
