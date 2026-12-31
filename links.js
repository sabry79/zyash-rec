import { tr } from './i18n.js';
// Links you want at hand while explaining. Kept on this device only.
const KEY = 'recora-links';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export function webAddress(text) {
  const t = String(text).trim();
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null; } catch { return null; }
}
export function initLinks(toast) {
  const $ = (s) => document.querySelector(s);
  const save = (list) => { localStorage.setItem(KEY, JSON.stringify(list)); paint(); };
  function paint() {
    const q = $('#linkSearch').value.trim().toLowerCase();
    const list = load(), box = $('#linkList');
    box.textContent = '';
    $('#linkEmpty').classList.toggle('hidden', list.length > 0);
    list.forEach((item, i) => {
      if (q && !`${item.title} ${item.url}`.toLowerCase().includes(q)) return;
      const row = document.createElement('div'); row.className = 'link-row';
      const text = document.createElement('div'); text.className = 'link-text';
      const b = document.createElement('b'); b.textContent = item.title; b.dir = 'auto';
      const small = document.createElement('small'); small.textContent = item.url; small.dir = 'ltr';
      text.append(b, small);
      const button = (label, fn, cls = 'ghost small') => { const x = document.createElement('button'); x.type = 'button'; x.className = cls; x.textContent = label; x.onclick = fn; return x; };
      row.append(text,
        button('افتح', () => window.open(item.url, '_blank', 'noopener'), 'secondary small'),
        button('انسخ', () => navigator.clipboard.writeText(item.url).then(() => toast('اللينك اتنسخ ✓'))),
        button('🗑', () => { if (confirm(tr(`أمسح "${item.title}"؟`))) save(list.filter((_x, n) => n !== i)); }));
      box.append(row);
    });
  }
  $('#linkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = webAddress($('#linkUrl').value);
    if (!url) { toast('اللينك ده مش مظبوط', true); return; }
    save([{ title: $('#linkTitle').value.trim() || new URL(url).hostname, url }, ...load()]);
    e.target.reset();
  });
  $('#linkSearch').addEventListener('input', paint);
  paint();
}
