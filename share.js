// Share links through the owner's Google Drive, plus an owner-only sign-in screen.
// The sign-in screen runs in the browser: it keeps visitors out of this page,
// it cannot stop someone from copying the public code and running their own copy.
import { GOOGLE_CLIENT_ID, OWNER_SHA256 } from './config.js';

const SCOPE = 'openid email https://www.googleapis.com/auth/drive.file';
export const shareReady = !!GOOGLE_CLIENT_ID;
let gis = null, token = null, expires = 0;

function loadGoogle() {
  gis ??= new Promise((res, rej) => {
    if (window.google?.accounts) return res();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = res; s.onerror = () => { gis = null; rej(new Error('Google sign-in did not load')); };
    document.head.append(s);
  });
  return gis;
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function signIn() {
  if (token && Date.now() < expires) return token;
  await loadGoogle();
  const resp = await new Promise((res, rej) => {
    window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID, scope: SCOPE,
      callback: (r) => (r.error ? rej(new Error(r.error)) : res(r)),
      error_callback: (e) => rej(new Error(e.type || 'sign-in cancelled')),
    }).requestAccessToken();
  });
  if (OWNER_SHA256) {
    const me = await (await api('https://www.googleapis.com/oauth2/v3/userinfo', {}, resp.access_token)).json();
    if (!me.email_verified || (await sha256(me.email.toLowerCase())) !== OWNER_SHA256) throw new Error('not-owner');
  }
  token = resp.access_token; expires = Date.now() + (resp.expires_in - 60) * 1000;
  return token;
}

async function api(url, opts, tok) {
  const r = await fetch(url, { ...opts, headers: { ...opts.headers, Authorization: `Bearer ${tok}` } });
  if (!r.ok) throw new Error(`Google ${r.status}`);
  return r;
}

export async function shareToDrive(blob, filename, onStage = () => {}) {
  const tok = await signIn();
  onStage('uploading');
  const start = await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,webViewLink', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Upload-Content-Type': blob.type },
    body: JSON.stringify({ name: filename }),
  }, tok);
  const file = await (await api(start.headers.get('Location'), { method: 'PUT', body: blob }, tok)).json();
  await api(`https://www.googleapis.com/drive/v3/files/${file.id}/permissions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'reader', type: 'anyone' }),
  }, tok);
  return file.webViewLink;
}

export function initLock(isArabic) {
  if (shareReady) loadGoogle().catch(() => {}); // preload so the sign-in popup opens on click
  if (!GOOGLE_CLIENT_ID || !OWNER_SHA256 || localStorage.getItem('zrec-owner') === OWNER_SHA256) return;
  const lock = document.createElement('div');
  lock.className = 'lock';
  const btn = document.createElement('button');
  btn.className = 'primary big';
  btn.textContent = isArabic ? 'ادخل بحساب Google' : 'Sign in with Google';
  const msg = document.createElement('p');
  msg.textContent = isArabic ? 'البرنامج ده خاص بصاحبه.' : 'This app is private to its owner.';
  btn.onclick = async () => {
    try { await signIn(); localStorage.setItem('zrec-owner', OWNER_SHA256); lock.remove(); document.querySelector('main').inert = false; document.querySelector('.topbar').inert = false; }
    catch (e) { msg.textContent = e.message === 'not-owner' ? (isArabic ? 'الحساب ده مش مسموح له.' : 'This account is not allowed.') : e.message; }
  };
  lock.append(msg, btn);
  document.body.append(lock);
  document.querySelector('main').inert = true; document.querySelector('.topbar').inert = true;
}
