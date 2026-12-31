const $ = (id) => document.getElementById(id);
const text = $('text');
for (const id of ['text', 'speed', 'size']) {
  const saved = localStorage.getItem(`recora-prompter-${id}`);
  if (saved !== null) $(id).value = saved;
  $(id).addEventListener('input', () => { localStorage.setItem(`recora-prompter-${id}`, $(id).value); text.style.fontSize = `${$('size').value}px`; });
}
text.style.fontSize = `${$('size').value}px`;
let playing = false, last = 0, pos = 0;
function step(now) {
  if (!playing) return;
  pos += ((now - last) / 1000) * Number($('speed').value); last = now;
  text.scrollTop = pos;
  if (pos >= text.scrollHeight - text.clientHeight) set(false); else requestAnimationFrame(step);
}
function set(on) {
  playing = on; $('play').textContent = on ? '⏸ وقّف' : '▶ تشغيل'; text.readOnly = on;
  if (on) { text.blur(); if (text.scrollTop >= text.scrollHeight - text.clientHeight - 40) text.scrollTop = 0; pos = text.scrollTop; last = performance.now(); requestAnimationFrame(step); }
}
$('play').onclick = () => set(!playing);
$('top').onclick = () => { text.scrollTop = 0; pos = 0; };
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && document.activeElement !== text) { e.preventDefault(); set(!playing); } });
text.addEventListener('paste', () => setTimeout(() => { text.setSelectionRange(0, 0); text.scrollTop = 0; }, 0));
// Inside the website the prompter is a sheet over the page, with its own close button.
if (window.parent !== window) { $('close').hidden = false; $('close').onclick = () => { set(false); window.parent.postMessage('recora-prompter-close', location.origin); }; }
