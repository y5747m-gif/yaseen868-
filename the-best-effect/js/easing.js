// ═══════════════════════════════════════════════════════
// دوال التخفيف (Easing) — أساس الحركة الاحترافية
// ═══════════════════════════════════════════════════════

export const EASINGS = {
  line:          { name: 'خطي',                 fn: t => t },
  easeInQuad:    { name: 'تسارع داخل',          fn: t => t * t },
  easeOutQuad:   { name: 'تباطؤ خارج',          fn: t => t * (2 - t) },
  easeInOutQuad: { name: 'داخل وخارج هادئ',     fn: t => (t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t) },
  easeInCubic:   { name: 'تسارع قوي داخل',      fn: t => t * t * t },
  easeOutCubic:  { name: 'تباطؤ قوي خارج',      fn: t => (--t) * t * t + 1 },
  easeInOutCubic:{ name: 'قوي داخل وخارج',      fn: t => (t < .5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1) },
  easeOutExpo:   { name: 'تباطؤ أسي',           fn: t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)) },
  easeOutCirc:   { name: 'دائري خارج',          fn: t => Math.sqrt(1 - (--t) * t) },
  easeInOutSine: { name: 'جيبي ناعم',           fn: t => -(Math.cos(Math.PI * t) - 1) / 2 },
  easeOutBack:   { name: 'ارتداد خلف',          fn: t => { const s = 1.70158; return (--t) * t * ((s + 1) * t + s) + 1; } },
  easeOutBounce: {
    name: 'ارتداد كرة',
    fn: t => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + .75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + .9375;
      return n1 * (t -= 2.625 / d1) * t + .984375;
    }
  },
  easeOutElastic: {
    name: 'مطاط',
    fn: t => {
      if (t === 0 || t === 1) return t;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * c4) + 1;
    }
  },
};

export const EASING_KEYS = Object.keys(EASINGS);

export function ease(name, t) {
  const e = EASINGS[name] || EASINGS.line;
  const c = Math.min(1, Math.max(0, t));
  return e.fn(c);
}
