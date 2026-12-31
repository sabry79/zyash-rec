import { tr } from './i18n.js';
// Recora whiteboard. It draws into the recording canvas, so whatever you sketch is in the video.
// The toolbars are plain HTML over the canvas, so they never show up in the recording.
const KEY = 'zrec-board';
try { localStorage.removeItem('recora-claude-key'); } catch {}
const INK = ['#111827', '#ef4444', '#2563eb', '#16a34a', '#f59e0b', '#8b5cf6'];
const NOTES = ['#fde68a', '#fecaca', '#bfdbfe', '#bbf7d0', '#ddd6fe', '#fed7aa'];
const STICKERS = ['👍', '🔥', '⭐', '✅', '❌', '❓', '💡', '🚀', '🎯', '❤️', '👀', '💰'];

let items = [], history = [], redoStack = [];
let view = { x: 0, y: 0, zoom: 1 };
let tool = 'select', color = INK[0], noteColor = NOTES[0], penW = 5, shape = 'rect', sticker = STICKERS[0];
let drag = null, editor = null, selected = null, canvasEl = null, root = null;
const images = new Map();
const uid = () => Math.random().toString(36).slice(2, 9);
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) ({ items, view } = s); } catch {}
items.forEach((i) => { i.id ||= uid(); });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ items, view })); } catch {} syncUI(); };
const snapshot = () => { history.push(JSON.stringify(items)); if (history.length > 80) history.shift(); redoStack = []; };
const scaleFor = (c) => (c.height / 1080) * view.zoom;
const centre = () => ({ x: view.x + 960 / view.zoom, y: view.y + 540 / view.zoom });
const rtl = (t) => /[\u0600-\u06FF]/.test(t);
const SHAPES = ['rect', 'round', 'ellipse', 'diamond', 'triangle'];
const byId = (id) => items.find((i) => i.id === id);

function wrap(ctx, text, max) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
const font = (px, w = 600) => `${w} ${px}px Alexandria, "Segoe UI", system-ui, sans-serif`;

function textBlock(ctx, text, cx, cy, max, px, fill) {
  ctx.font = font(px); ctx.fillStyle = fill; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = rtl(text) ? 'rtl' : 'ltr';
  const lines = wrap(ctx, text, max), lh = px * 1.4;
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lh));
}

// Where a connector leaves a box, heading toward (tx, ty).
function edgePoint(it, tx, ty) {
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2, dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const k = 1 / Math.max(Math.abs(dx) / (Math.abs(it.w) / 2 || 1), Math.abs(dy) / (Math.abs(it.h) / 2 || 1));
  return [cx + dx * Math.min(k, 1), cy + dy * Math.min(k, 1)];
}

function arrowLine(ctx, x1, y1, x2, y2, head = true) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  if (head) for (const d of [-0.45, 0.45]) { ctx.moveTo(x2, y2); ctx.lineTo(x2 - 22 * Math.cos(a + d), y2 - 22 * Math.sin(a + d)); }
  ctx.stroke();
}

function drawItem(ctx, it) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = it.color || INK[0]; ctx.lineWidth = it.width || 4; ctx.lineCap = ctx.lineJoin = 'round';
  const { x, y, w, h } = it;
  if (it.type === 'pen' || it.type === 'hl') {
    if (it.type === 'hl') { ctx.globalAlpha = 0.35; ctx.lineWidth = 28; }
    ctx.beginPath(); it.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    if (it.pts.length === 1) ctx.lineTo(it.pts[0][0] + 0.1, it.pts[0][1]);
    ctx.stroke();
  } else if (it.type === 'link') {
    const a = byId(it.from), b = byId(it.to);
    if (a && b) {
      const p = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2), q = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2);
      arrowLine(ctx, ...p, ...q);
      if (it.text) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; ctx.font = font(22); const tw = ctx.measureText(it.text).width; ctx.fillStyle = '#fbfbfd'; ctx.fillRect(mx - tw / 2 - 6, my - 16, tw + 12, 32); textBlock(ctx, it.text, mx, my, 300, 22, it.color); }
    }
  } else if (it.type === 'arrow' || it.type === 'line') arrowLine(ctx, x, y, x + w, y + h, it.type === 'arrow');
  else if (SHAPES.includes(it.type)) {
    ctx.beginPath();
    if (it.type === 'rect') ctx.rect(x, y, w, h);
    else if (it.type === 'round') ctx.roundRect(Math.min(x, x + w), Math.min(y, y + h), Math.abs(w), Math.abs(h), 24);
    else if (it.type === 'ellipse') ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
    else if (it.type === 'diamond') { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); }
    else { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }
    if (it.fill) { ctx.fillStyle = it.fill; ctx.fill(); }
    ctx.stroke();
    if (it.text) textBlock(ctx, it.text, x + w / 2, y + h / 2, Math.abs(w) - 30, 26, '#111827');
  } else if (it.type === 'frame') {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#c3c8d4'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.font = font(22); ctx.fillStyle = '#6b7280'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left'; ctx.fillText(it.text || 'Frame', x, y - 8);
  } else if (it.type === 'note') {
    ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; ctx.fillStyle = it.fill; ctx.fillRect(x, y, w, h); ctx.shadowColor = 'transparent';
    if (it.text) textBlock(ctx, it.text, x + w / 2, y + h / 2, w - 30, 28, '#111827');
  } else if (it.type === 'text') {
    ctx.font = font(32); ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.direction = rtl(it.text) ? 'rtl' : 'ltr';
    const lines = wrap(ctx, it.text, 900);
    it.w = Math.max(40, ...lines.map((l) => ctx.measureText(l).width)); it.h = lines.length * 46;
    lines.forEach((l, i) => ctx.fillText(l, ctx.direction === 'rtl' ? it.x : x, y + i * 46));
  } else if (it.type === 'sticker') {
    ctx.font = `${h * 0.85}px "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.text, x + w / 2, y + h / 2);
  } else if (it.type === 'comment') {
    ctx.fillStyle = '#4f46e5'; ctx.beginPath(); ctx.roundRect(x, y, 48, 48, [24, 24, 24, 4]); ctx.fill(); textBlock(ctx, '💬', x + 24, y + 24, 48, 22, '#fff');
    if (it.text) { ctx.font = font(22); const lines = wrap(ctx, it.text, 320); const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28;
      ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x + 56, y, bw, lines.length * 32 + 18, 12); ctx.fill(); ctx.shadowColor = 'transparent';
      textBlock(ctx, it.text, x + 56 + bw / 2, y + 9 + (lines.length * 32) / 2, 320, 22, '#111827'); }
  } else if (it.type === 'image') {
    let img = images.get(it.src);
    if (!img) { img = new Image(); img.src = it.src; images.set(it.src, img); }
    if (img.complete && img.naturalWidth) ctx.drawImage(img, x, y, w, h);
  }
  ctx.restore();
}

export function drawBoard(ctx, canvas) {
  const W = canvas.width, H = canvas.height, k = scaleFor(canvas);
  ctx.save();
  ctx.fillStyle = '#fbfbfd'; ctx.fillRect(0, 0, W, H);
  const step = 40 * k;
  if (step > 8) {
    ctx.fillStyle = '#d5d9e2';
    for (let x = (((-view.x * k) % step) + step) % step; x < W; x += step)
      for (let y = (((-view.y * k) % step) + step) % step; y < H; y += step) ctx.fillRect(x, y, 2, 2);
  }
  ctx.scale(k, k); ctx.translate(-view.x, -view.y);
  items.filter((i) => i.type === 'frame').forEach((it) => drawItem(ctx, it));
  items.filter((i) => i.type !== 'frame').forEach((it) => drawItem(ctx, it));
  ctx.restore();
  placeSelection();
}

function bounds(it) {
  if (it.pts) { const xs = it.pts.map((p) => p[0]), ys = it.pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
  if (it.type === 'link') { const a = byId(it.from), b = byId(it.to); if (!a || !b) return [0, 0, 0, 0]; const [p, q] = [bounds(a), bounds(b)]; const mx = (p[0] + p[2] + q[0] + q[2]) / 4, my = (p[1] + p[3] + q[1] + q[3]) / 4; return [mx - 30, my - 30, mx + 30, my + 30]; }
  return [Math.min(it.x, it.x + it.w), Math.min(it.y, it.y + it.h), Math.max(it.x, it.x + it.w), Math.max(it.y, it.y + it.h)];
}
const hit = (p, not) => [...items].sort((a, b) => (a.type === 'frame' ? -1 : 0) - (b.type === 'frame' ? -1 : 0)).reverse()
  .find((it) => { if (it === not) return false; const [a, b, c, d] = bounds(it); return p.x >= a - 10 && p.x <= c + 10 && p.y >= b - 10 && p.y <= d + 10; });

function world(e, canvas) {
  const r = canvas.getBoundingClientRect(), k = scaleFor(canvas);
  return { x: ((e.clientX - r.left) / r.width) * canvas.width / k + view.x, y: ((e.clientY - r.top) / r.height) * canvas.height / k + view.y };
}
function screenPoint(x, y) {
  const r = canvasEl.getBoundingClientRect(), k = scaleFor(canvasEl) * (r.width / canvasEl.width);
  return [r.left + (x - view.x) * k, r.top + (y - view.y) * k, k];
}

function placeSelection() {
  const box = root?.querySelector('.bd-sel'); if (!box) return;
  if (!selected || !items.includes(selected) || root.classList.contains('hidden') || !canvasEl?.offsetParent) { box.style.display = 'none'; return; }
  const [a, b, c, d] = bounds(selected), [x, y, k] = screenPoint(a, b), o = root.getBoundingClientRect();
  Object.assign(box.style, { display: 'block', left: `${x - o.left - 4}px`, top: `${y - o.top - 4}px`, width: `${(c - a) * k + 8}px`, height: `${(d - b) * k + 8}px` });
  box.querySelector('i').style.display = selected.pts || selected.type === 'link' || selected.type === 'text' ? 'none' : 'block';
}

function openEditor(it, isNew) {
  closeEditor();
  const box = document.createElement('textarea');
  box.className = 'board-editor'; box.dir = 'auto'; box.placeholder = 'اكتب واضغط Enter'; box.value = it.text || '';
  const [sx, sy] = screenPoint(it.x, it.y);
  box.style.left = `${Math.max(8, Math.min(sx, innerWidth - 260))}px`; box.style.top = `${Math.max(8, Math.min(sy, innerHeight - 110))}px`;
  const commit = () => {
    if (editor !== box) return;
    editor = null; const text = box.value.trim(); box.remove();
    if (!text && it.type === 'text') items = items.filter((i) => i !== it);
    else it.text = text;
    save();
  };
  if (!isNew) snapshot();
  box.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); commit(); } if (ev.key === 'Escape') { box.value = it.text || ''; commit(); } });
  box.addEventListener('blur', commit);
  box.commit = commit;
  document.body.append(box); editor = box; box.focus();
}
export function closeEditor() { editor?.commit(); }

const add = (it) => { snapshot(); const n = { id: uid(), color, width: 4, x: 0, y: 0, w: 0, h: 0, ...it }; items.push(n); return n; };

export function boardDown(e, canvas) {
  canvasEl = canvas; closeFlyout(); closeEditor();
  const p = world(e, canvas);
  if (e.button === 1 || tool === 'pan') { drag = { pan: true, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; return; }
  e.preventDefault();
  if (tool === 'select') {
    const it = hit(p);
    if (it && it === selected && e.detail >= 2 && !it.pts && it.type !== 'image') { openEditor(it); return; }
    selected = it || null;
    if (it) { snapshot(); drag = { move: it, last: p, inside: it.type === 'frame' ? items.filter((o) => o !== it && o.type !== 'link' && (([a, b]) => a >= it.x && b >= it.y && a <= it.x + it.w && b <= it.y + it.h)(bounds(o))) : [] }; }
    else drag = { pan: true, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  } else if (tool === 'eraser') { snapshot(); drag = { erase: true }; boardMove(e, canvas); }
  else if (tool === 'pen' || tool === 'hl') drag = { draw: add({ type: tool, width: penW, pts: [[p.x, p.y]] }) };
  else if (tool === 'note') { const n = add({ type: 'note', fill: noteColor, x: p.x - 110, y: p.y - 110, w: 220, h: 220, text: '' }); setTool('select'); selected = n; openEditor(n, true); }
  else if (tool === 'text') { const n = add({ type: 'text', x: p.x, y: p.y, text: '' }); setTool('select'); openEditor(n, true); }
  else if (tool === 'comment') { const n = add({ type: 'comment', x: p.x, y: p.y - 48, w: 48, h: 48, text: '' }); setTool('select'); openEditor(n, true); }
  else if (tool === 'sticker') add({ type: 'sticker', x: p.x - 50, y: p.y - 50, w: 100, h: 100, text: sticker }), save();
  else if (tool === 'link') { const a = hit(p); if (a && !a.pts && a.type !== 'link') drag = { from: a }; }
  else drag = { draw: add({ type: tool === 'shape' ? shape : tool, x: p.x, y: p.y }), from: p };
  syncUI();
}
export function boardMove(e, canvas) {
  if (!drag) return;
  if (drag.pan) { const r = canvas.getBoundingClientRect(), f = canvas.width / r.width / scaleFor(canvas); view.x = drag.vx - (e.clientX - drag.x) * f; view.y = drag.vy - (e.clientY - drag.y) * f; return; }
  const p = world(e, canvas);
  if (drag.erase) { const it = hit(p); if (it) items.splice(items.indexOf(it), 1); }
  else if (drag.size) { drag.size.w = Math.max(30, p.x - drag.size.x); drag.size.h = Math.max(30, p.y - drag.size.y); }
  else if (drag.move) {
    const dx = p.x - drag.last.x, dy = p.y - drag.last.y;
    for (const it of [drag.move, ...drag.inside]) { if (it.pts) it.pts = it.pts.map(([x, y]) => [x + dx, y + dy]); else { it.x += dx; it.y += dy; } }
    drag.last = p;
  } else if (drag.draw?.pts) drag.draw.pts.push([p.x, p.y]);
  else if (drag.draw) { drag.draw.w = p.x - drag.draw.x; drag.draw.h = p.y - drag.draw.y; }
}
export function boardUp(e) {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.from?.id && e && canvasEl) { const b = hit(world(e, canvasEl), d.from); if (b && !b.pts && b.type !== 'link') { add({ type: 'link', from: d.from.id, to: b.id }); setTool('select'); } }
  if (d.draw && !d.draw.pts) {
    const it = d.draw;
    if (Math.abs(it.w) < 8 && Math.abs(it.h) < 8) { const size = it.type === 'frame' ? [960, 540] : [220, 140]; it.w = size[0]; it.h = size[1]; }
    if (SHAPES.includes(it.type) || it.type === 'frame') { if (it.w < 0) { it.x += it.w; it.w *= -1; } if (it.h < 0) { it.y += it.h; it.h *= -1; } }
    setTool('select'); selected = it;
  }
  save();
}
export function boardWheel(e, canvas) {
  canvasEl = canvas;
  if (!e.ctrlKey && (e.deltaX || e.shiftKey)) { view.x += (e.deltaX || e.deltaY) / view.zoom; save(); return; }
  const before = world(e, canvas);
  view.zoom = Math.min(4, Math.max(0.2, view.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
  const after = world(e, canvas);
  view.x += before.x - after.x; view.y += before.y - after.y; save();
}
function zoomTo(z) { const c = centre(); view.zoom = Math.min(4, Math.max(0.2, z)); view.x = c.x - 960 / view.zoom; view.y = c.y - 540 / view.zoom; save(); }
function fit() {
  if (!items.length) { view = { x: 0, y: 0, zoom: 1 }; return save(); }
  const b = items.filter((i) => i.type !== 'link').map(bounds);
  const [x1, y1, x2, y2] = [Math.min(...b.map((v) => v[0])), Math.min(...b.map((v) => v[1])), Math.max(...b.map((v) => v[2])), Math.max(...b.map((v) => v[3]))];
  view.zoom = Math.min(1.2, 1600 / Math.max(1, x2 - x1), 860 / Math.max(1, y2 - y1));
  view.x = (x1 + x2) / 2 - 960 / view.zoom; view.y = (y1 + y2) / 2 - 540 / view.zoom; save();
}

export function addImage(file) {
  if (!file?.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / img.width, 700 / img.height), w = img.width * k, h = img.height * k, c = centre();
      images.set(reader.result, img); selected = add({ type: 'image', src: reader.result, x: c.x - w / 2, y: c.y - h / 2, w, h }); save();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function exportImage() {
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
  const keep = selected; selected = null; drawBoard(c.getContext('2d'), c); selected = keep; placeSelection();
  c.toBlob((blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Recora board ${new Date().toISOString().slice(0, 10)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); });
}

/* ------------------------------------------------------------ diagrams */
// Lay nodes out in levels following the arrows (top to bottom).
function placeGraph(nodes, edges, title) {
  snapshot();
  const level = new Map(nodes.map((n) => [n.id, 0]));
  for (let i = 0; i < nodes.length; i += 1) for (const e of edges) if (level.has(e.from) && level.has(e.to)) level.set(e.to, Math.min(nodes.length - 1, Math.max(level.get(e.to), level.get(e.from) + 1)));
  const rows = [];
  nodes.forEach((n) => (rows[level.get(n.id)] ||= []).push(n));
  const c = centre(), real = rows.filter(Boolean), top = c.y - (real.length * 200) / 2, ids = new Map();
  if (title) items.push({ id: uid(), type: 'text', x: c.x - title.length * 9, y: top - 80, w: 0, h: 0, text: title, color: INK[0] });
  real.forEach((row, r) => row.forEach((n, i) => {
    const type = ['rect', 'round', 'ellipse', 'diamond', 'note'].includes(n.shape) ? n.shape : 'round';
    const it = { id: uid(), type, x: c.x + (i - (row.length - 1) / 2) * 320 - 130, y: top + r * 200, w: 260, h: type === 'diamond' ? 150 : 110,
      text: String(n.text || ''), color: INK[2], width: 3, fill: NOTES[[2, 3, 0, 4, 5, 1][r % 6]] };
    ids.set(n.id, it.id); items.push(it);
  }));
  edges.forEach((e) => ids.has(e.from) && ids.has(e.to) && items.push({ id: uid(), type: 'link', from: ids.get(e.from), to: ids.get(e.to), text: e.text || '', color: INK[0], width: 3 }));
  fit();
}
const fromLines = (text) => { const nodes = text.split('\n').map((t, i) => ({ id: i, text: t })); return [nodes, nodes.slice(1).map((n, i) => ({ from: i, to: n.id }))]; };

// The answer is a title line and one step per line; tidy whatever comes around them.
export function tidyLines(text) {
  return String(text).split('\n')
    .map((l) => l.replace(/\*|#|`/g, '').replace(/^[\s\d٠-٩.)\-•–]+/, '').split(/[:：]\s+\S/)[0].replace(/[:：.]\s*$/, '').trim())
    .filter((l) => l && l.length <= 60).slice(0, 9);
}
// Without the service: the steps you typed yourself, separated by lines, arrows, commas or "ثم".
export function ownSteps(text) {
  return String(text).split(/\n|->|→|←|،|,|؛|\s+ثم\s+|\s+وبعدين\s+/).map((t) => t.trim()).filter(Boolean).slice(0, 12);
}
// Pollinations: a free, open-source service that needs no key (30 drawings a day). Only the text you type is sent.
async function askForSteps(topic) {
  const res = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(45000),
    body: JSON.stringify({ model: 'openai', messages: [
      { role: 'system', content: 'ترسم مخططات. ترد بعنوان قصير في أول سطر، وبعده من 4 إلى 8 خطوات، كل خطوة في سطر من كلمتين لخمس كلمات. من غير ترقيم ولا شرح. اكتب بلغة المستخدم.' },
      { role: 'user', content: topic }] }),
  });
  if (!res.ok) throw new Error(res.status === 402 || res.status === 429 ? 'حد الخدمة المجانية خلص النهارده' : `الخدمة مش متاحة (${res.status})`);
  return tidyLines((await res.json()).choices?.[0]?.message?.content || '');
}

const TEMPLATES = {
  'رحلة العميل': () => fromLines(tr('وعي\nاهتمام\nتفكير\nشراء\nولاء')),
  'هيكل الإعلان': () => fromLines(tr('الهوك\nالمشكلة\nالحل\nالدليل\nالدعوة للفعل')),
  'خريطة ذهنية': () => [[{ id: 0, text: tr('الفكرة الرئيسية'), shape: 'ellipse' }, ...[1, 2, 3].map((i) => ({ id: i, text: tr(`فرع ${i}`) }))], [1, 2, 3].map((i) => ({ from: 0, to: i }))],
  'قرار (نعم / لا)': () => [[{ id: 0, text: tr('السؤال؟'), shape: 'diamond' }, { id: 1, text: tr('الخطوة أ') }, { id: 2, text: tr('الخطوة ب') }], [{ from: 0, to: 1, text: tr('نعم') }, { from: 0, to: 2, text: tr('لا') }]],
};

/* ------------------------------------------------------------- toolbar */
const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  ai: P('<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18.5 15.5v5M16 18h5"/>'),
  select: P('<path d="M5 3l14 8-6 1.5L10 19z"/>'), pan: P('<path d="M8 12V5.5a1.5 1.5 0 013 0V11m0-6.5a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v8c0 4-2.5 7-6.5 7S6 18.5 4 13.5c-.5-1.5 1.5-2.5 2.5-1L8 15"/>'),
  templates: P('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M10 9v12"/>'), note: P('<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/>'),
  text: P('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'), shape: P('<rect x="3" y="3" width="8" height="8" rx="1"/><circle cx="17" cy="7" r="4"/><path d="M7 14l4 7H3zM14 20l7-7M16 13h5v5"/>'),
  pen: P('<path d="M4 20c3-1 4-1 6-3L20 7a2.8 2.8 0 00-4-4L6 13c-2 2-1 4-2 7z"/>'), frame: P('<path d="M7 2v20M17 2v20M2 7h20M2 17h20"/>'),
  sticker: P('<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>'), comment: P('<path d="M21 12a9 9 0 01-13.5 7.8L3 21l1.2-4.5A9 9 0 1121 12z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>'),
  link: P('<circle cx="6" cy="18" r="3"/><rect x="14" y="3" width="7" height="7" rx="1"/><path d="M6 15V9a3 3 0 013-3h2M14 17h6m-3-3l3 3-3 3"/>'),
  more: P('<path d="M12 5v14M5 12h14"/>'), undo: P('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>'), redo: P('<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>'),
};
const TOOLS = [['ai', 'ارسم بالـ AI'], ['select', 'تحديد وتحريك (V)'], ['pan', 'تحريك البورد (H)'], ['templates', 'قوالب'], ['note', 'ورقة ملاحظة (N)'], ['text', 'نص (T)'], ['shape', 'أشكال وأسهم (S)'], ['pen', 'أقلام (P)'], ['frame', 'إطار (F)'], ['sticker', 'ستيكرز'], ['comment', 'تعليق (C)'], ['link', 'وصّل عنصرين (L)'], ['more', 'صورة ومسح']];
const GROUP = { pen: 'pen', hl: 'pen', eraser: 'pen', shape: 'shape', arrow: 'shape', line: 'shape' };

function setTool(t) { tool = t; if (t !== 'select') selected = null; syncUI(); }
function closeFlyout() { root?.querySelector('.bd-fly')?.remove(); }
function syncUI() {
  if (!root) return;
  root.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === (GROUP[tool] || tool)));
  root.querySelector('.bd-pct').textContent = `${Math.round(view.zoom * 100)}%`;
  placeSelection();
}
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; if (tag === 'button') n.type = 'button'; return n; };
const btn = (parent, html, title, fn, cls) => { const b = el('button', cls, html); b.title = title; b.onclick = fn; parent.append(b); return b; };

function flyout(anchor, build) {
  const open = root.querySelector('.bd-fly'); const same = open?.dataset.for === anchor.dataset.tool; closeFlyout(); if (same) return;
  const f = el('div', 'bd-fly'); f.dataset.for = anchor.dataset.tool; build(f); root.append(f);
  f.style.top = `${Math.max(8, Math.min(anchor.getBoundingClientRect().top - root.getBoundingClientRect().top, root.clientHeight - f.offsetHeight - 8))}px`;
}
const swatches = (f, list, get, set) => { const row = el('div', 'bd-row'); list.forEach((c) => { const b = btn(row, '', c, () => { set(c); row.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }, 'bd-sw'); b.style.background = c; b.classList.toggle('on', get() === c); }); f.append(row); };
const grid = (f, list) => { const g = el('div', 'bd-grid'); list.forEach(([label, title, fn]) => btn(g, label, title, () => { fn(); closeFlyout(); })); f.append(g); };
const paint = (c) => { color = c; if (selected && !selected.fill && selected.type !== 'image') { snapshot(); selected.color = c; save(); } };

function open(id, b) {
  if (['select', 'pan', 'text', 'frame', 'comment', 'link'].includes(id)) { closeFlyout(); setTool(id); return; }
  if (id === 'note') { setTool('note'); flyout(b, (f) => swatches(f, NOTES, () => noteColor, (c) => { noteColor = c; if (selected?.type === 'note') { snapshot(); selected.fill = c; save(); } })); }
  else if (id === 'pen') { if (GROUP[tool] !== 'pen') setTool('pen'); flyout(b, (f) => {
    grid(f, [['✏️', 'قلم', () => setTool('pen')], ['🖍️', 'تظليل', () => setTool('hl')], ['🧽', 'ممحاة', () => setTool('eraser')]]);
    swatches(f, INK, () => color, paint);
    const row = el('div', 'bd-row'); [3, 5, 10, 18].forEach((w) => btn(row, `<span style="width:${w + 4}px;height:${w + 4}px"></span>`, `${w}px`, () => { penW = w; closeFlyout(); }, 'bd-dot')); f.append(row);
  }); }
  else if (id === 'shape') { setTool('shape'); flyout(b, (f) => {
    grid(f, [['▭', 'مستطيل', 'rect'], ['▢', 'حواف ناعمة', 'round'], ['◯', 'دائرة', 'ellipse'], ['◇', 'معيّن', 'diamond'], ['△', 'مثلث', 'triangle']].map(([l, t, s]) => [l, t, () => { shape = s; setTool('shape'); }])
      .concat([['➜', 'سهم', () => setTool('arrow')], ['╱', 'خط', () => setTool('line')]]));
    swatches(f, INK, () => color, paint);
  }); }
  else if (id === 'sticker') { setTool('sticker'); flyout(b, (f) => grid(f, STICKERS.map((s) => [s, s, () => { sticker = s; setTool('sticker'); }]))); }
  else if (id === 'ai') flyout(b, (f) => {
    f.classList.add('bd-ai');
    f.append(el('b', '', '✨ ارسم بالـ AI'));
    const ta = el('textarea'); ta.dir = 'auto'; ta.placeholder = 'مثال: رحلة العميل لمنتج عسل طبيعي'; f.append(ta);
    const status = el('div', 'small', 'خدمة مجانية من غير مفتاح. الكلام اللي تكتبه بس هو اللي بيتبعت ليها.');
    const put = (title, steps) => { placeGraph(...fromLines(steps.join('\n')), title); closeFlyout(); setTool('select'); };
    const go = btn(f, 'ارسم', '', async () => {
      const topic = ta.value.trim(); if (!topic) return;
      go.disabled = true; status.textContent = 'بيرسم…';
      try {
        const [title, ...steps] = await askForSteps(topic);
        if (!steps.length) throw new Error('الرد طلع فاضي');
        put(title, steps);
      } catch (e) {
        const mine = ownSteps(topic);
        if (mine.length > 1) { put('', mine); return; }
        status.textContent = `${e.name === 'TimeoutError' || e.name === 'TypeError' ? 'مفيش نت أو الخدمة مش بترد' : e.message}. اكتب خطواتك بنفسك (كل خطوة في سطر) ودوس ارسم.`;
        go.disabled = false;
      }
    }, 'primary');
    f.append(status);
  });
  else if (id === 'templates') flyout(b, (f) => { Object.entries(TEMPLATES).forEach(([name, make]) => btn(f, name, name, () => { placeGraph(...make(), name); closeFlyout(); setTool('select'); }, 'bd-item')); });
  else if (id === 'more') flyout(b, (f) => {
    const pick = el('input'); pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true; pick.onchange = () => { addImage(pick.files[0]); closeFlyout(); }; f.append(pick);
    btn(f, '🖼️ أضف صورة (أو Ctrl+V)', '', () => pick.click(), 'bd-item');
    btn(f, '📥 احفظ البورد كصورة', '', () => { exportImage(); closeFlyout(); }, 'bd-item');
    btn(f, '🗑️ امسح البورد كله', '', () => { snapshot(); items = []; selected = null; view = { x: 0, y: 0, zoom: 1 }; save(); closeFlyout(); }, 'bd-item');
  });
}

const undo = () => { if (history.length) { redoStack.push(JSON.stringify(items)); items = JSON.parse(history.pop()); selected = null; save(); } };
const redo = () => { if (redoStack.length) { history.push(JSON.stringify(items)); items = JSON.parse(redoStack.pop()); selected = null; save(); } };
const remove = () => { if (!selected) return; snapshot(); items = items.filter((i) => i !== selected && i.from !== selected.id && i.to !== selected.id); selected = null; save(); };

export function attachBoard(container, canvas) { closeFlyout(); selected = null; canvasEl = canvas; container.append(root); syncUI(); }
export function buildToolbar(container, canvas) {
  root = container; canvasEl = canvas;
  const bar = el('div', 'bd-tools'); TOOLS.forEach(([id, title]) => { const b = btn(bar, ICON[id], title, () => open(id, b)); b.dataset.tool = id; });
  const hist = el('div', 'bd-hist'); btn(hist, ICON.undo, 'تراجع (Ctrl+Z)', undo); btn(hist, ICON.redo, 'إعادة (Ctrl+Y)', redo);
  const zoom = el('div', 'bd-zoom'); btn(zoom, '⛶', 'اعرض الكل', fit); btn(zoom, '−', 'تصغير', () => zoomTo(view.zoom / 1.2)); btn(zoom, '', '100%', () => zoomTo(1), 'bd-pct'); btn(zoom, '+', 'تكبير', () => zoomTo(view.zoom * 1.2));
  const sel = el('div', 'bd-sel', '<i></i>');
  const handle = sel.querySelector('i');
  handle.addEventListener('pointerdown', (e) => { e.preventDefault(); handle.setPointerCapture(e.pointerId); snapshot(); drag = { size: selected }; });
  handle.addEventListener('pointermove', (e) => boardMove(e, canvasEl));
  handle.addEventListener('pointerup', () => { drag = null; save(); });
  root.append(bar, hist, zoom, sel);
  const keys = { v: 'select', h: 'pan', n: 'note', t: 'text', s: 'shape', p: 'pen', f: 'frame', c: 'comment', l: 'link' };
  document.addEventListener('keydown', (e) => {
    if (root.classList.contains('hidden') || !canvasEl.offsetParent || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && e.code === 'KeyY') { e.preventDefault(); redo(); }
    else if (mod && e.code === 'KeyD' && selected && !selected.pts && selected.type !== 'link') { e.preventDefault(); selected = add({ ...selected, id: uid(), x: selected.x + 30, y: selected.y + 30 }); save(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') remove();
    else if (e.key === 'Escape') { closeFlyout(); selected = null; setTool('select'); }
    else if (!mod && keys[e.code.slice(-1).toLowerCase()] && e.code.startsWith('Key')) setTool(keys[e.code.slice(-1).toLowerCase()]);
  });
  syncUI();
}
