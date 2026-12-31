// Arabic captions, or English captions of Arabic speech, with open-source Whisper run by the installed program
// with whisper.cpp. No account, no key, the recording never leaves the computer. The model (about 190 MB) downloads once.
try { localStorage.removeItem('zrec-eleven-key'); } catch {}

// Whisper returns sentences; cut them into short captions and share their time by length.
export function splitCues(chunks, duration) {
  const cues = [];
  for (const c of chunks) {
    const [start, end] = [c.timestamp?.[0] ?? 0, c.timestamp?.[1] ?? duration];
    const words = String(c.text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const parts = [];
    for (let i = 0; i < words.length; i += 8) parts.push(words.slice(i, i + 8).join(' '));
    const total = parts.reduce((n, p) => n + p.length, 0);
    let at = start;
    for (const text of parts) { const span = ((end - start) * text.length) / total; cues.push({ start: at, end: at + span, text }); at += span; }
  }
  return cues;
}

const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',');
export const toSRT = (cues) => cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join('\n');

async function samples(blob) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const out = new Float32Array(buf.length);
    for (let ch = 0; ch < buf.numberOfChannels; ch += 1) buf.getChannelData(ch).forEach((v, i) => { out[i] += v / buf.numberOfChannels; });
    return out;
  } catch { throw new Error('التسجيل مفيهوش صوت أقدر أقراه'); } finally { ctx.close(); }
}

// 16 kHz mono WAV, which the speech engine reads.
export function toWav(data) {
  const view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const tag = (at, t) => [...t].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); view.setUint32(4, 36 + data.length * 2, true); tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); tag(36, 'data'); view.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i += 1) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 32767, true);
  return view.buffer;
}

function drawCaption(ctx, W, H, text) {
  const size = Math.round(H * 0.045);
  ctx.font = `600 ${size}px Alexandria, "Segoe UI", sans-serif`;
  ctx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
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

export function initExport({ getRecording, download, toast, name }) {
  const $ = (s) => document.querySelector(s);
  const mode = () => $('input[name=aiMode]:checked').value;
  const say = (t) => { $('#aiStatus').textContent = t; };
  const ext = (b) => (b.type.includes('mp4') ? 'mp4' : 'webm');
  let draft = null; // captions waiting for the user's corrections
  const reset = () => { draft = null; $('#cueBox').classList.add('hidden'); $('#burnBtn').classList.add('hidden'); say(''); };
  document.querySelectorAll('input[name=aiMode]').forEach((r) => r.addEventListener('change', reset));
  const busy = (on) => { $('#aiExportBtn').disabled = on; $('#burnBtn').disabled = on; };

  let status = null;
  window.desktop?.onCaptionStatus?.((m) => status && status(m));

  $('#aiExportBtn').addEventListener('click', async () => {
    const rec = getRecording(); if (!rec) return;
    const choice = mode();
    if (choice === 'none') { download(rec.blob, `${name(rec)}.${ext(rec.blob)}`); return; }
    reset(); busy(true);
    try {
      say('بيجهّز الصوت…');
      if (!window.desktop?.captions) throw new Error('الكابشن بيشتغل في برنامج Recora على الويندوز');
      status = say;
      const chunks = await window.desktop.captions({ wav: toWav(await samples(rec.blob)), task: choice === 'en' ? 'translate' : 'transcribe' });
      const cues = splitCues(chunks, rec.duration);
      if (!cues.length) throw new Error('مفيش كلام واضح في التسجيل');
      draft = { id: rec.id, cues, lang: choice };
      const box = $('#cueBox'); box.value = cues.map((c) => c.text).join('\n'); box.dir = choice === 'en' ? 'ltr' : 'rtl';
      box.classList.remove('hidden'); $('#burnBtn').classList.remove('hidden');
      say('راجع السطور وصلّح اللي محتاج (كل سطر كابشن، متغيّرش عددهم)، وبعدين دوس الزرار.');
    } catch (e) { console.error(e); say(''); toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), true); }
    status = null;
    busy(false);
  });

  $('#burnBtn').addEventListener('click', async () => {
    const rec = getRecording(); if (!rec || !draft || draft.id !== rec.id) { reset(); return; }
    const lines = $('#cueBox').value.split('\n');
    const cues = draft.cues.map((c, i) => ({ ...c, text: (lines[i] || '').trim() })).filter((c) => c.text);
    const base = `${name(rec)}.${draft.lang}`;
    busy(true);
    try {
      download(new Blob(['\ufeff', toSRT(cues)], { type: 'text/plain' }), `${base}.srt`);
      const video = await burn(rec.blob, cues, rec.duration, (p) => say(`بيتحط الكابشن على الفيديو… ${Math.round(p * 100)}%`));
      download(video, `${base} - captions.${ext(video)}`);
      say('خلص ✅');
    } catch (e) { console.error(e); say(''); toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), true); }
    busy(false);
  });
  return reset;
}
