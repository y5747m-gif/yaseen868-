// ═══════════════════════════════════════════════════════
// مكتبة التأثيرات الجاهزة — حركات وتأثيرات احترافية جاهزة
// كل تأثير يضيف مفاتيح حركة (Keyframes) للطبقة المحددة
// ═══════════════════════════════════════════════════════

const r3 = n => Math.round(n * 1000) / 1000;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** إضافة مفتاح حركة */
function K(L, prop, t, v, ease = 'easeOutCubic') {
  L.keyframes[prop].push({ t: r3(t), v, ease });
}
/** حذف مفاتيح خصائص معيّنة داخل مدى زمني */
function wipe(L, props, from, to) {
  for (const p of props) {
    L.keyframes[p] = (L.keyframes[p] || []).filter(k => k.t < from - 1e-4 || k.t > to + 1e-4);
  }
}
/** عدد أحرف النص */
const chars = L => Math.max(1, [...String(L.text || '')].length);

// ── تعريف التأثيرات ──
// apply(L, start, P) حيث P = المشروع (للمقاسات)
export const PRESETS = [
  // ═══════ دخول ═══════
  {
    id: 'fadeIn', cat: 'دخول', icon: '✨', name: 'ظهور تدريجي',
    desc: 'تلاشٍ ناعم من الشفافية إلى الظهور الكامل',
    target: 'any', dur: .5,
    apply(L, s, P) {
      wipe(L, ['opacity'], s, s + .5);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .5, L.opacity);
    }
  },
  {
    id: 'slideRight', cat: 'دخول', icon: '⬅️', name: 'انزلاق من اليمين',
    desc: 'يدخل من خارج الشاشة جهة اليمين مع تلاشٍ',
    target: 'any', dur: .65,
    apply(L, s, P) {
      wipe(L, ['x', 'opacity'], s, s + .65);
      K(L, 'x', s, P.w + 260, 'easeOutCubic'); K(L, 'x', s + .65, L.x);
      K(L, 'opacity', s, 0, 'easeOutCubic'); K(L, 'opacity', s + .65, L.opacity);
    }
  },
  {
    id: 'slideLeft', cat: 'دخول', icon: '➡️', name: 'انزلاق من اليسار',
    desc: 'يدخل من خارج الشاشة جهة اليسار مع تلاشٍ',
    target: 'any', dur: .65,
    apply(L, s, P) {
      wipe(L, ['x', 'opacity'], s, s + .65);
      K(L, 'x', s, -260, 'easeOutCubic'); K(L, 'x', s + .65, L.x);
      K(L, 'opacity', s, 0, 'easeOutCubic'); K(L, 'opacity', s + .65, L.opacity);
    }
  },
  {
    id: 'slideTop', cat: 'دخول', icon: '⬇️', name: 'انزلاق من الأعلى',
    desc: 'يسقط من أعلى الشاشة إلى مكانه',
    target: 'any', dur: .65,
    apply(L, s, P) {
      wipe(L, ['y', 'opacity'], s, s + .65);
      K(L, 'y', s, -260, 'easeOutCubic'); K(L, 'y', s + .65, L.y);
      K(L, 'opacity', s, 0, 'easeOutCubic'); K(L, 'opacity', s + .65, L.opacity);
    }
  },
  {
    id: 'slideBottom', cat: 'دخول', icon: '⬆️', name: 'انزلاق من الأسفل',
    desc: 'يصعد من أسفل الشاشة إلى مكانه',
    target: 'any', dur: .65,
    apply(L, s, P) {
      wipe(L, ['y', 'opacity'], s, s + .65);
      K(L, 'y', s, P.h + 260, 'easeOutCubic'); K(L, 'y', s + .65, L.y);
      K(L, 'opacity', s, 0, 'easeOutCubic'); K(L, 'opacity', s + .65, L.opacity);
    }
  },
  {
    id: 'zoomIn', cat: 'دخول', icon: '🔍', name: 'تكبير وارتداد',
    desc: 'يظهر من الصفر مع ارتداد مرن (شائع في العناوين)',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'scaleY', 'opacity'], s, s + .6);
      K(L, 'scaleX', s, 0, 'easeOutBack'); K(L, 'scaleX', s + .6, L.scaleX);
      K(L, 'scaleY', s, 0, 'easeOutBack'); K(L, 'scaleY', s + .6, L.scaleY);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .4, L.opacity);
    }
  },
  {
    id: 'popIn', cat: 'دخول', icon: '🎈', name: 'قفزة مطاطية',
    desc: 'يقفز ويكبر أكثر من حجمه ثم يستقر',
    target: 'any', dur: .55,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'scaleY', 'opacity'], s, s + .55);
      K(L, 'scaleX', s, 0, 'easeOutBack');
      K(L, 'scaleX', s + .38, L.scaleX * 1.15, 'easeInOutQuad');
      K(L, 'scaleX', s + .55, L.scaleX);
      K(L, 'scaleY', s, 0, 'easeOutBack');
      K(L, 'scaleY', s + .38, L.scaleY * 1.15, 'easeInOutQuad');
      K(L, 'scaleY', s + .55, L.scaleY);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .3, L.opacity);
    }
  },
  {
    id: 'bounceIn', cat: 'دخول', icon: '🏀', name: 'سقوط مرتد',
    desc: 'يسقط من أسفل الشاشة ويرتد كالكرة',
    target: 'any', dur: 1.05,
    apply(L, s, P) {
      wipe(L, ['y', 'opacity'], s, s + 1.05);
      K(L, 'y', s, P.h + 220, 'easeOutBounce'); K(L, 'y', s + 1.05, L.y);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .3, L.opacity);
    }
  },
  {
    id: 'swingIn', cat: 'دخول', icon: '🌀', name: 'دخول متأرجح',
    desc: 'يدخل مع تأرجح دوراني خفيف',
    target: 'any', dur: .75,
    apply(L, s, P) {
      wipe(L, ['rotation', 'opacity'], s, s + .75);
      K(L, 'rotation', s, -28, 'easeOutBack'); K(L, 'rotation', s + .75, L.rotation);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .5, L.opacity);
    }
  },
  {
    id: 'rotateIn', cat: 'دخول', icon: '🌪️', name: 'دوران وتكبير',
    desc: 'يدور 180 درجة ويكبر حتى يستقر',
    target: 'any', dur: .7,
    apply(L, s, P) {
      wipe(L, ['rotation', 'scaleX', 'scaleY', 'opacity'], s, s + .7);
      K(L, 'rotation', s, L.rotation - 180, 'easeOutCubic'); K(L, 'rotation', s + .7, L.rotation);
      K(L, 'scaleX', s, .3, 'easeOutCubic'); K(L, 'scaleX', s + .7, L.scaleX);
      K(L, 'scaleY', s, .3, 'easeOutCubic'); K(L, 'scaleY', s + .7, L.scaleY);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .45, L.opacity);
    }
  },
  {
    id: 'flipIn', cat: 'دخول', icon: '🪙', name: 'قلب أفقي',
    desc: 'ينقلب من الحافة مثل بطاقة',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'opacity'], s, s + .6);
      K(L, 'scaleX', s, 0, 'easeOutBack'); K(L, 'scaleX', s + .6, L.scaleX);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .35, L.opacity);
    }
  },

  // ═══════ نصوص ═══════
  {
    id: 'typewriter', cat: 'نصوص', icon: '⌨️', name: 'آلة كاتبة',
    desc: 'يظهر النص حرفاً حرفاً بسلاسة — كلاسيكي في الشرائح',
    target: 'text',
    dur: L => clamp(chars(L) * .05, .8, 4),
    apply(L, s) {
      L.revealMode = 'type'; L.reveal = 1;
      wipe(L, ['reveal'], s, s + clamp(chars(L) * .05, .8, 4));
      K(L, 'reveal', s, 0, 'line'); K(L, 'reveal', s + clamp(chars(L) * .05, .8, 4), 1);
    }
  },
  {
    id: 'letters', cat: 'نصوص', icon: '🔤', name: 'حروف متتابعة',
    desc: 'يظهر كل حرف على حدة بشكل متقطع (خطوات)',
    target: 'text',
    dur: L => clamp(chars(L) * .07, 1, 5),
    apply(L, s) {
      L.revealMode = 'letters'; L.reveal = 1;
      wipe(L, ['reveal'], s, s + clamp(chars(L) * .07, 1, 5));
      K(L, 'reveal', s, 0, 'line'); K(L, 'reveal', s + clamp(chars(L) * .07, 1, 5), 1);
    }
  },
  {
    id: 'waveText', cat: 'نصوص', icon: '🌊', name: 'موجة نصية',
    desc: 'طفو مستمر ناعم للنص صعوداً وهبوطاً',
    target: 'text',
    apply(L, s) {
      L.wave = 16;
      wipe(L, ['opacity'], s, s + .5);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .5, L.opacity);
    }
  },
  {
    id: 'gradientText', cat: 'نصوص', icon: '🎨', name: 'نص متدرج الألوان',
    desc: 'تعبئة النص بتدرج لوني جذاب',
    target: 'text',
    apply(L, s) {
      L.fillType = 'gradient';
      if (!L.color2) L.color2 = '#00d2ff';
      wipe(L, ['opacity'], s, s + .5);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .5, L.opacity);
    }
  },
  {
    id: 'neonText', cat: 'نصوص', icon: '💡', name: 'نص نيون وامض',
    desc: 'توهج نيون يرفرف كإشارة مضيئة',
    target: 'text', dur: 1.4,
    apply(L, s) {
      L.color = '#00e5ff';
      wipe(L, ['glow', 'opacity'], s, s + 1.4);
      K(L, 'glow', s, 0, 'easeInOutSine');
      K(L, 'glow', s + .3, 1, 'easeInOutSine');
      K(L, 'glow', s + .55, .15, 'easeInOutSine');
      K(L, 'glow', s + .8, .95, 'easeInOutSine');
      K(L, 'glow', s + 1.05, .35, 'easeInOutSine');
      K(L, 'glow', s + 1.4, .55);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .4, L.opacity);
    }
  },
  {
    id: 'shadowText', cat: 'نصوص', icon: '🕶️', name: 'ظل ثلاثي الأبعاد',
    desc: 'ظل صلب خلف النص يعطيه عمقاً',
    target: 'text',
    apply(L, s) {
      L.shadow = 10;
      wipe(L, ['opacity'], s, s + .5);
      K(L, 'opacity', s, 0, 'easeOutQuad'); K(L, 'opacity', s + .5, L.opacity);
    }
  },

  // ═══════ تأكيد ═══════
  {
    id: 'pulse', cat: 'تأكيد', icon: '💓', name: 'نبض',
    desc: 'نبضتان متتاليتان — يلفت الانتباه بدون إزعاج',
    target: 'any', dur: 1.2,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'scaleY'], s, s + 1.2);
      const bx = L.scaleX, by = L.scaleY;
      K(L, 'scaleX', s, bx, 'easeInOutSine'); K(L, 'scaleX', s + .3, bx * 1.12, 'easeInOutSine');
      K(L, 'scaleX', s + .6, bx, 'easeInOutSine'); K(L, 'scaleX', s + .9, bx * 1.12, 'easeInOutSine');
      K(L, 'scaleX', s + 1.2, bx);
      K(L, 'scaleY', s, by, 'easeInOutSine'); K(L, 'scaleY', s + .3, by * 1.12, 'easeInOutSine');
      K(L, 'scaleY', s + .6, by, 'easeInOutSine'); K(L, 'scaleY', s + .9, by * 1.12, 'easeInOutSine');
      K(L, 'scaleY', s + 1.2, by);
    }
  },
  {
    id: 'shake', cat: 'تأكيد', icon: '📳', name: 'اهتزاز',
    desc: 'اهتزاز أفقي سريع — للتنبيه أو الصدمة',
    target: 'any', dur: .5,
    apply(L, s, P) {
      wipe(L, ['x'], s, s + .5);
      const bx = L.x;
      const amp = 14, step = .06;
      let v = bx - amp;
      K(L, 'x', s, v, 'line');
      for (let i = 1; i <= 8; i++) {
        v = i % 2 === 1 ? bx + amp : bx - amp;
        K(L, 'x', s + step * i, v, 'line');
      }
      K(L, 'x', s + .5, bx);
    }
  },
  {
    id: 'swing', cat: 'تأكيد', icon: '🔔', name: 'تأرجح',
    desc: 'تأرجح دوراني من جهة لأخرى',
    target: 'any', dur: 1,
    apply(L, s, P) {
      wipe(L, ['rotation'], s, s + 1);
      const br = L.rotation;
      K(L, 'rotation', s, br - 8, 'easeInOutSine');
      K(L, 'rotation', s + .25, br + 8, 'easeInOutSine');
      K(L, 'rotation', s + .5, br - 5, 'easeInOutSine');
      K(L, 'rotation', s + .75, br + 3, 'easeInOutSine');
      K(L, 'rotation', s + 1, br);
    }
  },
  {
    id: 'jello', cat: 'تأكيد', icon: '🍮', name: 'جلو (Jello)',
    desc: 'تشوه مطاطي مرح — حركة شهيرة ومرحة',
    target: 'any', dur: .9,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'scaleY'], s, s + .9);
      const bx = L.scaleX, by = L.scaleY;
      K(L, 'scaleX', s, bx); K(L, 'scaleX', s + .2, bx * 1.28, 'easeInOutQuad');
      K(L, 'scaleX', s + .45, bx * .85, 'easeInOutQuad'); K(L, 'scaleX', s + .7, bx * 1.12, 'easeInOutQuad');
      K(L, 'scaleX', s + .9, bx);
      K(L, 'scaleY', s, by); K(L, 'scaleY', s + .2, by * .72, 'easeInOutQuad');
      K(L, 'scaleY', s + .45, by * 1.18, 'easeInOutQuad'); K(L, 'scaleY', s + .7, by * .94, 'easeInOutQuad');
      K(L, 'scaleY', s + .9, by);
    }
  },
  {
    id: 'heartbeat', cat: 'تأكيد', icon: '💗', name: 'نبض قلب',
    desc: 'نبضتان قويتان ثم استقرار',
    target: 'any', dur: 1,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'scaleY'], s, s + 1);
      const bx = L.scaleX, by = L.scaleY;
      K(L, 'scaleX', s, bx); K(L, 'scaleX', s + .15, bx * 1.22, 'easeOutQuad');
      K(L, 'scaleX', s + .3, bx, 'easeInOutSine'); K(L, 'scaleX', s + .45, bx * 1.14, 'easeOutQuad');
      K(L, 'scaleX', s + 1, bx);
      K(L, 'scaleY', s, by); K(L, 'scaleY', s + .15, by * 1.22, 'easeOutQuad');
      K(L, 'scaleY', s + .3, by, 'easeInOutSine'); K(L, 'scaleY', s + .45, by * 1.14, 'easeOutQuad');
      K(L, 'scaleY', s + 1, by);
    }
  },
  {
    id: 'neonPulse', cat: 'تأكيد', icon: '💜', name: 'توهج نيون',
    desc: 'توهج يرفرف فوق أي عنصر',
    target: 'any', dur: 1.2,
    apply(L, s, P) {
      wipe(L, ['glow'], s, s + 1.2);
      K(L, 'glow', s, 0, 'easeInOutSine');
      K(L, 'glow', s + .3, 1, 'easeInOutSine');
      K(L, 'glow', s + .55, .15, 'easeInOutSine');
      K(L, 'glow', s + .8, .9, 'easeInOutSine');
      K(L, 'glow', s + 1.2, .3);
    }
  },
  {
    id: 'bob', cat: 'تأكيد', icon: '🎈', name: 'طفو مستمر',
    desc: 'يرتفع وينخفض بهدوء طوال مدة التأثير',
    target: 'any', dur: 2,
    apply(L, s, P) {
      wipe(L, ['y'], s, s + 2);
      const by = L.y;
      K(L, 'y', s, by - 14, 'easeInOutSine');
      K(L, 'y', s + .5, by + 14, 'easeInOutSine');
      K(L, 'y', s + 1, by - 14, 'easeInOutSine');
      K(L, 'y', s + 1.5, by + 14, 'easeInOutSine');
      K(L, 'y', s + 2, by);
    }
  },

  // ═══════ خروج ═══════
  {
    id: 'fadeOut', cat: 'خروج', icon: '🌫️', name: 'اختفاء تدريجي',
    desc: 'يتلاشى ببطء حتى يختفي',
    target: 'any', dur: .5,
    apply(L, s, P) {
      wipe(L, ['opacity'], s, s + .5);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .5, 0);
    }
  },
  {
    id: 'slideOutRight', cat: 'خروج', icon: '➡️', name: 'انزلاق لليمين',
    desc: 'ينزلق خارج الشاشة جهة اليمين',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['x', 'opacity'], s, s + .6);
      K(L, 'x', s, L.x, 'easeInCubic'); K(L, 'x', s + .6, P.w + 260);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .45, 0);
    }
  },
  {
    id: 'slideOutLeft', cat: 'خروج', icon: '⬅️', name: 'انزلاق لليسار',
    desc: 'ينزلق خارج الشاشة جهة اليسار',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['x', 'opacity'], s, s + .6);
      K(L, 'x', s, L.x, 'easeInCubic'); K(L, 'x', s + .6, -260);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .45, 0);
    }
  },
  {
    id: 'slideOutTop', cat: 'خروج', icon: '⬆️', name: 'انزلاق للأعلى',
    desc: 'يصعد خارج الشاشة',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['y', 'opacity'], s, s + .6);
      K(L, 'y', s, L.y, 'easeInCubic'); K(L, 'y', s + .6, -260);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .45, 0);
    }
  },
  {
    id: 'slideOutBottom', cat: 'خروج', icon: '⬇️', name: 'انزلاق للأسفل',
    desc: 'يهبط خارج الشاشة',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['y', 'opacity'], s, s + .6);
      K(L, 'y', s, L.y, 'easeInCubic'); K(L, 'y', s + .6, P.h + 260);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .45, 0);
    }
  },
  {
    id: 'zoomOut', cat: 'خروج', icon: '🔎', name: 'تصغير واختفاء',
    desc: 'يتقلص ويختفي في العمق',
    target: 'any', dur: .5,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'scaleY', 'opacity'], s, s + .5);
      K(L, 'scaleX', s, L.scaleX, 'easeInCubic'); K(L, 'scaleX', s + .5, 0);
      K(L, 'scaleY', s, L.scaleY, 'easeInCubic'); K(L, 'scaleY', s + .5, 0);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .35, 0);
    }
  },
  {
    id: 'rotateOut', cat: 'خروج', icon: '🌀', name: 'دوران وخروج',
    desc: 'يدور ويتلاشى',
    target: 'any', dur: .6,
    apply(L, s, P) {
      wipe(L, ['rotation', 'opacity'], s, s + .6);
      K(L, 'rotation', s, L.rotation, 'easeInCubic'); K(L, 'rotation', s + .6, L.rotation + 180);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .4, 0);
    }
  },
  {
    id: 'flipOut', cat: 'خروج', icon: '🪙', name: 'قلب واختفاء',
    desc: 'ينقلب على حافته ويختفي',
    target: 'any', dur: .5,
    apply(L, s, P) {
      wipe(L, ['scaleX', 'opacity'], s, s + .5);
      K(L, 'scaleX', s, L.scaleX, 'easeInCubic'); K(L, 'scaleX', s + .5, 0);
      K(L, 'opacity', s, L.opacity, 'easeInQuad'); K(L, 'opacity', s + .35, 0);
    }
  },
];

export const FX_CATS = ['دخول', 'نصوص', 'تأكيد', 'خروج'];

export function getPreset(id) {
  return PRESETS.find(p => p.id === id);
}

/** مدة التأثير (رقم أو دالة) */
export function presetDur(p, L) {
  return typeof p.dur === 'function' ? p.dur(L) : (p.dur || .6);
}
