// Built-in whiteboard. It draws straight into the recording canvas, so whatever you sketch is in the video.
const KEY = 'zrec-board';
const COLORS = ['#111827', '#ef4444', '#2563eb', '#16a34a', '#f59e0b', '#8b5cf6'];
const TOOLS = [['select', '↖', 'تحريك عنصر'], ['pan', '✋', 'تحريك البورد'], ['pen', '✏️', 'قلم'], ['hl', '🖍️', 'تظليل'], ['arrow', '➜', 'سهم'],
  ['rect', '▭', 'مستطيل'], ['ellipse', '◯', 'دائرة'], ['text', 'T', 'نص'], ['note', '🗒️', 'ورقة ملاحظة'], ['eraser', '🧽', 'ممحاة']];

let items = [], redoStack = [], history = [];
let view = { x: 0, y: 0, zoom: 1 };
let tool = 'pen', color = COLORS[0], drag = null, editor = null;
const images = new Map();
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) ({ items, view } = saved); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ items, view })); } catch {} };
const snapshot = () => { history.push(JSON.stringify(items)); if (history.length > 60) history.shift(); redoStack = []; };

const scaleFor = (canvas) => (canvas.height / 1080) * view.zoom;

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

function drawItem(ctx, it) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = it.color; ctx.lineWidth = it.width || 5; ctx.lineCap = ctx.lineJoin = 'round';
  if (it.type === 'pen' || it.type === 'hl') {
    if (it.type === 'hl') { ctx.globalAlpha = 0.35; ctx.lineWidth = 28; }
    ctx.beginPath(); it.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (it.pts.length === 1) ctx.lineTo(it.pts[0][0] + 0.1, it.pts[0][1]);
    ctx.stroke();
  } else if (it.type === 'arrow') {
    const a = Math.atan2(it.h, it.w), x2 = it.x + it.w, y2 = it.y + it.h;
    ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(x2, y2);
    for (const d of [-0.45, 0.45]) { ctx.moveTo(x2, y2); ctx.lineTo(x2 - 26 * Math.cos(a + d), y2 - 26 * Math.sin(a + d)); }
    ctx.stroke();
  } else if (it.type === 'rect') ctx.strokeRect(it.x, it.y, it.w, it.h);
  else if (it.type === 'ellipse') { ctx.beginPath(); ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2, Math.abs(it.w / 2), Math.abs(it.h / 2), 0, 0, Math.PI * 2); ctx.stroke(); }
  else if (it.type === 'text' || it.type === 'note') {
    ctx.font = '600 32px Alexandria, system-ui, sans-serif'; ctx.textBaseline = 'top'; ctx.direction = /[\u0600-\u06FF]/.test(it.text) ? 'rtl' : 'ltr';
    ctx.textAlign = 'left';
    const lines = wrap(ctx, it.text, it.type === 'note' ? 260 : 900);
    const widest = Math.max(40, ...lines.map((l) => ctx.measureText(l).width));
    it.w = it.type === 'note' ? 300 : widest; it.h = it.type === 'note' ? Math.max(300, lines.length * 44 + 40) : lines.length * 44;
    if (it.type === 'note') { ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 14; ctx.fillStyle = it.fill; ctx.fillRect(it.x, it.y, it.w, it.h); ctx.shadowBlur = 0; ctx.fillStyle = '#111827'; }
    const pad = it.type === 'note' ? 20 : 0;
    lines.forEach((l, i) => ctx.fillText(l, it.x + pad, it.y + pad + i * 44));
  } else if (it.type === 'image') {
    let img = images.get(it.src);
    if (!img) { img = new Image(); img.src = it.src; images.set(it.src, img); }
    if (img.complete && img.naturalWidth) ctx.drawImage(img, it.x, it.y, it.w, it.h);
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
  items.forEach((it) => drawItem(ctx, it));
  ctx.restore();
}

function bounds(it) {
  if (it.pts) { const xs = it.pts.map((p) => p[0]), ys = it.pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
  return [Math.min(it.x, it.x + it.w), Math.min(it.y, it.y + it.h), Math.max(it.x, it.x + it.w), Math.max(it.y, it.y + it.h)];
}
const hit = (p) => [...items].reverse().find((it) => { const [a, b, c, d] = bounds(it); return p.x >= a - 12 && p.x <= c + 12 && p.y >= b - 12 && p.y <= d + 12; });

function world(e, canvas) {
  const r = canvas.getBoundingClientRect(), k = scaleFor(canvas);
  return { x: ((e.clientX - r.left) / r.width) * canvas.width / k + view.x, y: ((e.clientY - r.top) / r.height) * canvas.height / k + view.y };
}

function openEditor(e, at, type) {
  closeEditor();
  const box = document.createElement('textarea');
  box.className = 'board-editor'; box.dir = 'auto'; box.placeholder = 'اكتب وبعدين اضغط Enter';
  box.style.left = `${Math.min(e.clientX, innerWidth - 260)}px`; box.style.top = `${Math.min(e.clientY, innerHeight - 110)}px`;
  const commit = () => {
    if (editor !== box) return;
    editor = null; const text = box.value.trim(); box.remove();
    if (!text) return;
    snapshot(); items.push({ type, x: at.x, y: at.y, w: 0, h: 0, text, color, fill: '#fde68a' }); save();
  };
  box.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); commit(); } if (ev.key === 'Escape') { box.value = ''; commit(); } });
  box.addEventListener('blur', commit);
  box.commit = commit;
  document.body.append(box); editor = box; box.focus();
}
export function closeEditor() { editor?.commit(); }

export function boardDown(e, canvas) {
  const p = world(e, canvas);
  if (e.button === 1 || tool === 'pan') { drag = { pan: true, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; return; }
  if (tool === 'text' || tool === 'note') { e.preventDefault(); openEditor(e, p, tool); return; }
  if (tool === 'eraser') { snapshot(); drag = { erase: true }; boardMove(e, canvas); return; }
  if (tool === 'select') { const it = hit(p); if (it) { snapshot(); drag = { move: it, last: p }; } return; }
  snapshot();
  const it = tool === 'pen' || tool === 'hl' ? { type: tool, color, width: 5, pts: [[p.x, p.y]] } : { type: tool, color, width: 5, x: p.x, y: p.y, w: 0, h: 0 };
  items.push(it); drag = { draw: it };
}
export function boardMove(e, canvas) {
  if (!drag) return;
  if (drag.pan) { const r = canvas.getBoundingClientRect(), f = canvas.width / r.width / scaleFor(canvas); view.x = drag.vx - (e.clientX - drag.x) * f; view.y = drag.vy - (e.clientY - drag.y) * f; return; }
  const p = world(e, canvas);
  if (drag.erase) { const it = hit(p); if (it) items.splice(items.indexOf(it), 1); }
  else if (drag.move) {
    const dx = p.x - drag.last.x, dy = p.y - drag.last.y, it = drag.move;
    if (it.pts) it.pts = it.pts.map(([x, y]) => [x + dx, y + dy]); else { it.x += dx; it.y += dy; }
    drag.last = p;
  } else if (drag.draw.pts) drag.draw.pts.push([p.x, p.y]);
  else { drag.draw.w = p.x - drag.draw.x; drag.draw.h = p.y - drag.draw.y; }
}
export function boardUp() { if (drag) save(); drag = null; }
export function boardWheel(e, canvas) {
  const before = world(e, canvas);
  view.zoom = Math.min(4, Math.max(0.25, view.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
  const after = world(e, canvas);
  view.x += before.x - after.x; view.y += before.y - after.y; save();
}

export function addImage(file) {
  if (!file?.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / img.width, 700 / img.height), w = img.width * k, h = img.height * k;
      images.set(reader.result, img); snapshot();
      items.push({ type: 'image', src: reader.result, x: view.x + 960 / view.zoom - w / 2, y: view.y + 540 / view.zoom - h / 2, w, h, color: '#000' }); save();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

export function buildToolbar(el) {
  const mk = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.onclick = fn; el.append(b); return b; };
  const toolBtns = TOOLS.map(([id, label, title]) => { const b = mk(label, title, () => { closeEditor(); tool = id; toolBtns.forEach((x) => x.classList.toggle('on', x === b)); }); b.dataset.tool = id; b.classList.toggle('on', id === tool); return b; });
  const colorBtns = COLORS.map((c) => { const b = mk('', c, () => { color = c; colorBtns.forEach((x) => x.classList.toggle('on', x === b)); }); b.className = 'swatch'; b.style.background = c; b.classList.toggle('on', c === color); return b; });
  mk('↶', 'تراجع', () => { if (history.length) { redoStack.push(JSON.stringify(items)); items = JSON.parse(history.pop()); save(); } });
  mk('↷', 'إعادة', () => { if (redoStack.length) { history.push(JSON.stringify(items)); items = JSON.parse(redoStack.pop()); save(); } });
  const pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true; pick.onchange = () => { addImage(pick.files[0]); pick.value = ''; };
  el.append(pick); mk('🖼️', 'أضف صورة (أو الصق Ctrl+V)', () => pick.click());
  mk('🗑️', 'امسح البورد', () => { snapshot(); items = []; view = { x: 0, y: 0, zoom: 1 }; save(); });
}
