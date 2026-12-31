// Arabic captions and English voice-over, both through the user's own ElevenLabs account.
// The recording is sent to ElevenLabs only when the user presses the export button with one of these chosen.
const API = 'https://api.elevenlabs.io/v1';
const KEY = 'zrec-eleven-key';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, key, init = {}) {
  const res = await fetch(API + path, { ...init, headers: { 'xi-api-key': key } });
  if (!res.ok) {
    let msg = '';
    try { const d = (await res.json()).detail; msg = typeof d === 'string' ? d : d?.message || JSON.stringify(d); } catch {}
    throw new Error(res.status === 401 ? `المفتاح مرفوض أو ملوش صلاحية. ${msg}` : `ElevenLabs ${res.status}: ${msg}`);
  }
  return res;
}

export function toCues(words) {
  const cues = [];
  let cur = null;
  for (const w of words.filter((x) => x.type === 'word')) {
    if (cur && (cur.count >= 7 || w.start - cur.end > 0.8 || w.end - cur.start > 3.5 || /[.؟?!،]$/.test(cur.text))) { cues.push(cur); cur = null; }
    if (!cur) cur = { start: w.start, end: w.end, text: w.text, count: 1 };
    else { cur.end = w.end; cur.text += ` ${w.text}`; cur.count += 1; }
  }
  if (cur) cues.push(cur);
  return cues;
}

const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
export const toSRT = (cues) => cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join('\n');

async function transcribe(blob, key) {
  const form = new FormData();
  form.append('model_id', 'scribe_v2');
  form.append('language_code', 'ar');
  form.append('file', blob, blob.type.includes('mp4') ? 'rec.mp4' : 'rec.webm');
  const out = await (await call('/speech-to-text', key, { method: 'POST', body: form })).json();
  const cues = toCues(out.words || []);
  if (!cues.length) throw new Error('مفيش كلام واضح في التسجيل');
  return cues;
}

function drawCaption(ctx, W, H, text) {
  const size = Math.round(H * 0.045);
  ctx.font = `600 ${size}px Alexandria, "Segoe UI", sans-serif`;
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(next).width > W * 0.8 && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next;
  }
  const lh = size * 1.5;
  lines.forEach((line, i) => {
    const y = H - H * 0.05 - (lines.length - 1 - i) * lh - lh / 2;
    const w = ctx.measureText(line).width + size;
    ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect((W - w) / 2, y - lh / 2, w, lh);
    ctx.fillStyle = '#fff'; ctx.fillText(line, W / 2, y);
  });
}

// Replays the recording onto a canvas with the captions drawn in, and records that. Takes as long as the video.
async function burn(blob, cues, duration, onProgress) {
  const video = document.createElement('video');
  video.src = URL.createObjectURL(blob);
  await new Promise((res, rej) => { video.onloadeddata = res; video.onerror = () => rej(new Error('تعذّر فتح الفيديو')); });
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth; canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  const audio = new AudioContext();
  const out = audio.createMediaStreamDestination();
  audio.createMediaElementSource(video).connect(out);
  await audio.resume();
  const paint = () => {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const cue = cues.find((c) => video.currentTime >= c.start && video.currentTime <= c.end + 0.25);
    if (cue) drawCaption(ctx, canvas.width, canvas.height, cue.text);
  };
  paint();
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...out.stream.getAudioTracks()]);
  const mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise((res) => { recorder.onstop = res; });
  // A worker ticker keeps painting when the tab is in the background.
  const ticker = new Worker(new URL('./ticker.js', import.meta.url));
  ticker.onmessage = () => { paint(); onProgress(Math.min(1, video.currentTime / (duration || video.duration || 1))); };
  const ended = new Promise((res) => { video.onended = res; });
  recorder.start(1000);
  ticker.postMessage(1000 / 30);
  await video.play();
  await ended;
  recorder.stop(); await stopped;
  ticker.terminate(); audio.close(); URL.revokeObjectURL(video.src);
  return new Blob(chunks, { type: mime.split(';')[0] });
}

async function dub(blob, key, say) {
  const form = new FormData();
  form.append('file', blob, blob.type.includes('mp4') ? 'rec.mp4' : 'rec.webm');
  form.append('source_lang', 'ar');
  form.append('target_lang', 'en');
  form.append('num_speakers', '1');
  const { dubbing_id: id } = await (await call('/dubbing', key, { method: 'POST', body: form })).json();
  for (let i = 0; i < 360; i += 1) {
    const info = await (await call(`/dubbing/${id}`, key)).json();
    if (info.status === 'dubbed') return (await call(`/dubbing/${id}/audio/en`, key)).blob();
    if (info.status === 'failed') throw new Error(info.error || 'الدبلجة فشلت');
    say(`بيتعمل الصوت الإنجليزي… (${i * 5} ثانية)`);
    await sleep(5000);
  }
  throw new Error('الدبلجة أخدت وقت أطول من المتوقع');
}

export function initExport({ getRecording, download, toast, name }) {
  const $ = (s) => document.querySelector(s);
  const keyInput = $('#elevenKey');
  try { keyInput.value = localStorage.getItem(KEY) || ''; } catch {}
  keyInput.addEventListener('change', () => { try { localStorage.setItem(KEY, keyInput.value.trim()); } catch {} });
  const mode = () => $('input[name=aiMode]:checked').value;
  document.querySelectorAll('input[name=aiMode]').forEach((r) => r.addEventListener('change', () => $('#keyRow').classList.toggle('hidden', mode() === 'none')));
  const say = (t) => { $('#aiStatus').textContent = t; };
  $('#aiExportBtn').addEventListener('click', async () => {
    const rec = getRecording(); if (!rec) return;
    const choice = mode(), base = name(rec), ext = (b) => (b.type.includes('mp4') ? 'mp4' : 'webm');
    if (choice === 'none') { download(rec.blob, `${base}.${ext(rec.blob)}`); return; }
    const key = keyInput.value.trim();
    if (!key) { toast('حط مفتاح ElevenLabs الأول', true); keyInput.focus(); return; }
    const btn = $('#aiExportBtn'); btn.disabled = true;
    try {
      if (choice === 'captions') {
        say('بيتكتب الكلام…');
        const cues = await transcribe(rec.blob, key);
        download(new Blob(['\ufeff', toSRT(cues)], { type: 'text/plain' }), `${base}.ar.srt`);
        const video = await burn(rec.blob, cues, rec.duration, (p) => say(`بيتحط الكابشن على الفيديو… ${Math.round(p * 100)}%`));
        download(video, `${base} - captions.${ext(video)}`);
      } else {
        say('بيترفع التسجيل…');
        const video = await dub(rec.blob, key, say);
        download(video, `${base} - English.${ext(video.type ? video : rec.blob)}`);
      }
      say('خلص ✅');
    } catch (e) { console.error(e); say(''); toast(e.message || String(e), true); }
    btn.disabled = false;
  });
}
