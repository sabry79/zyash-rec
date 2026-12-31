// Camera backgrounds, on this device: MediaPipe's small "selfie" model (Apache-2.0) finds you in each frame,
// and whatever is behind you is replaced. Nothing is uploaded.
export const BACKGROUNDS = [['none', 'من غير تغيير'], ['blur', 'تمويه (Blur)'], ['white', 'أبيض'], ['studio', 'استوديو رمادي'], ['warm', 'دافي'], ['night', 'غامق'], ['image', 'صورة من عندي']];
export const chosenBackground = () => { try { return localStorage.getItem('recora-bg') || 'none'; } catch { return 'none'; } };
const GRADIENTS = { studio: ['#eceef2', '#b9bec9'], warm: ['#ffe3c4', '#e9a07a'], night: ['#2b2f4a', '#0e1020'] };
const base = new URL('./vendor/mediapipe/', import.meta.url).href;

async function segmenter() {
  const { ImageSegmenter } = await import('./vendor/mediapipe/vision_bundle.mjs');
  const files = { wasmLoaderPath: `${base}vision_wasm_internal.js`, wasmBinaryPath: `${base}vision_wasm_internal.wasm` };
  const make = (delegate) => ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: `${base}selfie.tflite`, delegate }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false });
  try { return await make('GPU'); } catch { return make('CPU'); }
}

function cover(ctx, img, w, h, W, H) {
  const k = Math.max(W / w, H / h);
  ctx.drawImage(img, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
}

// Returns { stream, keepAlive, stop }. With onDemand, frames are only processed while keepAlive() is being called.
export async function withBackground(raw, { mirror = false, onDemand = false } = {}) {
  const choice = chosenBackground();
  const same = { stream: raw, keepAlive() {}, stop() {} };
  if (choice === 'none' || !raw.getVideoTracks().length) return same;
  let seg = null, picture = null;
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.srcObject = new MediaStream(raw.getVideoTracks());
  try {
    await video.play();
    if (choice === 'image') { picture = new Image(); picture.src = localStorage.getItem('recora-bg-image') || ''; await picture.decode(); }
    seg = await segmenter();
  } catch (e) { console.warn('background unavailable', e); video.srcObject = null; return same; }

  const W = video.videoWidth || 640, H = video.videoHeight || 480;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  const maskCanvas = document.createElement('canvas'); const maskCtx = maskCanvas.getContext('2d');
  let image = null, wanted = performance.now(), stamp = 0;

  function frame() {
    if (video.readyState < 2 || (onDemand && performance.now() - wanted > 1500)) return;
    stamp = Math.max(stamp + 1, performance.now());
    seg.segmentForVideo(video, stamp, (result) => {
      const mask = result.confidenceMasks[0];
      if (!image || image.width !== mask.width || image.height !== mask.height) {
        maskCanvas.width = mask.width; maskCanvas.height = mask.height; image = maskCtx.createImageData(mask.width, mask.height);
      }
      const src = mask.getAsFloat32Array();
      for (let i = 0; i < src.length; i += 1) image.data[i * 4 + 3] = Math.max(0, Math.min(255, (src[i] - 0.25) * 510));
      maskCtx.putImageData(image, 0, 0);
    });
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(maskCanvas, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(video, 0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-over';
    if (choice === 'blur') { ctx.filter = 'blur(12px)'; ctx.drawImage(video, -16, -16, W + 32, H + 32); }
    else if (choice === 'image') {
      // The preview is mirrored like a mirror; flip the picture first so its writing reads correctly.
      if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      cover(ctx, picture, picture.naturalWidth, picture.naturalHeight, W, H);
    } else {
      if (GRADIENTS[choice]) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, GRADIENTS[choice][0]); g.addColorStop(1, GRADIENTS[choice][1]); ctx.fillStyle = g; }
      else ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }
  // If this computer can't run the model, show the plain camera instead of a frozen picture.
  try { frame(); } catch (e) { console.warn('background unavailable', e); video.srcObject = null; return same; }
  // A worker ticker keeps frames coming while the window is hidden.
  const ticker = new Worker(new URL('./ticker.js', import.meta.url));
  ticker.onmessage = frame;
  ticker.postMessage(1000 / 24);
  const stream = out.captureStream(24);
  return {
    stream,
    keepAlive() { wanted = performance.now(); },
    stop() { ticker.terminate(); stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; seg.close(); },
  };
}

// The picker on the setup screen.
export function initBackgroundPicker(select, file, onChange, toast) {
  for (const [value, label] of BACKGROUNDS) select.append(new Option(label, value));
  select.value = chosenBackground();
  const save = (v) => { localStorage.setItem('recora-bg', v); onChange(); };
  select.addEventListener('change', () => {
    if (select.value === 'image' && (!localStorage.getItem('recora-bg-image') || chosenBackground() === 'image')) file.click();
    else save(select.value);
  });
  file.addEventListener('cancel', () => { select.value = chosenBackground(); });
  file.addEventListener('change', async () => {
    const f = file.files[0]; file.value = '';
    if (!f) { select.value = chosenBackground(); return; }
    try {
      const bmp = await createImageBitmap(f);
      const k = Math.min(1, 1280 / bmp.width);
      const c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k;
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      localStorage.setItem('recora-bg-image', c.toDataURL('image/jpeg', 0.85));
      select.value = 'image'; save('image');
    } catch { toast('ماقدرتش أفتح الصورة دي', true); select.value = chosenBackground(); }
  });
}
