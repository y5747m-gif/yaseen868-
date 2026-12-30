// ═══════════════════════════════════════════════════════
// التصدير — صورة PNG / فيديو WebM / ملف مشروع JSON
// ═══════════════════════════════════════════════════════
import { state, setProject, pushHistory, notifyChange } from './state.js';
import { renderStage } from './renderer.js';
import { fmtTime } from './timeline.js';

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}

const safeName = () => (state.project.name || 'the-best-effect').replace(/[^\w؀-ۿ-]+/g, '-');

// ── PNG ──
export function exportPNG() {
  const P = state.project;
  const canvas = document.createElement('canvas');
  canvas.width = P.w; canvas.height = P.h;
  renderStage(canvas, P, state.time, { editor: false });
  canvas.toBlob(blob => {
    if (blob) {
      download(blob, `${safeName()}-${fmtTime(state.time).replace(/[:.]/g, '-')}.png`);
      window.dispatchEvent(new Event('tbe:toast'));
    }
  }, 'image/png');
}

// ── WebM ──
let exporting = false;

export function exportWebM(onDone) {
  if (exporting) return;
  const P = state.project;
  const canvas = document.createElement('canvas');
  canvas.width = P.w; canvas.height = P.h;
  const ctx = canvas.getContext('2d');

  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  if (!mime) {
    window.dispatchEvent(new CustomEvent('tbe:toast', { detail: { text: 'المتصفح لا يدعم تسجيل الفيديو', err: true } }));
    return;
  }

  exporting = true;
  window.dispatchEvent(new CustomEvent('tbe:export', { detail: { active: true, progress: 0 } }));

  const stream = canvas.captureStream(P.fps);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    exporting = false;
    window.dispatchEvent(new CustomEvent('tbe:export', { detail: { active: false, progress: 1 } }));
    const blob = new Blob(chunks, { type: 'video/webm' });
    download(blob, `${safeName()}.webm`);
    window.dispatchEvent(new CustomEvent('tbe:toast', { detail: { text: 'تم تصدير الفيديو بنجاح 🎬' } }));
    if (onDone) onDone();
  };

  rec.start(200);
  const t0 = performance.now();
  const dur = P.duration;
  function step() {
    const el = (performance.now() - t0) / 1000;
    if (el >= dur) {
      renderStage(ctx, P, dur, { editor: false });
      setTimeout(() => rec.stop(), 80);
      return;
    }
    renderStage(ctx, P, el, { editor: false });
    window.dispatchEvent(new CustomEvent('tbe:export', { detail: { active: true, progress: el / dur } }));
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── JSON ──
export function exportJSON() {
  const blob = new Blob([JSON.stringify(state.project, null, 2)], { type: 'application/json' });
  download(blob, `${safeName()}.json`);
  window.dispatchEvent(new CustomEvent('tbe:toast', { detail: { text: 'تم تنزيل ملف المشروع 💾' } }));
}

export function importJSONFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const p = JSON.parse(reader.result);
      if (!p || !Array.isArray(p.layers) || !p.w || !p.h) throw new Error('bad');
      pushHistory();
      setProject(p);
      notifyChange();
      window.dispatchEvent(new CustomEvent('tbe:toast', { detail: { text: 'تم استيراد المشروع بنجاح ✓' } }));
    } catch (e) {
      window.dispatchEvent(new CustomEvent('tbe:toast', { detail: { text: 'ملف غير صالح — تأكد أنه ملف مشروع من The best Effect', err: true } }));
    }
  };
  reader.readAsText(file);
}
