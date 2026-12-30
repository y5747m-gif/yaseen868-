// ═══════════════════════════════════════════════════════
// الدروس التعليمية — تعلّم موشن جرافيك خطوة بخطوة
// كل درس يمكنه تنفيذ إجراء حي داخل التطبيق
// ═══════════════════════════════════════════════════════

export const LESSONS = [
  {
    id: 'intro', title: 'ما هو الموشن جرافيك؟', mins: 3,
    body: [
      'الموشن جرافيك هو تحريك العناصر الرسومية (نصوص، أشكال، شعارات، صور) عبر الزمن لإيصال فكرة أو قصة. تجده في الإعلانات، الافتتاحيات، الشروحات التعليمية، وواجهات التطبيقات.',
      'في هذا المحرر نحن نحاكي برامج الاستوديو الاحترافية: كل عنصر يعيش في «طبقة» (Layer)، والطبقات مرتبة فوق بعضها، وكل حركة تُبنى بـ«مفاتيح حركة» (Keyframes) على «الخط الزمني» (Timeline).',
      'الوصفة الأساسية لأي حركة: حدّد النقطة الابتدائية، حدّد النقطة النهائية، ثم اختر «التخفيف» (Easing) الذي يجعل الحركة طبيعية بدل أن تكون ميكانيكية.',
    ],
    tips: ['ابدأ بحركة واحدة بسيطة لكل عنصر، ثم أضف الحركات تدريجياً.', 'كلما زادت مدة الحركة عن ثانيتين أصبحت بطيئة ما لم يكن ذلك مقصوداً.'],
    actions: [
      { label: '🎬 افتح قالب «عنوان افتتاحي»', fn: 'template:intro' },
    ],
  },
  {
    id: 'principles', title: 'مبادئ الحركة الاثنا عشر', mins: 5,
    body: [
      'هذه المبادئ وضعها خبراء ديزني (Frank Thomas و Ollie Johnston) وهي سرّ أي حركة تبدو «حية»:',
      '١) التخفيف (Slow In / Slow Out): لا شيء يبدأ ويتوقف فوراً — كل حركة تتسارع ثم تتباطأ. ٢) التوقع (Anticipation): قبل أن يقفز العنصر، انكمش قليلاً كاستعداد. ٣) التتابع (Follow Through): بعد التوقف، يكمل العنصر قليلاً ثم يستقر. ٤) المبالغة (Exaggeration): كبّر الحركة أكثر مما تتصور — الشاشة صغيرة. ٥) الجاذبية: الأشياء تسقط بتسارع وترتد بتباطؤ.',
      'بقية المبادئ (الاستيفاء، الإيقاع، العمق، الجاذبية، التوقيت، التعبيرية...) ستلمسها عملياً كلما استخدمت تأثيراً جاهزاً ثم عدّلت مفاتيحه بنفسك.',
    ],
    tips: ['جرّب تغيير التخفيف من «خطي» إلى «تباطؤ خارج» على أي مفتاح وانظر الفرق فوراً.'],
    actions: [],
  },
  {
    id: 'timing', title: 'التايمنج والإيقاع', mins: 4,
    body: [
      'التايمنج هو عدد الإطارات بين الحركات. حركة من ١٢ إطاراً تبدو سريعة وحادة، بينما نفس الحركة في ٦٠ إطاراً تبدو فاخرة وثقيلة.',
      'القاعدة الذهبية: الحركات القصيرة (٠٫٣–٠٫٦ ثانية) للإيقاع السريع، والحركات الطويلة (١–٢ ثانية) للراحة والتأكيد. تحريك عنصر واحد بحركتين سريعتين ثم وقفة = إيقاع احترافي.',
    ],
    tips: ['اجعل دخول العناصر متتابعاً (Stagger): كل عنصر يدخل بعد السابق بـ ٠٫١٥ ثانية تقريباً.'],
    actions: [
      { label: '🧪 أنشئ مشهد تجربة: خطي مقابل تباطؤ', fn: 'experiment:easing' },
    ],
  },
  {
    id: 'keyframes', title: 'مفاتيح الحركة (Keyframes)', mins: 5,
    body: [
      'المفتاح هو «صورة مجمدة» من خصائص العنصر عند لحظة معينة. المحرر يرسم ما بين المفاتيح تلقائياً (Interpolation).',
      'في الخط الزمني: حرّك مؤشر التشغيل، غيّر قيمة الخاصية (أو استخدم زر ◆ عند المؤشر) فيُنشأ مفتاح جديد. اسحب الماسات الصغيرة لتغيير توقيتها، وانقر عليها لتغيير التخفيف.',
      'جرب: انقر على أي ماس مربع الشكل في ممرات خصائص الطبقة، وغيّر «التخفيف» من قائمة «المفتاح المحدد».',
    ],
    tips: ['لا تنسَ وضع المفتاح الأول في الزمن ٠ وإلا ظهرت الحركة فجأة أثناء التشغيل.'],
    actions: [
      { label: '✍️ أنشئ نصاً بمفتاحين يدويين', fn: 'experiment:keys' },
    ],
  },
  {
    id: 'effects', title: 'مكتبة التأثيرات الجاهزة', mins: 4,
    body: [
      'التأثيرات الجاهزة هي حركات احترافية مبنية مسبقاً بمفاتيح وتخفيف مدروس — اختر طبقة ثم اضغط على التأثير من تبويب «التأثيرات».',
      'التأثير يُطبق عند موضع مؤشر التشغيل الحالي، ويستهدف الخصائص المشتركة: الدخول (ظهور، انزلاق، تكبير)، التأكيد (نبض، اهتزاز، توهج)، الخروج، وتأثيرات النصوص مثل الآلة الكاتبة.',
      'بعد التطبيق يمكنك سحب مفاتيحه على الخط الزمني أو تعديل قيمها من «الخصائص» — هكذا تتعلم كيف تُبنى الحركة من الداخل.',
    ],
    tips: ['تأثير «نبض» على زر الدعوة لاتخاذ إجراء (CTA) يرفع نسبة النقر بشكل ملموس.'],
    actions: [
      { label: '⌨️ أضف نصاً وطبّق عليه «آلة كاتبة»', fn: 'experiment:typewriter' },
    ],
  },
  {
    id: 'kinetic', title: 'الكتابة الحركية (Kinetic Typography)', mins: 4,
    body: [
      'تحريك النصوص هو أشهر أنواع الموشن جرافيك: الكلمات تظهر مع الإيقاع الصوتي أو الموسيقى.',
      'أساسياتها: خط واضح عريض، حجم كبير للفكرة الرئيسية، حركة ظهور سريعة (٠٫٣–٠٫٨ ث)، وتأخير بسيط بين السطر والذي يليه.',
      'استخدم «آلة كاتبة» للإحساس الدرامي، و«حروف متتابعة» للعناوين القوية، و«نص نيون» للليالي والإضاءة.',
    ],
    tips: ['لا تحرّك أكثر من ٣ كلمات في نفس اللحظة — العين تحتاج سطوراً قصيرة.'],
    actions: [
      { label: '🔤 جرّب «حروف متتابعة» على نص', fn: 'preset:letters' },
      { label: '💡 جرّب «نص نيون وامض»', fn: 'preset:neonText' },
    ],
  },
  {
    id: 'scene', title: 'تأليف المشهد والألوان', mins: 4,
    body: [
      'المشهد الاحترافي مبني على طبقات: خلفية (لون صلب أو متدرج) ← أشكال زخرفية ← نص رئيسي ← نص ثانوي ← زر أو شعار.',
      'اختر لونين رئيسيين كحد أقصى مع لون محايد للنصوص. التدرج اللطيف في الخلفية يعطي عمقاً دون تشتيت.',
      'استخدم الأشكال الهندسية (دوائر، خطوط، معيّنات) كعناصر بصرية تتحرك ببطء خلف النص — هذا أسلوب شائع في فيديوهات المفسّر (Explainer).',
    ],
    tips: ['حرّك الأشكال الخلفية ببطء (٢–٣ ثوانٍ) وبشكل بسيط — الخلفية يجب ألا تنافس النص على الانتباه.'],
    actions: [
      { label: '🎨 أضف خلفية متدرجة', fn: 'addSolid' },
      { label: '⭐ أضف نجمة نابضة', fn: 'experiment:star' },
    ],
  },
  {
    id: 'final', title: 'المشروع الأخير: إعلان قصير', mins: 6,
    body: [
      'مهمتك: بناء إعلان من ٥–١٠ ثوانٍ لفكرة منتج تمليه على خيالك. الخطوات:',
      '١) افتح قالب «إعلان نصي» أو ابدأ من الصفر. ٢) حدّد الطول من تبويب «المشروع». ٣) رتب الطبقات: خلفية، زخارف، عنوان، سطر ثانٍ، زر. ٤) طبّق تأثيرات دخول متتابعة (Stagger) لكل طبقة. ٥) أضف تأثير تأكيد للزر (نبض). ٦) شغّل المشهد كاملاً وراجع التوقيت. ٧) صدّره فيديو WebM وشاركه.',
      'معايير النجاح: كل عنصر يدخل بحركة مختلفة عن الآخر، لا شيء يظهر فجأة، والوقفات بين الحركات مريحة للعين.',
    ],
    tips: ['شاهد المشهد مع إغلاق عينيك ثم فتحهما — يجب أن «يصحو» كل عنصر في وقته الطبيعي.'],
    actions: [
      { label: '🛍 افتح قالب «إعلان نصي»', fn: 'template:ad' },
      { label: '🎬 صدّر فيديو WebM', fn: 'export:webm' },
    ],
  },
];

let app = null;
export function initLessons(appApi) {
  app = appApi;
  renderLessonList();
  document.getElementById('btnCloseLessons').addEventListener('click', () => {
    document.getElementById('lessonsDrawer').classList.remove('open');
  });
}

export function toggleLessons() {
  document.getElementById('lessonsDrawer').classList.toggle('open');
  renderLessonList();
}

function renderLessonList() {
  const list = document.getElementById('lessonList');
  const content = document.getElementById('lessonContent');
  if (!list) return;
  list.innerHTML = '';
  content.innerHTML = '<div class="lc-empty">📖 اختر درساً من القائمة لبدء التعلّم.<br>كل درس مصحوب بتجربة عملية داخل المحرر.</div>';

  LESSONS.forEach((ls, i) => {
    const item = document.createElement('button');
    item.className = 'lesson-item';
    item.innerHTML = `<span class="l-num">${i + 1}</span><span class="l-title">${ls.title}</span><span class="l-min">${ls.mins} د</span>`;
    item.addEventListener('click', () => {
      list.querySelectorAll('.lesson-item').forEach(x => x.classList.remove('active'));
      item.classList.add('active');
      renderLessonContent(ls);
    });
    list.appendChild(item);
  });
}

function renderLessonContent(ls) {
  const content = document.getElementById('lessonContent');
  let html = `<h2>${ls.title}</h2><div class="lc-min">⏱ ${ls.mins} دقائق قراءة</div>`;
  for (const p of ls.body) html += `<p>${p}</p>`;
  if (ls.tips.length) {
    html += `<div class="lc-tip"><b>💡 نصائح احترافية:</b><br>` + ls.tips.map(t => `• ${t}`).join('<br>') + `</div>`;
  }
  content.innerHTML = html;

  const actions = document.createElement('div');
  actions.className = 'lc-actions';
  for (const a of ls.actions) {
    const b = document.createElement('button');
    b.textContent = a.label;
    b.addEventListener('click', () => runAction(a.fn));
    actions.appendChild(b);
  }
  if (ls.actions.length) content.appendChild(actions);
}

/** تنفيذ إجراء داخل التطبيق */
function runAction(fn) {
  const [kind, arg] = fn.split(':');
  switch (kind) {
    case 'template': app.loadTemplate(arg); break;
    case 'preset': app.applyPresetOrDemo(arg); break;
    case 'addSolid': app.addSolid(); break;
    case 'experiment':
      if (arg === 'easing') app.experimentEasing();
      else if (arg === 'keys') app.experimentKeys();
      else if (arg === 'typewriter') app.experimentTypewriter();
      else if (arg === 'star') app.experimentStar();
      break;
    case 'export': app.exportWebM(); break;
  }
}
