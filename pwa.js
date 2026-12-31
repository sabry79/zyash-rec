// The website as an installable app, plus the parts of the Windows program a browser can do itself.
const $ = (s) => document.querySelector(s);
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export function initWeb() {
  const web = location.protocol === 'https:' || location.protocol === 'http:';
  if (!web || window.desktop) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.warn(e));

  let offer = null;
  const button = $('#installBtn');
  if (!installed) button.classList.remove('hidden');
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; });
  addEventListener('appinstalled', () => button.classList.add('hidden'));
  button.addEventListener('click', async () => {
    if (offer) { offer.prompt(); await offer.userChoice; offer = null; } else $('#installHelp').showModal();
  });
}

export function openPrompter() {
  if (window.desktop) { window.desktop.tool('prompter'); return; }
  let sheet = $('#prompterSheet');
  if (!sheet) {
    sheet = document.createElement('iframe'); sheet.id = 'prompterSheet'; sheet.src = 'prompter.html'; sheet.className = 'prompter-sheet';
    document.body.append(sheet);
    addEventListener('message', (e) => { if (e.origin === location.origin && e.data === 'recora-prompter-close') sheet.classList.add('hidden'); });
  } else sheet.classList.toggle('hidden');
}
