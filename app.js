// Recora — a personal, browser-only Loom-style recorder.
// Everything runs locally: capture with getDisplayMedia/getUserMedia, compose on a canvas,
// record with MediaRecorder, store in IndexedDB, trim/convert with ffmpeg.wasm (loaded on demand).

import { drawBoard, boardDown, boardMove, boardUp, boardWheel, addImage, buildToolbar, attachBoard, closeEditor as closeBoardEditor } from './board.js';
import { initExport } from './ai.js';
import { withBackground, initBackgroundPicker } from './bg.js';
import { initLinks } from './links.js';
import { tr } from './i18n.js';
import { initWeb, openPrompter } from './pwa.js';
import { ADHKAR } from './adhkar.js';
import { initLock, shareReady, shareToDrive } from './share.js';

/* ------------------------------------------------------------------ i18n */
const I18N = {
  ar: {
    show_bubble: 'اعرض الكاميرا العايمة وابدأ', skip_bubble: 'ابدأ من غيرها',
    share: 'لينك مشاركة', share_setup: 'لينك المشاركة محتاج إعداد Google مرة واحدة، لسه ما اتعملش.', share_uploading: 'برفع الفيديو على Google Drive…',
    share_done: 'اللينك اتنسخ ✓ أي حد معاه يقدر يتفرج', share_link: 'لينك الفيديو', share_failed: 'المشاركة فشلت: {msg}',
    nav_record: 'تسجيل جديد', nav_library: 'مكتبتي', lang_btn: 'English',
    no_screen: 'المتصفح ده مش بيدعم تسجيل الشاشة (غالبًا موبايل). تقدر تسجّل بالكاميرا بس، أو افتح الصفحة من Chrome أو Edge على الكمبيوتر.',
    what_to_record: 'هتسجّل إيه؟', mode_screen_cam: 'الشاشة + الكاميرا', mode_screen: 'الشاشة بس', mode_cam: 'الكاميرا بس',
    allow_devices: 'اسمح بالكاميرا والمايك', camera: 'الكاميرا', mic: 'المايك', no_mic: 'بدون مايك', no_cam: 'بدون كاميرا',
    perm_ok: 'تمام، الأجهزة جاهزة', perm_denied: 'المتصفح رفض الإذن. افتح إعدادات الموقع واسمح بالكاميرا والمايك.',
    options: 'الإعدادات', opt_sys_audio: 'صوت الجهاز/التاب (لو متاح)', opt_countdown: 'عدّ تنازلي 3 ثواني',
    opt_mirror: 'عكس صورة الكاميرا (مراية)', bubble_size: 'حجم فقاعة الكاميرا', size_s: 'صغيرة', size_m: 'متوسطة', size_l: 'كبيرة',
    bubble_shape: 'شكل الفقاعة', shape_circle: 'دائرة', shape_rounded: 'مربع بحواف ناعمة', quality: 'الجودة', format: 'صيغة الملف',
    fmt_mp4: 'MP4 (يشتغل في أي مكان)', fmt_webm: 'WebM',
    cam_preview: 'معاينة الكاميرا', cam_preview_empty: 'اضغط "اسمح بالكاميرا والمايك" عشان تشوف نفسك هنا',
    start: 'ابدأ التسجيل', start_hint: 'هيطلب منك المتصفح تختار تشارك إيه: الشاشة كلها، نافذة، أو تاب.',
    drag_hint: 'اسحب فقاعة الكاميرا بالماوس لأي مكان', pause: 'إيقاف مؤقت', resume: 'كمّل', stop: 'إنهاء وحفظ',
    hide_cam: 'إخفاء الكاميرا', show_cam: 'إظهار الكاميرا', bubble_size_btn: 'حجم الفقاعة', mute_mic: 'كتم المايك', unmute_mic: 'فتح المايك',
    float_controls: 'تحكم عائم', discard: 'إلغاء التسجيل', discard_confirm: 'متأكد إنك عايز تلغي التسجيل ده من غير ما يتحفظ؟',
    back: '← رجوع للمكتبة', trim: 'قص البداية والنهاية', from: 'من', to: 'إلى', length: 'المدة',
    set_start: 'البداية = اللحظة الحالية', set_end: 'النهاية = اللحظة الحالية', preview_trim: 'شغّل الجزء المقصوص',
    precise: 'قص دقيق بالثانية (أبطأ لأنه بيعيد الترميز)', save_trim: 'احفظ نسخة مقصوصة', export: 'تصدير',
    download: 'تحميل الفيديو', to_mp4: 'حوّل لـ MP4', delete: 'حذف', delete_confirm: 'تحذف التسجيل ده نهائيًا؟',
    my_recordings: 'تسجيلاتي', lib_empty: 'لسه مفيش تسجيلات. ابدأ أول تسجيل من "تسجيل جديد".',
    lib_note: 'التسجيلات محفوظة جوه المتصفح ده على الجهاز ده بس. لو مسحت بيانات المتصفح هتتمسح، فحمّل اللي محتاجه.',
    rec_name: 'تسجيل', trimmed: 'مقصوص', saved: 'اتحفظ في مكتبتك ✓', storage: 'المساحة المستخدمة: {used} من {total} متاحة',
    need_cam: 'الوضع ده محتاج كاميرا. اسمح بالكاميرا الأول.', share_cancelled: 'اتلغت مشاركة الشاشة.',
    err_generic: 'حصلت مشكلة: {msg}', ff_loading: 'بحمّل أدوات الفيديو (حوالي 32 ميجا، أول مرة بس)…',
    ff_working: 'بشتغل على الفيديو… {p}', ff_done: 'خلصت ✓', ff_failed: 'أداة الفيديو فشلت: {msg}',
    trim_nothing: 'حرّك بداية أو نهاية القص الأول.', no_audio_note: 'من غير صوت', pip_unsupported: 'التحكم العائم شغال في Chrome وEdge الحديثين بس.',
    pip_title: 'Recora', recording: 'بيسجّل', paused: 'متوقف مؤقتًا', open: 'فتح',
    meta: '{date} · {dur} · {size} · {fmt}', converting_hint: 'التحويل بيعيد ترميز الفيديو، فممكن ياخد وقت قريب من طول الفيديو.',
  },
  en: {
    show_bubble: 'Show floating camera & start', skip_bubble: 'Start without it',
    share: 'Share link', share_setup: 'Share links need a one-time Google setup that has not been done yet.', share_uploading: 'Uploading to Google Drive…',
    share_done: 'Link copied ✓ anyone with it can watch', share_link: 'Video link', share_failed: 'Sharing failed: {msg}',
    nav_record: 'Record', nav_library: 'My library', lang_btn: 'العربية',
    no_screen: "This browser can't record the screen (probably a phone). You can still record with the camera only, or open this page in Chrome or Edge on a computer.",
    what_to_record: 'What do you want to record?', mode_screen_cam: 'Screen + camera', mode_screen: 'Screen only', mode_cam: 'Camera only',
    allow_devices: 'Allow camera & mic', camera: 'Camera', mic: 'Microphone', no_mic: 'No microphone', no_cam: 'No camera',
    perm_ok: 'Devices are ready', perm_denied: 'The browser blocked access. Open the site settings and allow camera and microphone.',
    options: 'Options', opt_sys_audio: 'System / tab audio (when available)', opt_countdown: '3-second countdown',
    opt_mirror: 'Mirror the camera', bubble_size: 'Camera bubble size', size_s: 'Small', size_m: 'Medium', size_l: 'Large',
    bubble_shape: 'Bubble shape', shape_circle: 'Circle', shape_rounded: 'Rounded square', quality: 'Quality', format: 'File format',
    fmt_mp4: 'MP4 (plays everywhere)', fmt_webm: 'WebM',
    cam_preview: 'Camera preview', cam_preview_empty: 'Click "Allow camera & mic" to see yourself here',
    start: 'Start recording', start_hint: 'Your browser will ask what to share: the whole screen, a window, or a tab.',
    drag_hint: 'Drag the camera bubble anywhere', pause: 'Pause', resume: 'Resume', stop: 'Finish & save',
    hide_cam: 'Hide camera', show_cam: 'Show camera', bubble_size_btn: 'Bubble size', mute_mic: 'Mute mic', unmute_mic: 'Unmute mic',
    float_controls: 'Floating controls', discard: 'Discard', discard_confirm: 'Discard this recording without saving it?',
    back: '← Back to library', trim: 'Trim start & end', from: 'From', to: 'To', length: 'Length',
    set_start: 'Start = current time', set_end: 'End = current time', preview_trim: 'Play trimmed part',
    precise: 'Frame-accurate trim (slower, re-encodes)', save_trim: 'Save trimmed copy', export: 'Export',
    download: 'Download video', to_mp4: 'Convert to MP4', delete: 'Delete', delete_confirm: 'Delete this recording for good?',
    my_recordings: 'My recordings', lib_empty: 'No recordings yet. Start your first one from "New recording".',
    lib_note: "Recordings are stored inside this browser on this device only. Clearing browser data deletes them, so download what you need.",
    rec_name: 'Recording', trimmed: 'trimmed', saved: 'Saved to your library ✓', storage: 'Storage used: {used} of {total} available',
    need_cam: 'This mode needs a camera. Allow the camera first.', share_cancelled: 'Screen sharing was cancelled.',
    err_generic: 'Something went wrong: {msg}', ff_loading: 'Loading video tools (about 32 MB, first time only)…',
    ff_working: 'Processing video… {p}', ff_done: 'Done ✓', ff_failed: 'Video tool failed: {msg}',
    trim_nothing: 'Move the trim start or end first.', no_audio_note: 'no audio', pip_unsupported: 'Floating controls work in recent Chrome and Edge only.',
    pip_title: 'Recora', recording: 'Recording', paused: 'Paused', open: 'Open',
    meta: '{date} · {dur} · {size} · {fmt}', converting_hint: 'Converting re-encodes the video, so it can take about as long as the video itself.',
  },
};
let lang = localStorage.getItem('zrec-lang') || 'ar';
const t = (k, vars = {}) => (I18N[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $('#langBtn').textContent = t('lang_btn');
  populateFormats();
  refreshStageButtons();
  if (currentView === 'library') renderLibrary();
  if (editorRec) updateEditorMeta();
  if (!hasDevicePermission) fillDeviceSelectsPlaceholders();
  if (permKey) $('#permState').textContent = t(permKey);
  if (!canScreen) document.querySelector('[data-i18n="start_hint"]').textContent = tr('المتصفح هيطلب منك الكاميرا والمايك، وبعدين التسجيل يبدأ.');
  if (typeof tick === 'function' && ready) { tick(); refreshWidgets(); window.desktop?.setLang?.(lang); }
}

/* --------------------------------------------------------------- helpers */
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtTime = (s) => {
  s = Math.max(0, s || 0);
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  const h = Math.floor(m / 60);
  return h ? `${h}:${String(m % 60).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};
const fmtTimeFine = (s) => { s = Math.max(0, s || 0); return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
const iso = (x) => `\u2068${x}\u2069`; // keep LTR bits (sizes, codecs) readable inside Arabic text
const fmtSize = (b) => iso(b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const extFor = (mime) => (mime.includes('mp4') ? 'mp4' : 'webm');
const safeName = (n) => (n || 'recording').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 120) || 'recording';
let toastTimer;
function toast(msg, isErr = false) {
  const el = $('#toast');
  el.textContent = msg; el.classList.toggle('err', isErr); el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), isErr ? 6000 : 3000);
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
function defaultName() {
  const d = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date());
  return `${t('rec_name')} – ${d}`;
}

/* ------------------------------------------------------------- IndexedDB */
const DB_NAME = 'zyash-rec', STORE = 'recordings';
let dbPromise;
function db() {
  dbPromise ??= new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
  return dbPromise;
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction(STORE, mode);
    const r = fn(tx.objectStore(STORE));
    tx.oncomplete = () => res(r?.result);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}
const dbPut = (rec) => idb('readwrite', (s) => s.put(rec));
const dbGet = (id) => idb('readonly', (s) => s.get(id));
const dbDelete = (id) => idb('readwrite', (s) => s.delete(id));
const dbAll = () => idb('readonly', (s) => s.getAll());

let marks = [];
async function saveRecording({ blob, mime, duration, thumb, name, width, height, hasAudio }) {
  const rec = { id: crypto.randomUUID(), name: name || defaultName(), createdAt: Date.now(), markers: marks.splice(0), duration, size: blob.size, mime, thumb, width, height, hasAudio, blob };
  await dbPut(rec);
  if (window.desktop) {
    try {
      const { file, drive } = await window.desktop.recordsSave({ name: rec.name, ext: extFor(rec.mime), data: await blob.arrayBuffer() });
      rec.drivePath = file; await dbPut(rec);
      setTimeout(() => toast(`${drive ? 'اتحفظ على Drive' : 'اتحفظ على الجهاز (Drive مش موجود)'}: ${iso(file)}`, !drive), 100);
    } catch (e) { console.error(e); setTimeout(() => toast(t('err_generic', { msg: e.message }), true), 100); }
  }
  if (globalThis.chrome?.downloads) {
    const url = URL.createObjectURL(blob);
    chrome.downloads.download({ url, filename: `Sabry Records/${safeName(rec.name).replace(/[~<>:"|?*\u200e\u200f\u061c\u2066-\u2069]/g, '-')}.${extFor(rec.mime)}`, conflictAction: 'uniquify', saveAs: false })
      .catch((e) => console.error(e)).finally(() => setTimeout(() => URL.revokeObjectURL(url), 60_000));
  }
  navigator.storage?.persist?.().catch(() => {});
  return rec;
}

/* ------------------------------------------------------------ navigation */
// A phone that dims or locks stops the recording, so hold the screen on while on the stage.
let wake = null;
async function keepAwake(on) {
  try {
    if (on && !wake) wake = await navigator.wakeLock?.request('screen');
    if (!on) { wake?.release(); wake = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && currentView === 'stage') { wake = null; keepAwake(true); } });
let currentView = 'setup';
let ready = false; // set once the shell below is wired
function show(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.view === view || (view === 'editor' && b.dataset.view === 'library')));
  if (view === 'library') renderLibrary();
  if (view !== 'editor') closeEditor();
  onView(view);
  keepAwake(view === 'stage');
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
  if (rec) { toast(t('recording')); return; }
  show(b.dataset.view);
}));
$('#langBtn').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('zrec-lang', lang); applyLang(); });

/* ---------------------------------------------------------------- setup */
const canScreen = !!navigator.mediaDevices?.getDisplayMedia;
if (!canScreen) {
  $('#noScreenNote').classList.remove('hidden');
  document.querySelectorAll('input[name=mode]').forEach((r) => { if (r.value !== 'cam' && r.value !== 'board') r.disabled = true; else if (r.value === 'cam') r.checked = true; });
}
const mode = () => document.querySelector('input[name=mode]:checked').value;

const MIME_CANDIDATES = {
  mp4: ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4'],
  webm: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
};
const supported = (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m);
const pickMime = (fmt) => MIME_CANDIDATES[fmt].find(supported);
function populateFormats() {
  const sel = $('#formatSelect'); const prev = sel.value || localStorage.getItem('zrec-fmt');
  sel.innerHTML = '';
  for (const fmt of ['mp4', 'webm']) {
    if (pickMime(fmt)) sel.append(new Option(t(`fmt_${fmt}`), fmt));
  }
  if (prev && [...sel.options].some((o) => o.value === prev)) sel.value = prev;
}
$('#formatSelect').addEventListener('change', (e) => localStorage.setItem('zrec-fmt', e.target.value));

// Persist simple options
const PERSIST = ['optSysAudio', 'optCountdown', 'optMirror', 'bubbleSize', 'bubbleShape', 'quality'];
for (const id of PERSIST) {
  const el = $(`#${id}`); const saved = localStorage.getItem(`zrec-${id}`);
  if (saved !== null) { if (el.type === 'checkbox') el.checked = saved === '1'; else el.value = saved; }
  el.addEventListener('change', () => localStorage.setItem(`zrec-${id}`, el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value));
}
document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', updateModeUI));
function updateModeUI() { $('#camField').style.opacity = mode() === 'screen' ? 0.5 : 1; }

let hasDevicePermission = false, permKey = '';
function setPerm(k) { permKey = k; $('#permState').textContent = k ? t(k) : ''; }
let previewCamStream = null, previewMicStream = null, meterRaf = 0, meterCtx = null;
function fillDeviceSelectsPlaceholders() {
  for (const [sel, key] of [['#camSelect', 'no_cam'], ['#micSelect', 'no_mic']]) {
    const s = $(sel);
    if (!s.options.length || s.options[0].value === '') { s.innerHTML = ''; s.append(new Option(t(key), '')); }
  }
}
// Phone-as-webcam and other virtual cameras should never be the default over the laptop's own camera.
const PHONE_CAM = /virtual|phone|mobile|droidcam|iriun|camo|epoccam|obs|galaxy|iphone|android/i;
const onPhone = !navigator.mediaDevices?.getDisplayMedia;
// On a phone the front camera comes first; on a computer, the built-in webcam.
const byLaptopFirst = (a, b) => (onPhone ? /front|user|أمام/i.test(b.label) - /front|user|أمام/i.test(a.label) : PHONE_CAM.test(a.label) - PHONE_CAM.test(b.label));
async function listDevices() {
  const devs = await navigator.mediaDevices.enumerateDevices();
  const fill = (sel, kind, noneKey) => {
    const s = $(sel); const prev = s.value || localStorage.getItem(`zrec-${kind}`);
    s.innerHTML = '';
    devs.filter((d) => d.kind === kind).sort(kind === 'videoinput' ? byLaptopFirst : () => 0).forEach((d, i) => s.append(new Option(d.label || `${kind} ${i + 1}`, d.deviceId)));
    s.append(new Option(t(noneKey), ''));
    if (prev !== null && [...s.options].some((o) => o.value === prev)) s.value = prev;
  };
  fill('#camSelect', 'videoinput', 'no_cam');
  fill('#micSelect', 'audioinput', 'no_mic');
}
async function requestDevices() {
  try {
    const laptop = (await navigator.mediaDevices.enumerateDevices()).find((d) => d.kind === 'videoinput' && d.label && !PHONE_CAM.test(d.label));
    const s = await navigator.mediaDevices.getUserMedia({ video: laptop ? { deviceId: { exact: laptop.deviceId } } : true, audio: true }).catch(() => navigator.mediaDevices.getUserMedia({ audio: true }));
    s.getTracks().forEach((tr) => tr.stop());
    hasDevicePermission = true;
    await listDevices();
    setPerm('perm_ok');
    $('#permBtn').classList.add('hidden');
    await startPreviews();
  } catch (e) {
    console.warn(e);
    setPerm('perm_denied');
  }
}
$('#permBtn').addEventListener('click', requestDevices);
$('#camSelect').addEventListener('change', (e) => { localStorage.setItem('zrec-videoinput', e.target.value); startPreviews(); });
$('#micSelect').addEventListener('change', (e) => { localStorage.setItem('zrec-audioinput', e.target.value); startPreviews(); });
$('#optMirror').addEventListener('change', () => $('.cam-preview-wrap').classList.toggle('mirror', $('#optMirror').checked));

let previewBg = null, previewRun = 0;
function stopPreviews() {
  previewRun += 1; previewBg?.stop(); previewBg = null;
  previewCamStream?.getTracks().forEach((tr) => tr.stop());
  previewMicStream?.getTracks().forEach((tr) => tr.stop());
  previewCamStream = previewMicStream = null;
  cancelAnimationFrame(meterRaf);
  meterCtx?.close().catch(() => {}); meterCtx = null;
  $('#micMeter').style.width = '0';
  $('.cam-preview-wrap').classList.remove('on');
}
async function startPreviews() {
  stopPreviews();
  if (!hasDevicePermission || currentView !== 'setup') return;
  const camId = $('#camSelect').value, micId = $('#micSelect').value;
  try {
    if (camId) {
      previewCamStream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: camId }, width: { ideal: 640 }, height: { ideal: 480 } } });
      const run = previewRun;
      const bg = await withBackground(previewCamStream, { mirror: $('#optMirror').checked });
      if (run !== previewRun) { bg.stop(); return; }
      previewBg = bg;
      $('#camPreview').srcObject = bg.stream;
      $('.cam-preview-wrap').classList.add('on');
      $('.cam-preview-wrap').classList.toggle('mirror', $('#optMirror').checked);
    }
    if (micId) {
      previewMicStream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: micId } } });
      meterCtx = new AudioContext();
      const an = meterCtx.createAnalyser(); an.fftSize = 512;
      meterCtx.createMediaStreamSource(previewMicStream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const loop = () => {
        an.getByteTimeDomainData(buf);
        let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
        $('#micMeter').style.width = `${Math.min(100, (peak / 128) * 180)}%`;
        meterRaf = requestAnimationFrame(loop);
      };
      loop();
    }
  } catch (e) { console.warn('preview failed', e); }
}

/* ------------------------------------------------------------ recording */
const SIZE_FRAC = { s: 0.2, m: 0.28, l: 0.38 };
let rec = null; // active recording session

// A worker-driven ticker keeps drawing frames even when this tab is in the background
// (main-thread timers and rAF get throttled there).
const tickerURL = new URL('./ticker.js', import.meta.url);

function makeVideo(stream) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.srcObject = stream;
  return v.play().then(() => v);
}

async function startRecording() {
  marks = [];
  if (rec) return;
  const m = mode();
  const wantCam = m !== 'screen' && $('#camSelect').value;
  const micId = $('#micSelect').value;
  if (m === 'cam' && !wantCam) { toast(t('need_cam'), true); return; }
  const quality = +$('#quality').value;
  const fmt = $('#formatSelect').value || 'webm';
  const mime = pickMime(fmt) || pickMime('webm') || '';

  stopPreviews();
  const s = {
    showBoard: m === 'board', mode: m, mime, quality, chunks: [], camVisible: true, micMuted: false,
    bubble: { x: null, y: null, size: $('#bubbleSize').value, shape: $('#bubbleShape').value }, mirror: $('#optMirror').checked,
    elapsedBefore: 0, segStart: 0, paused: false, recording: false, thumb: null,
  };
  try {
    // 1) Screen first (it needs the click's user activation).
    if (m !== 'cam' && m !== 'board') {
      const controller = 'CaptureController' in window ? new CaptureController() : null;
      const opts = {
        video: { frameRate: { ideal: 30 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: $('#optSysAudio').checked, selfBrowserSurface: 'exclude', surfaceSwitching: 'include', systemAudio: 'include', monitorTypeSurfaces: 'include',
      };
      if (controller) opts.controller = controller;
      try {
        s.displayStream = await navigator.mediaDevices.getDisplayMedia(opts);
      } catch (e) {
        if (e.name === 'NotAllowedError' || e.name === 'AbortError') { toast(t('share_cancelled')); startPreviews(); return; }
        throw e;
      }
      // Stay on this tab so the countdown is visible; the user switches when ready.
      try { controller?.setFocusBehavior?.('no-focus-change'); } catch {}
      s.surface = desktop ? await desktop.sourceType() : s.displayStream.getVideoTracks()[0].getSettings().displaySurface;
      s.displayStream.getVideoTracks()[0].addEventListener('ended', () => { if (rec === s) finishRecording(); });
      s.screenVideo = await makeVideo(s.displayStream);
    }
    // 2) Camera + mic.
    if (wantCam) {
      s.camStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: $('#camSelect').value }, width: { ideal: m === 'cam' ? (quality === 1080 ? 1920 : 1280) : 1280 }, height: { ideal: m === 'cam' ? quality : 720 }, frameRate: { ideal: 30 } },
      });
      s.bg = await withBackground(s.camStream, { mirror: $('#optMirror').checked, onDemand: true });
      s.camVideo = await makeVideo(s.bg.stream);
    }
    if (micId) {
      s.micStream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: micId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    }
  } catch (e) {
    console.error(e); cleanupStreams(s); toast(t('err_generic', { msg: e.message || e.name }), true); startPreviews(); return;
  }

  // 3) Mix audio (mic + system/tab audio) into one track.
  const audioTracks = [];
  const sysAudio = s.displayStream?.getAudioTracks() ?? [];
  if (s.micStream || sysAudio.length) {
    s.audioCtx = new AudioContext();
    s.audioDest = s.audioCtx.createMediaStreamDestination();
    if (s.micStream) {
      s.micGain = s.audioCtx.createGain();
      s.audioCtx.createMediaStreamSource(s.micStream).connect(s.micGain).connect(s.audioDest);
    }
    if (sysAudio.length) {
      s.audioCtx.createMediaStreamSource(new MediaStream(sysAudio)).connect(s.audioDest);
    }
    audioTracks.push(...s.audioDest.stream.getAudioTracks());
  }
  s.hasAudio = audioTracks.length > 0;

  // 4) Canvas compositor.
  const canvas = $('#stageCanvas');
  s.canvas = canvas; s.ctx = canvas.getContext('2d', { alpha: false });
  sizeCanvas(s);
  rec = s;
  show('stage');
  refreshStageButtons();
  s.ticker = new Worker(tickerURL);
  s.ticker.onmessage = () => drawFrame(s);
  s.ticker.postMessage(1000 / 30);
  drawFrame(s);

  const canvasStream = canvas.captureStream(30);
  s.outStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);
  const vbps = quality === 1080 ? 6_000_000 : 3_500_000;
  const recOpts = { videoBitsPerSecond: vbps, audioBitsPerSecond: 128_000, videoKeyFrameIntervalDuration: 1000 };
  if (mime) recOpts.mimeType = mime;
  s.recorder = new MediaRecorder(s.outStream, recOpts);
  s.mime = s.recorder.mimeType || mime || 'video/webm';
  s.recorder.ondataavailable = (e) => { if (e.data?.size) s.chunks.push(e.data); };
  s.recorder.onstop = () => onRecorderStop(s);

  window.addEventListener('beforeunload', beforeUnload);

  // Floating self-view: opening the window needs its own click.
  if (desktop && s.mode !== 'cam' && s.mode !== 'board') {
    floatOn = true;
    await desktop.openFloating({ camId: s.camVideo ? s.camStream.getVideoTracks()[0].getSettings().deviceId : '', size: s.bubble.size, shape: s.bubble.shape, mirror: s.mirror });
    if (rec !== s) return;
  } else if (s.camVideo && s.mode !== 'cam' && s.mode !== 'board' && 'documentPictureInPicture' in window && !pipWin) {
    await askForBubble();
    if (rec !== s) return;
  }

  // 5) Countdown, then go.
  if ($('#optCountdown').checked) {
    const cd = $('#countdown'); cd.classList.remove('hidden');
    for (let i = 3; i >= 1; i--) { cd.textContent = i; await sleep(1000); if (rec !== s) return; }
    cd.classList.add('hidden');
  }
  if (rec !== s) return;
  if (floatOn) desktop.hideMain();
  s.recorder.start(1000);
  s.recording = true; s.segStart = performance.now();
  s.timerInt = setInterval(() => updateTimer(s), 250);
  setTimeout(() => { if (rec === s) captureThumb(s); }, 1200);
  refreshStageButtons();
}
$('#startBtn').addEventListener('click', startRecording);

function sizeCanvas(s) {
  let w, h;
  if (s.mode === 'cam' && s.camVideo && s.camVideo.videoHeight > s.camVideo.videoWidth) {
    w = s.quality; h = Math.round((w * 16) / 9); // a phone held upright records an upright video
  } else if (s.mode === 'cam' || s.mode === 'board') {
    h = s.quality; w = Math.round((h * 16) / 9);
  } else {
    const st = s.displayStream.getVideoTracks()[0].getSettings();
    const sw = s.screenVideo.videoWidth || st.width || 1920, sh = s.screenVideo.videoHeight || st.height || 1080;
    const scale = Math.min(1, s.quality / Math.min(sw, sh) * (sw >= sh ? 1 : 1));
    // Limit by the short side (1080p / 720p), keep aspect.
    w = Math.round(sw * scale); h = Math.round(sh * scale);
  }
  s.canvas.width = w - (w % 2); s.canvas.height = h - (h % 2);
}

function bubbleGeom(s) {
  const W = s.canvas.width, H = s.canvas.height;
  const d = Math.round(Math.min(W, H) * SIZE_FRAC[s.bubble.size]);
  const margin = Math.round(Math.min(W, H) * 0.035);
  if (s.bubble.x === null) { s.bubble.x = (margin + d / 2) / W; s.bubble.y = (H - margin - d / 2) / H; }
  let cx = s.bubble.x * W, cy = s.bubble.y * H;
  cx = Math.min(W - d / 2, Math.max(d / 2, cx)); cy = Math.min(H - d / 2, Math.max(d / 2, cy));
  return { cx, cy, d };
}

function drawCover(ctx, video, x, y, w, h, mirror) {
  rec?.bg?.keepAlive();
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw || !vh) return;
  const scale = Math.max(w / vw, h / vh);
  const sw = w / scale, sh = h / scale, sx = (vw - sw) / 2, sy = (vh - sh) / 2;
  ctx.save();
  if (mirror) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h); }
  else ctx.drawImage(video, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}
function roundedPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
}

function drawFrame(s) {
  const { ctx, canvas } = s; const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (s.mode === 'cam') {
    if (s.camVideo) drawCover(ctx, s.camVideo, 0, 0, W, H, s.mirror);
    return;
  }
  const v = s.screenVideo;
  if (s.showBoard) drawBoard(ctx, canvas);
  else if (v?.videoWidth) {
    const scale = Math.min(W / v.videoWidth, H / v.videoHeight);
    const dw = v.videoWidth * scale, dh = v.videoHeight * scale;
    ctx.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }
  const floatingInShot = !s.showBoard && s.surface === 'monitor' && (pipWin || floatOn);
  if (s.camVideo && s.camVisible && !floatingInShot) {
    const { cx, cy, d } = bubbleGeom(s);
    const x = cx - d / 2, y = cy - d / 2;
    const r = s.bubble.shape === 'circle' ? d / 2 : d * 0.18;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = d * 0.06;
    roundedPath(ctx, x, y, d, d, r); ctx.fillStyle = '#111'; ctx.fill();
    ctx.restore();
    ctx.save(); roundedPath(ctx, x, y, d, d, r); ctx.clip();
    drawCover(ctx, s.camVideo, x, y, d, d, s.mirror);
    ctx.restore();
    ctx.save(); roundedPath(ctx, x, y, d, d, r); ctx.lineWidth = Math.max(3, d * 0.02); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.restore();
  }
}

function elapsed(s) { return s.elapsedBefore + (s.recording && !s.paused ? (performance.now() - s.segStart) / 1000 : 0); }
function updateTimer(s) {
  syncFloat();
  $('#timer').textContent = fmtTime(elapsed(s));
  if (pipWin) { const el = pipWin.document.getElementById('pt'); if (el) el.textContent = fmtTime(elapsed(s)); }
}
function captureThumb(s) {
  try {
    const c = document.createElement('canvas'); const w = 480; c.width = w; c.height = Math.round((w * s.canvas.height) / s.canvas.width);
    c.getContext('2d').drawImage(s.canvas, 0, 0, c.width, c.height);
    s.thumb = c.toDataURL('image/jpeg', 0.72);
  } catch {}
}

function togglePause() {
  const s = rec; if (!s?.recording) return;
  if (!s.paused) { s.recorder.pause(); s.elapsedBefore = elapsed(s); s.paused = true; }
  else { s.recorder.resume(); s.segStart = performance.now(); s.paused = false; }
  refreshStageButtons();
}
function toggleCam() { if (!rec) return; rec.camVisible = !rec.camVisible; refreshStageButtons(); }
function cycleSize() { if (!rec) return; const order = ['s', 'm', 'l']; rec.bubble.size = order[(order.indexOf(rec.bubble.size) + 1) % 3]; }
function toggleBoard() {
  const s = rec; if (!s || s.mode === 'board' || s.mode === 'cam') return;
  closeBoardEditor(); s.showBoard = !s.showBoard;
  if (desktop && s.showBoard) desktop.showMain();
  if (desktop && !s.showBoard) desktop.hideMain();
  refreshStageButtons();
}
buildToolbar($('#boardBar'), $('#stageCanvas'));
var resetCaptions = initExport({ getRecording: () => editorRec, download: (b, f) => downloadBlob(b, f), toast: (m, e) => toast(m, e), name: (r) => safeName(r.name) });
document.addEventListener('paste', (e) => { if (rec?.showBoard || currentView === 'board') addImage([...e.clipboardData.files][0]); });
function toggleMic() { if (!rec?.micGain) return; rec.micMuted = !rec.micMuted; rec.micGain.gain.value = rec.micMuted ? 0 : 1; refreshStageButtons(); }

function refreshStageButtons() {
  const s = rec;
  syncFloat();
  $('#boardBar').classList.toggle('hidden', currentView === 'board' ? false : !s?.showBoard);
  $('#boardBtn').classList.toggle('hidden', !s || s.mode === 'board' || s.mode === 'cam');
  $('#boardBtn').textContent = s?.showBoard ? 'ارجع للشاشة' : 'وايت بورد';
  $('#pauseBtn').textContent = s?.paused ? t('resume') : t('pause');
  $('#pauseBtn').disabled = !s?.recording;
  $('#stopBtn').disabled = !s?.recording;
  $('#recIndicator').className = `rec-dot ${s?.paused ? 'paused' : 'live'}`;
  $('#camToggleBtn').textContent = s && !s.camVisible ? t('show_cam') : t('hide_cam');
  $('#camToggleBtn').classList.toggle('hidden', !s?.camVideo || s.mode === 'cam');
  $('#sizeCycleBtn').classList.toggle('hidden', !s?.camVideo || s.mode === 'cam');
  $('#micToggleBtn').textContent = s?.micMuted ? t('unmute_mic') : t('mute_mic');
  $('#micToggleBtn').classList.toggle('hidden', !s?.micGain);
  $('.stage-hint').classList.toggle('hidden', !s?.camVideo || s.mode === 'cam' || s.showBoard);
  if (pipWin) {
    const d = pipWin.document;
    const pv = d.getElementById('pv'); if (pv) pv.style.visibility = s && !s.camVisible ? 'hidden' : 'visible';
    d.getElementById('pp').textContent = s?.paused ? t('resume') : t('pause');
    d.getElementById('ps').textContent = t('stop');
    d.getElementById('pd').className = `dot ${s?.paused ? 'paused' : ''}`;
  }
}
$('#pauseBtn').addEventListener('click', togglePause);
$('#stopBtn').addEventListener('click', () => finishRecording());
$('#camToggleBtn').addEventListener('click', toggleCam);
$('#sizeCycleBtn').addEventListener('click', cycleSize);
$('#micToggleBtn').addEventListener('click', toggleMic);
$('#boardBtn').addEventListener('click', toggleBoard);
$('#discardBtn').addEventListener('click', () => { if (rec && confirm(t('discard_confirm'))) finishRecording(true); });

// Drag the camera bubble on the live preview.
(() => {
  const canvas = $('#stageCanvas'); let drag = null;
  const toCanvas = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height }; };
  canvas.addEventListener('pointerdown', (e) => {
    const s = rec; if (!s) return;
    if (s.camVideo && s.camVisible && s.mode !== 'cam') {
      const p = toCanvas(e); const { cx, cy, d } = bubbleGeom(s);
      if (Math.hypot(p.x - cx, p.y - cy) <= d / 2 + 6) { drag = { dx: p.x - cx, dy: p.y - cy }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; return; }
    }
    if (s.showBoard) { canvas.setPointerCapture(e.pointerId); boardDown(e, canvas); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const s = rec; if (!s) return; const p = toCanvas(e);
    if (s.showBoard && !drag) boardMove(e, canvas);
    if (drag) { s.bubble.x = (p.x - drag.dx) / canvas.width; s.bubble.y = (p.y - drag.dy) / canvas.height; return; }
    if (s.camVideo && s.camVisible && s.mode !== 'cam') { const { cx, cy, d } = bubbleGeom(s); canvas.style.cursor = Math.hypot(p.x - cx, p.y - cy) <= d / 2 ? 'grab' : 'default'; }
  });
  const end = (e) => { if (drag && rec) { const { cx, cy } = bubbleGeom(rec); rec.bubble.x = cx / canvas.width; rec.bubble.y = cy / canvas.height; } drag = null; boardUp(e); canvas.style.cursor = 'default'; };
  canvas.addEventListener('wheel', (e) => { if (rec?.showBoard) { e.preventDefault(); boardWheel(e, canvas); } }, { passive: false });
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
})();

// Floating window (Document Picture-in-Picture, Chrome/Edge 116+): camera self-view + controls.
let pipWin = null;
const desktop = window.desktop; // present only in the installed program
let floatOn = false;
function syncFloat() {
  if (floatOn && rec) desktop.sendState({ time: fmtTime(elapsed(rec)), paused: rec.paused, camVisible: rec.camVisible });
}
desktop?.onAction((a) => { if (!rec) return; if (a === 'mark') addMark(); else if (a === 'pause') togglePause(); else if (a === 'stop') finishRecording(); else if (a === 'board') toggleBoard(); });
async function openFloating() {
  if (!('documentPictureInPicture' in window)) { toast(t('pip_unsupported'), true); return; }
  const s = rec; if (!s) return;
  const cam = s.camVideo && s.mode !== 'cam';
  try {
    pipWin = await documentPictureInPicture.requestWindow(cam ? { width: 260, height: 320 } : { width: 320, height: 84 });
    const d = pipWin.document;
    d.documentElement.dir = document.documentElement.dir;
    d.body.innerHTML = `<style>
      body{margin:0;font-family:system-ui,sans-serif;background:#171a21;color:#eef0f4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:8px;height:100vh;box-sizing:border-box;overflow:hidden}
      video{flex:1;min-height:0;aspect-ratio:1;max-width:100%;object-fit:cover;border:3px solid #fff;background:#111}
      .bar{display:flex;align-items:center;gap:8px}
      .dot{width:12px;height:12px;border-radius:50%;background:#ff4d5e;animation:p 1.2s infinite}.dot.paused{background:#ffb547;animation:none}
      @keyframes p{50%{opacity:.35}} #pt{font-weight:600;font-size:18px;min-width:52px;font-variant-numeric:tabular-nums}
      button{border:0;border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit;background:#2a2f3a;color:#fff} #ps{background:#ff4d5e;font-weight:600}
    </style><div class="bar"><span id="pd" class="dot"></span><span id="pt">00:00</span><button id="pp"></button><button id="ps"></button></div>`;
    if (cam) {
      const v = d.createElement('video'); v.id = 'pv'; v.muted = true; v.autoplay = true; v.playsInline = true; v.srcObject = s.bg?.stream || s.camStream;
      const alive = setInterval(() => (rec === s && pipWin ? s.bg?.keepAlive() : clearInterval(alive)), 500);
      v.style.borderRadius = s.bubble.shape === 'circle' ? '50%' : '18%';
      if (s.mirror) v.style.transform = 'scaleX(-1)';
      d.body.prepend(v); v.play().catch(() => {});
    }
    d.getElementById('pp').onclick = togglePause;
    d.getElementById('ps').onclick = () => finishRecording();
    pipWin.addEventListener('pagehide', () => { pipWin = null; });
    refreshStageButtons(); updateTimer(s);
  } catch (e) { console.warn(e); toast(t('pip_unsupported'), true); }
}
$('#pipBtn').addEventListener('click', () => { if (pipWin) pipWin.close(); else openFloating(); });

function askForBubble() {
  return new Promise((res) => {
    const box = $('#bubbleAsk'); box.classList.remove('hidden');
    const done = () => { box.classList.add('hidden'); bubbleDone = null; res(); };
    bubbleDone = done;
    $('#bubbleYes').onclick = async () => { await openFloating(); done(); };
    $('#bubbleNo').onclick = done;
  });
}
let bubbleDone = null;

function beforeUnload(e) { if (rec) { e.preventDefault(); e.returnValue = ''; } }

function cleanupStreams(s) {
  for (const st of [s.displayStream, s.camStream, s.micStream]) st?.getTracks().forEach((tr) => tr.stop());
  s.outStream?.getTracks().forEach((tr) => tr.stop());
  s.bg?.stop();
  s.audioCtx?.close().catch(() => {});
}

function finishRecording(discard = false) {
  const s = rec; if (!s) return;
  s.discard = discard;
  bubbleDone?.();
  if (s.recording && !s.paused) s.elapsedBefore = elapsed(s);
  s.recording = false;
  clearInterval(s.timerInt);
  if (!s.thumb && !discard) captureThumb(s);
  if (s.recorder && s.recorder.state !== 'inactive') s.recorder.stop();
  else onRecorderStop(s);
}

async function onRecorderStop(s) {
  s.ticker?.terminate();
  cleanupStreams(s);
  pipWin?.close(); pipWin = null;
  closeBoardEditor(); boardUp();
  if (floatOn) { floatOn = false; desktop.closeFloating(); desktop.showMain(); }
  window.removeEventListener('beforeunload', beforeUnload);
  $('#countdown').classList.add('hidden');
  rec = null;
  refreshStageButtons();
  if (s.discard || !s.chunks.length) { show('setup'); startPreviews(); return; }
  const blob = new Blob(s.chunks, { type: s.mime.split(';')[0] });
  const saved = await saveRecording({ blob, mime: blob.type, duration: s.elapsedBefore, thumb: s.thumb, width: s.canvas.width, height: s.canvas.height, hasAudio: s.hasAudio });
  toast(t('saved'));
  openEditor(saved.id);
}

/* --------------------------------------------------------------- library */
async function renderLibrary() {
  const grid = $('#libGrid');
  const all = (await dbAll()).sort((a, b) => b.createdAt - a.createdAt);
  grid.innerHTML = '';
  $('#libEmpty').classList.toggle('hidden', all.length > 0);
  const query = $('#libSearch').value.trim().toLowerCase();
  const dateFmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  for (const r of all.filter((x) => x.name.toLowerCase().includes(query))) {
    const card = document.createElement('div'); card.className = 'rec-card'; card.tabIndex = 0;
    const thumb = document.createElement('div'); thumb.className = 'rec-thumb';
    if (r.thumb) thumb.style.backgroundImage = `url("${r.thumb}")`;
    const dur = document.createElement('span'); dur.className = 'rec-dur'; dur.textContent = fmtTime(r.duration); thumb.append(dur);
    const body = document.createElement('div'); body.className = 'rec-body';
    const nm = document.createElement('div'); nm.className = 'rec-name'; nm.dataset.user = ''; nm.dir = 'auto'; nm.textContent = r.name;
    const sub = document.createElement('div'); sub.className = 'rec-sub'; sub.textContent = `${dateFmt.format(r.createdAt)} · ${fmtSize(r.size)} · ${iso(extFor(r.mime).toUpperCase())}`;
    body.append(nm, sub); card.append(thumb, body);
    card.addEventListener('click', () => openEditor(r.id));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openEditor(r.id); });
    grid.append(card);
  }
  if (navigator.storage?.estimate) {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    // Chrome reports a placeholder (used + 10 GB) to ordinary websites, so don't present it as a real limit.
    const placeholder = Math.abs(quota - usage - 10 * 1024 ** 3) < 1024 ** 2;
    $('#storageInfo').textContent = placeholder ? fmtSize(usage) : quota ? t('storage', { used: fmtSize(usage), total: fmtSize(quota) }) : '';
  }
}

/* ---------------------------------------------------------------- editor */
let editorRec = null, editorURL = null, trimDur = 0;
const player = $('#player');
async function openEditor(id) {
  const r = await dbGet(id); if (!r) { show('library'); return; }
  closeEditor();
  editorRec = r;
  editorURL = URL.createObjectURL(r.blob);
  show('editor');
  $('#nameInput').value = r.name;
  player.src = editorURL;
  trimDur = r.duration || 0;
  setupTrim(trimDur);
  $('#toMp4Btn').classList.toggle('hidden', r.mime.includes('mp4'));
  updateEditorMeta();
  player.addEventListener('loadedmetadata', async () => {
    // MediaRecorder files often report Infinity duration; force the browser to compute it.
    if (!Number.isFinite(player.duration)) {
      await new Promise((res) => { const h = () => { player.removeEventListener('durationchange', h); res(); }; player.addEventListener('durationchange', h); player.currentTime = 1e9; setTimeout(res, 1500); });
      player.currentTime = 0;
    }
    if (Number.isFinite(player.duration) && player.duration > 0 && Math.abs(player.duration - trimDur) > 0.3) {
      trimDur = player.duration; setupTrim(trimDur);
      // Trust the file's real length over the wall-clock timer.
      if (editorRec?.id === r.id) { editorRec.duration = trimDur; updateEditorMeta(); dbPut(editorRec).catch(() => {}); }
    }
  }, { once: true });
}

function closeEditor() {
  if (!editorRec) return;
  resetCaptions?.();
  player.pause(); player.removeAttribute('src'); player.load();
  if (editorURL) URL.revokeObjectURL(editorURL);
  editorURL = null; editorRec = null;
}
function updateEditorMeta() {
  const r = editorRec; if (!r) return;
  paintMarks(r);
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(r.createdAt);
  $('#editorMeta').textContent = t('meta', { date, dur: fmtTime(r.duration), size: fmtSize(r.size), fmt: `${iso(extFor(r.mime).toUpperCase() + (r.width ? ` · ${r.width}×${r.height}` : ''))}${r.hasAudio === false ? ` · ${t('no_audio_note')}` : ''}` });
}
$('#nameInput').addEventListener('change', async (e) => {
  if (!editorRec) return; editorRec.name = e.target.value.trim() || editorRec.name; e.target.value = editorRec.name; await dbPut(editorRec);
});
$('#backBtn').addEventListener('click', () => show('library'));

const ts = $('#trimStart'), te = $('#trimEnd');
function setupTrim(dur) {
  for (const el of [ts, te]) { el.max = Math.max(0.1, dur).toFixed(1); }
  ts.value = 0; te.value = te.max; paintTrim();
}
function paintTrim() {
  const max = +te.max || 1; let a = +ts.value, b = +te.value;
  if (a > b - 0.5) { if (document.activeElement === ts) { a = Math.max(0, b - 0.5); ts.value = a; } else { b = Math.min(max, a + 0.5); te.value = b; } }
  $('#trimFill').style.left = `${(a / max) * 100}%`; $('#trimFill').style.width = `${((b - a) / max) * 100}%`;
  $('#trimStartLbl').textContent = fmtTimeFine(a); $('#trimEndLbl').textContent = fmtTimeFine(b); $('#trimLenLbl').textContent = fmtTimeFine(b - a);
}
ts.addEventListener('input', () => { paintTrim(); player.currentTime = +ts.value; });
te.addEventListener('input', () => { paintTrim(); player.currentTime = +te.value; });
$('#setStartBtn').addEventListener('click', () => { ts.value = player.currentTime.toFixed(1); paintTrim(); });
$('#setEndBtn').addEventListener('click', () => { te.value = player.currentTime.toFixed(1); paintTrim(); });
let previewStopAt = null;
$('#previewTrimBtn').addEventListener('click', () => { player.currentTime = +ts.value; previewStopAt = +te.value; player.play(); });
player.addEventListener('timeupdate', () => { if (previewStopAt !== null && player.currentTime >= previewStopAt) { player.pause(); previewStopAt = null; } });
player.addEventListener('pause', () => { if (previewStopAt !== null && player.currentTime < previewStopAt - 0.3) previewStopAt = null; });

$('#downloadBtn').addEventListener('click', () => { const r = editorRec; if (r) downloadBlob(r.blob, `${safeName(r.name)}.${extFor(r.mime)}`); });
$('#deleteBtn').addEventListener('click', async () => {
  const r = editorRec; if (!r || !confirm(t('delete_confirm'))) return;
  await dbDelete(r.id); show('library');
});

$('#shareBtn').addEventListener('click', async () => {
  const r = editorRec; if (!r) return;
  if (!shareReady) { toast(t('share_setup'), true); return; }
  const btn = $('#shareBtn'); btn.disabled = true;
  try {
    r.shareUrl ??= await shareToDrive(r.blob, `${safeName(r.name)}.${extFor(r.mime)}`, () => toast(t('share_uploading')));
    await dbPut(r);
    await navigator.clipboard.writeText(r.shareUrl).then(() => toast(t('share_done')), () => prompt(t('share_link'), r.shareUrl));
  } catch (e) { console.error(e); toast(t('share_failed', { msg: e.message || e }), true); }
  finally { btn.disabled = false; }
});

/* ------------------------------------------------------------- ffmpeg.wasm */
let ffPromise = null;
function ffUI(msg, p = null) {
  $('#ffStatus').classList.remove('hidden'); $('#ffMsg').textContent = msg;
  $('#ffBar').style.width = p === null ? '0' : `${Math.round(p * 100)}%`;
}
async function getFF() {
  ffPromise ??= (async () => {
    ffUI(t('ff_loading'));
    const { FFmpeg } = await import('./vendor/ffmpeg/index.js');
    const ff = new FFmpeg();
    const base = new URL('./vendor/ffmpeg/', import.meta.url).href;
    await ff.load({ coreURL: `${base}ffmpeg-core.js`, wasmURL: `${base}ffmpeg-core.wasm` });
    return ff;
  })().catch((e) => { ffPromise = null; throw e; });
  return ffPromise;
}
const ENC = {
  mp4: ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'],
  webm: ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '3M', '-c:a', 'libopus', '-b:a', '128k'],
};
let ffBusy = false;
async function runFF(blob, inExt, outExt, argsBuilder, expectedDur) {
  if (ffBusy) return null; ffBusy = true;
  const buttons = ['#saveTrimBtn', '#toMp4Btn', '#downloadBtn', '#deleteBtn'].map($); buttons.forEach((b) => (b.disabled = true));
  const ff = await getFF();
  const inName = `in.${inExt}`, outName = `out.${outExt}`;
  const onProg = ({ time }) => { if (expectedDur > 0 && time > 0) { const p = Math.min(1, time / 1e6 / expectedDur); ffUI(t('ff_working', { p: `${Math.round(p * 100)}%` }), p); } };
  const logs = []; const onLog = ({ message }) => { logs.push(message); if (logs.length > 40) logs.shift(); };
  ff.on('progress', onProg); ff.on('log', onLog);
  try {
    ffUI(t('ff_working', { p: '' }), 0);
    await ff.writeFile(inName, new Uint8Array(await blob.arrayBuffer()));
    const code = await ff.exec(argsBuilder(inName, outName));
    if (code !== 0) throw new Error(logs.slice(-3).join(' | ') || `exit ${code}`);
    const data = await ff.readFile(outName);
    ffUI(t('ff_done'), 1);
    return new Blob([data.buffer], { type: outExt === 'mp4' ? 'video/mp4' : 'video/webm' });
  } finally {
    ff.off('progress', onProg); ff.off('log', onLog);
    await ff.deleteFile(inName).catch(() => {}); await ff.deleteFile(outName).catch(() => {});
    ffBusy = false; buttons.forEach((b) => (b.disabled = false));
  }
}
function thumbFromBlob(blob) {
  return new Promise((res) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; const url = URL.createObjectURL(blob); v.src = url;
    const done = (x) => { URL.revokeObjectURL(url); res(x); };
    v.addEventListener('loadeddata', () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); }, { once: true });
    v.addEventListener('seeked', () => {
      try { const c = document.createElement('canvas'); c.width = 480; c.height = Math.round((480 * v.videoHeight) / v.videoWidth) || 270; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); done(c.toDataURL('image/jpeg', 0.72)); } catch { done(null); }
    }, { once: true });
    v.addEventListener('error', () => done(null), { once: true });
    setTimeout(() => done(null), 8000);
  });
}

$('#saveTrimBtn').addEventListener('click', async () => {
  const r = editorRec; if (!r) return;
  const a = +ts.value, b = +te.value;
  if (a < 0.05 && b >= trimDur - 0.05) { toast(t('trim_nothing')); return; }
  const ext = extFor(r.mime); const precise = $('#preciseTrim').checked;
  try {
    const out = await runFF(r.blob, ext, ext, (i, o) => ['-ss', a.toFixed(2), '-to', b.toFixed(2), '-i', i,
      ...(precise ? ENC[ext] : ['-c', 'copy', '-avoid_negative_ts', 'make_zero', ...(ext === 'mp4' ? ['-movflags', '+faststart'] : [])]), o], b - a);
    if (!out) return;
    const thumb = (await thumbFromBlob(out)) || r.thumb;
    const saved = await saveRecording({ blob: out, mime: out.type, duration: b - a, thumb, name: `${r.name} (${t('trimmed')})`, width: r.width, height: r.height, hasAudio: r.hasAudio });
    toast(t('saved')); openEditor(saved.id);
  } catch (e) { console.error(e); ffUI(t('ff_failed', { msg: e.message || e })); toast(t('ff_failed', { msg: e.message || e }), true); }
});
$('#toMp4Btn').addEventListener('click', async () => {
  const r = editorRec; if (!r) return;
  toast(t('converting_hint'));
  try {
    const out = await runFF(r.blob, extFor(r.mime), 'mp4', (i, o) => ['-i', i, ...ENC.mp4, o], trimDur);
    if (out) downloadBlob(out, `${safeName(r.name)}.mp4`);
  } catch (e) { console.error(e); ffUI(t('ff_failed', { msg: e.message || e })); toast(t('ff_failed', { msg: e.message || e }), true); }
});

/* --------------------------------------------------------------- desktop */
if (globalThis.chrome?.downloads) $('#shareBtn').classList.add('hidden');
if (desktop) {
  $('#pipBtn').remove();
  // Inside the program the link comes from Google Drive for desktop, which uploads the saved file.
  const share = $('#shareBtn').cloneNode(false);
  share.removeAttribute('data-i18n'); share.textContent = 'انسخ لينك Drive'; $('#shareBtn').replaceWith(share);
  share.addEventListener('click', async () => {
    const r = editorRec; if (!r) return;
    share.disabled = true; share.textContent = 'بيجيب اللينك…';
    try {
      if (!r.drivePath) { r.drivePath = (await desktop.recordsSave({ name: r.name, ext: extFor(r.mime), data: await r.blob.arrayBuffer() })).file; await dbPut(r); }
      const res = await desktop.driveLink(r.drivePath);
      toast(res.url ? 'اللينك اتنسخ ✓' : res.error, !res.url);
    } catch (e) { console.error(e); toast(t('err_generic', { msg: e.message }), true); }
    finally { share.disabled = false; share.textContent = 'انسخ لينك Drive'; }
  });
  const bar = document.createElement('div'); bar.className = 'row wrap records-bar';
  const info = document.createElement('span'); info.className = 'muted small';
  const paint = async () => { const i = await desktop.recordsInfo(); info.textContent = `${i.drive ? 'Google Drive' : 'على الجهاز'}: ${iso(i.dir)}`; };
  const mk = (label, fn) => { const b = document.createElement('button'); b.className = 'ghost small'; b.textContent = label; b.onclick = fn; return b; };
  bar.append(mk('افتح فولدر التسجيلات', () => desktop.recordsOpen()), mk('غيّر الفولدر', async () => { await desktop.recordsChoose(); paint(); }), info);
  $('#view-library').prepend(bar); paint();
  window.__pickSource = (list) => new Promise((res) => {
    const box = document.createElement('div'); box.className = 'picker';
    const done = (id) => { box.remove(); res(id); };
    for (const s of list) {
      const b = document.createElement('button'); b.type = 'button';
      const img = document.createElement('img'); img.src = s.thumb;
      const name = document.createElement('span'); name.dataset.user = ''; name.textContent = s.name;
      b.append(img, name); b.onclick = () => done(s.id); box.append(b);
    }
    const x = document.createElement('button'); x.type = 'button'; x.className = 'picker-cancel'; x.textContent = '✕'; x.onclick = () => done(null); box.append(x);
    document.body.append(box);
  });
}

/* ------------------------------------------------------------------ boot */
(async () => {
  applyLang();
  initLock(lang === 'ar');
  updateModeUI();
  fillDeviceSelectsPlaceholders();
  // If permission was granted before, list devices right away.
  try {
    const st = await navigator.permissions?.query({ name: 'camera' });
    const sm = await navigator.permissions?.query({ name: 'microphone' });
    if (st?.state === 'granted' || sm?.state === 'granted') { hasDevicePermission = true; await listDevices(); setPerm('perm_ok'); $('#permBtn').classList.add('hidden'); startPreviews(); }
  } catch {}
  navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (hasDevicePermission) listDevices(); });
})();

// Expose a tiny hook for automated tests.
window.__zrec = { dbAll, show, get rec() { return rec; } };

/* ------------------------------------------------------- shell, theme, board page */
const boardRoot = $('#boardBar'), soloCanvas = $('#boardCanvas'), soloCtx = soloCanvas.getContext('2d');
let soloFrame = 0;
function paintSolo() { drawBoard(soloCtx, soloCanvas); soloFrame = requestAnimationFrame(paintSolo); }
function onView(view) {
  document.body.dataset.view = view;
  cancelAnimationFrame(soloFrame);
  closeBoardEditor();
  if (view === 'board') {
    attachBoard($('#soloWrap'), soloCanvas); boardRoot.classList.remove('hidden'); stopPreviews(); paintSolo();
  } else if (view === 'stage') {
    attachBoard($('#stageWrap'), $('#stageCanvas')); boardRoot.classList.toggle('hidden', !rec?.showBoard);
  } else boardRoot.classList.add('hidden');
  if (view === 'setup' && hasDevicePermission && !rec) startPreviews();
  if (view === 'setup' || view === 'library') refreshWidgets();
}
soloCanvas.addEventListener('pointerdown', (e) => { soloCanvas.setPointerCapture(e.pointerId); boardDown(e, soloCanvas); });
soloCanvas.addEventListener('pointermove', (e) => boardMove(e, soloCanvas));
soloCanvas.addEventListener('pointerup', (e) => boardUp(e));
soloCanvas.addEventListener('pointercancel', () => boardUp());
soloCanvas.addEventListener('wheel', (e) => { e.preventDefault(); boardWheel(e, soloCanvas); }, { passive: false });

const pickMode = (m) => { const r = document.querySelector(`input[name=mode][value=${m}]`); if (r && !r.disabled) r.checked = true; };
function quickRecord(m) {
  if (rec) return;
  show('setup'); pickMode(m); $('#startBtn').click();
}
$('#boardRecordBtn').addEventListener('click', () => quickRecord('board'));
// Commands from the floating dot in the desktop program.
window.__recora = (cmd) => {
  if (rec) return;
  if (cmd === 'board') show('board');
  else if (cmd === 'library') show('library');
  else if (cmd === 'rec-screen') quickRecord('screen-cam');
  else if (cmd === 'rec-board') quickRecord('board');
};

const root = document.documentElement;
function setTheme(theme) {
  root.dataset.theme = theme;
  $('#themeBtn').setAttribute('aria-checked', String(theme === 'dark'));
}
setTheme(localStorage.getItem('recora-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('#themeBtn').addEventListener('click', () => { const next = root.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('recora-theme', next); setTheme(next); });

function tick() {
  const d = new Date();
  $('#clock').textContent = d.toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { hour: 'numeric', minute: '2-digit' });
  $('#today').textContent = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
tick(); setInterval(tick, 10_000);
async function refreshWidgets() {
  try {
    const all = (await dbAll()).sort((x, y) => y.createdAt - x.createdAt || y.id - x.id);
    $('#wCount').textContent = all.length;
    $('#wMinutes').textContent = fmtTime(all.reduce((n, r) => n + (r.duration || 0), 0));
    const last = all[0], box = $('#wLast');
    box.classList.toggle('empty-last', !last);
    $('#wLastName').toggleAttribute('data-user', !!last);
    $('#wLastName').textContent = last ? last.name : 'لسه مفيش تسجيلات';
    $('#wLastThumb').style.backgroundImage = last?.thumb ? `url(${typeof last.thumb === 'string' ? last.thumb : URL.createObjectURL(last.thumb)})` : '';
    box.onclick = () => (last ? openEditor(last.id) : quickRecord('screen-cam'));
  } catch (e) { console.warn(e); }
}
document.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => (b.dataset.quick === 'board-page' ? show('board') : b.dataset.quick === 'links' ? show('links') : quickRecord(b.dataset.quick))));
onView(currentView);

/* ------------------------------------------------------- markers, adhkar */
function addMark() { if (!rec) return; const at = elapsed(rec); marks.push(at); toast(`📍 علامة عند ${fmtTime(at)}`); }
$('#markBtn').addEventListener('click', addMark);
function paintMarks(r) {
  const box = $('#markList'), list = r.markers || [];
  box.classList.toggle('hidden', !list.length); box.textContent = '';
  if (!list.length) return;
  const make = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost small'; b.textContent = label; b.onclick = fn; box.append(b); };
  list.forEach((at) => make(`📍 ${fmtTime(at)}`, () => { player.currentTime = at; }));
  make('انسخ العلامات', () => navigator.clipboard.writeText(list.map((at, i) => `${fmtTime(at)} - ${tr('علامة')} ${i + 1}`).join('\n')).then(() => toast('اتنسخت ✓')));
}
let dhikrAt = 0;
$('#dhikr').addEventListener('click', () => { dhikrAt = (dhikrAt + 1) % ADHKAR.length; $('#dhikrText').textContent = ADHKAR[dhikrAt]; });
if (desktop) {
  document.querySelectorAll('.desk-only').forEach((el) => el.classList.remove('hidden'));
  $('#snapBtn').addEventListener('click', () => desktop.tool('snap'));
  desktop.dhikrEvery().then((m) => { $('#dhikrEvery').value = String(m); });
  $('#dhikrEvery').addEventListener('change', (e) => desktop.dhikrEvery(Number(e.target.value)));
}

/* ------------------------------------------- backgrounds, links, search */
initBackgroundPicker($('#bgSelect'), $('#bgFile'), () => startPreviews(), (m, e) => toast(m, e));
$('#optMirror').addEventListener('change', () => startPreviews());
$('#libSearch').addEventListener('input', () => renderLibrary());
initLinks((m, e) => toast(m, e));

/* ------------------------------------------- the website, installable */
ready = true;
initWeb();
window.desktop?.setLang?.(lang);
$('#prompterBtn').classList.remove('hidden');
$('#prompterBtn').addEventListener('click', openPrompter);
$('#stagePrompterBtn').addEventListener('click', openPrompter);
if (!canScreen) {
  // Phones can't capture the screen: leave out what can't work instead of showing it greyed out.
  document.querySelectorAll('input[name=mode]:disabled').forEach((r) => r.closest('label').classList.add('hidden'));
  document.querySelectorAll('[data-quick="screen-cam"]').forEach((b) => b.classList.add('hidden'));
  document.querySelector('#optSysAudio').closest('label').classList.add('hidden');
  $('#pipBtn').classList.add('hidden');
  applyLang();
}
if (!window.desktop) {
  // Captions need the Windows program.
  document.querySelectorAll('.ai-box > :not(.web-note)').forEach((el) => el.classList.add('hidden'));
  const note = document.createElement('small'); note.className = 'muted web-note'; note.textContent = 'الكابشن متاح في برنامج Recora على الويندوز بس.';
  $('.ai-box').append(note);
  if (!canScreen) { $('.ai-box').classList.add('hidden'); $('.captions-title').classList.add('hidden'); }
  // On the web, "share" hands the file to the phone's own share sheet (save to photos, send, upload).
  const old = $('#shareBtn');
  const file = () => editorRec && new File([editorRec.blob], `${safeName(editorRec.name)}.${extFor(editorRec.mime)}`, { type: editorRec.mime.split(';')[0] });
  if (!shareReady) {
    if (navigator.canShare?.({ files: [new File(['x'], 'x.mp4', { type: 'video/mp4' })] })) {
      const share = old.cloneNode(false); share.removeAttribute('data-i18n'); share.textContent = 'شارك أو احفظ على الموبايل'; old.replaceWith(share);
      share.addEventListener('click', () => { const f = file(); if (f) navigator.share({ files: [f] }).catch((e) => { if (e.name !== 'AbortError') toast(t('err_generic', { msg: e.message }), true); }); });
    } else old.classList.add('hidden');
  }
}
