// Full Arabic <-> English switching. The page is written in Arabic (plus the keyed strings in app.js);
// this translates every other piece of interface text as it appears, and puts the Arabic back on switching.
// Things the user typed (names, links, notes, captions) and the adhkar are left alone.

const EN = {
  // shell
  'وايت بورد': 'Whiteboard', 'لينكاتي': 'My links', 'سجّل · اشرح · شارك': 'Record · Explain · Share', 'الوضع الداكن': 'Dark mode', 'اللغة': 'Language',
  'الوايت بورد': 'Whiteboard', 'سجّل وأنا بشرح': 'Record while I explain', 'وايت بورد + كاميرا': 'Whiteboard + camera', 'ارجع للشاشة': 'Back to screen',
  // setup
  'خلفية الكاميرا': 'Camera background', 'من غير تغيير': 'No change', 'تمويه': 'Blur', 'أبيض': 'White', 'استوديو رمادي': 'Grey studio', 'دافي': 'Warm', 'غامق': 'Dark', 'صورة من عندي': 'My own picture',
  'ماقدرتش أفتح الصورة دي': "Couldn't open this picture", 'اسم': 'Name', 'اسم التسجيل': 'Recording name',
  'المتصفح هيطلب منك الكاميرا والمايك، وبعدين التسجيل يبدأ.': 'Your browser asks for the camera and microphone, then recording starts.',
  // library, editor
  '🔍 دوّر باسم التسجيل': '🔍 Search recordings by name', '📍 علامة': '📍 Marker', 'انسخ العلامات': 'Copy markers', 'اتنسخت ✓': 'Copied ✓',
  'انسخ لينك Drive': 'Copy Drive link', 'بيجيب اللينك…': 'Getting the link…', 'افتح فولدر التسجيلات': 'Open recordings folder', 'غيّر الفولدر': 'Change folder',
  'شارك أو احفظ على الموبايل': 'Share or save to phone', 'اللينك اتنسخ ✓': 'Link copied ✓',
  // captions
  'الكابشن': 'Captions', 'الفيديو زي ما هو': 'Keep the video as it is', 'كابشن عربي': 'Arabic captions', 'كابشن إنجليزي (وانت بتتكلم عربي)': 'English captions (while you speak Arabic)',
  'بيشتغل على جهازك، والرام بيرجع أول ما يخلص.': 'Runs on your computer and frees the memory when done.', 'اعمل الكابشن': 'Make captions',
  'الكابشن متاح في برنامج Recora على الويندوز بس.': 'Captions are available in the Recora Windows program only.',
  'احفظ الفيديو بالكابشن': 'Save video with captions', 'التسجيل مفيهوش صوت أقدر أقراه': "This recording has no sound I can read", 'تعذّر فتح الفيديو': "Couldn't open the video",
  'بيجهّز الصوت…': 'Preparing the sound…', 'الكابشن بيشتغل في برنامج Recora على الويندوز': 'Captions work in the Recora Windows program',
  'مفيش كلام واضح في التسجيل': 'No clear speech in this recording', 'راجع السطور وصلّح اللي محتاج (كل سطر كابشن، متغيّرش عددهم)، وبعدين دوس الزرار.': 'Check the lines and fix what needs fixing (one caption per line, keep the same number), then press the button.',
  'خلص ✅': 'Done ✅', 'ماقدرتش أنزّل موديل الكلام. اتأكد من النت.': "Couldn't download the speech model. Check your internet.",
  'التنزيل ما كملش، جرّب تاني.': "The download didn't finish, try again.", 'فيه تفريغ شغال دلوقتي.': 'A transcription is already running.',
  'محرك الكابشن مش موجود في فولدر البرنامج.': 'The caption engine is missing from the program folder.', 'بيسمع التسجيل ويكتب…': 'Listening and writing…',
  // links
  'اللينكات اللي هتشرح عليها': 'The links you explain on', 'اسم اللينك (اختياري)': 'Link name (optional)', 'احفظ': 'Save', '🔍 دوّر في اللينكات': '🔍 Search links',
  'لسه مفيش لينكات.': 'No links yet.', 'افتح': 'Open', 'انسخ': 'Copy', 'امسح': 'Delete', 'اللينك ده مش مظبوط': "That link doesn't look right",
  // widgets
  'ذكر · دوس للتالي': 'Dhikr · tap for next', 'تذكير': 'Remind me', 'إيقاف': 'Off', 'كل 10 دقايق': 'Every 10 minutes', 'كل 20 دقيقة': 'Every 20 minutes', 'كل 30 دقيقة': 'Every 30 minutes', 'كل ساعة': 'Every hour',
  'سجّل الشاشة': 'Record screen', 'الكاميرا بس': 'Camera only', 'الملقّن': 'Teleprompter', '📜 الملقّن': '📜 Teleprompter', 'لقطة شاشة': 'Screenshot',
  'تسجيل': 'recordings', 'إجمالي المدة': 'total time', 'آخر تسجيل': 'Last recording', 'لسه مفيش تسجيلات': 'No recordings yet', 'نصيحة': 'Tip',
  // install
  '📲 نزّل التطبيق': '📲 Install the app', 'تنزيل على الموبايل': 'Install on your phone',
  'على الآيفون: افتح الموقع في Safari، دوس زرار المشاركة، وبعدين "إضافة إلى الشاشة الرئيسية".': 'On iPhone: open the site in Safari, tap Share, then "Add to Home Screen".',
  'على الأندرويد أو الكمبيوتر: افتح الموقع في Chrome، دوس القايمة (⋮)، وبعدين "تثبيت التطبيق".': 'On Android or a computer: open the site in Chrome, open the menu (⋮), then "Install app".',
  'تمام': 'OK', 'مقفول': 'Off', 'اتحفظ في مكتبتك ✓': 'Saved to your library ✓', 'حرّك بداية أو نهاية القص الأول.': 'Move the trim start or end first.', 'إنهاء': 'Stop', 'إيقاف مؤقت / تكملة': 'Pause / resume',
  'ادخل بحساب Google': 'Sign in with Google', 'البرنامج ده خاص بصاحبه.': 'This app is private to its owner.', 'الحساب ده مش مسموح له.': 'This account is not allowed.',
  // board
  'اكتب واضغط Enter': 'Type and press Enter', 'ارسم بالـ AI': 'Draw with AI', '✨ ارسم بالـ AI': '✨ Draw with AI', 'مثال: رحلة العميل لمنتج عسل طبيعي': 'Example: customer journey for a natural honey product',
  'خدمة مجانية من غير مفتاح. الكلام اللي تكتبه بس هو اللي بيتبعت ليها.': 'A free service, no key. Only the text you type is sent to it.',
  'ارسم': 'Draw', 'بيرسم…': 'Drawing…', 'الرد طلع فاضي': 'The answer came back empty', 'مفيش نت أو الخدمة مش بترد': 'No internet, or the service is not answering',
  'حد الخدمة المجانية خلص النهارده': "Today's free limit is used up",
  '🖼️ أضف صورة (أو Ctrl+V)': '🖼️ Add picture (or Ctrl+V)', '📥 احفظ البورد كصورة': '📥 Save board as picture', '🗑️ امسح البورد كله': '🗑️ Clear the whole board',
  'تراجع (Ctrl+Z)': 'Undo (Ctrl+Z)', 'إعادة (Ctrl+Y)': 'Redo (Ctrl+Y)', 'اعرض الكل': 'Fit all', 'تصغير': 'Zoom out', 'تكبير': 'Zoom in',
  'تحديد وتحريك (V)': 'Select and move (V)', 'تحريك البورد (H)': 'Move the board (H)', 'قوالب': 'Templates', 'ورقة ملاحظة (N)': 'Sticky note (N)', 'نص (T)': 'Text (T)',
  'أشكال وأسهم (S)': 'Shapes and arrows (S)', 'أقلام (P)': 'Pens (P)', 'إطار (F)': 'Frame (F)', 'ستيكرز': 'Stickers', 'تعليق (C)': 'Comment (C)', 'وصّل عنصرين (L)': 'Connect two items (L)', 'صورة ومسح': 'Picture and clear',
  'قلم': 'Pen', 'تظليل': 'Highlighter', 'ممحاة': 'Eraser', 'مستطيل': 'Rectangle', 'حواف ناعمة': 'Rounded', 'دائرة': 'Circle', 'معيّن': 'Diamond', 'مثلث': 'Triangle', 'سهم': 'Arrow', 'خط': 'Line',
  'رحلة العميل': 'Customer journey', 'هيكل الإعلان': 'Ad structure', 'خريطة ذهنية': 'Mind map', 'قرار (نعم / لا)': 'Decision (yes / no)',
  'وعي': 'Awareness', 'اهتمام': 'Interest', 'تفكير': 'Consideration', 'شراء': 'Purchase', 'ولاء': 'Loyalty', 'الهوك': 'Hook', 'المشكلة': 'Problem', 'الحل': 'Solution', 'الدليل': 'Proof', 'الدعوة للفعل': 'Call to action',
  'الفكرة الرئيسية': 'Main idea', 'فرع': 'Branch', 'السؤال؟': 'The question?', 'الخطوة أ': 'Step A', 'الخطوة ب': 'Step B', 'نعم': 'Yes', 'لا': 'No', 'علامة': 'Marker',
  // desktop windows, tray
  'سجّل الشاشة والكاميرا': 'Record screen and camera', 'سجّل على الوايت بورد': 'Record on the whiteboard', 'افتح الوايت بورد': 'Open whiteboard', 'مكتبتي': 'My library',
  'افتح البرنامج': 'Open the program', 'اخفي النقطة': 'Hide the dot', 'خروج': 'Quit', 'افتح Recora': 'Open Recora', 'إظهار النقطة العايمة': 'Show the floating dot', 'يشتغل لوحده مع Windows': 'Start with Windows',
  'الصق الاسكريبت هنا ودوس تشغيل. الشباك ده مش بيظهر في التسجيل.': "Paste your script here and press play. This window doesn't appear in the recording.",
  '▶ تشغيل': '▶ Play', '⏸ وقّف': '⏸ Pause', 'من الأول': 'From the top', 'السرعة': 'Speed', 'الخط': 'Text size', 'اقفل': 'Close',
  '📸 اللقطة اتحفظت واتنسخت': '📸 Screenshot saved and copied', 'ماقدرتش أصوّر الشاشة': "Couldn't capture the screen",
  'التسجيل مش موجود في Google Drive على الجهاز.': 'This recording is not in Google Drive on this computer.',
  'فتحتلك الفيديو في Drive على المتصفح: كليك يمين ← Share ← Copy link.': 'I opened the video in Drive in your browser: right click → Share → Copy link.',
  'لفّ الشاشة بالعرض عشان تشوف أكبر.': 'Turn your phone sideways for a bigger view.',
};
const AR = /[\u0600-\u06ff]/;
export const currentLang = () => { try { return localStorage.getItem('zrec-lang') || 'ar'; } catch { return 'ar'; } };

// Sentences with a changing part. Captured parts are translated too.
const PATTERNS = [
  [/^اتحفظ على Drive: (.*)$/s, (a) => `Saved to Drive: ${a}`],
  [/^اتحفظ على الجهاز \(Drive مش موجود\): (.*)$/s, (a) => `Saved on this computer (no Drive): ${a}`],
  [/^Google Drive: (.*)$/s, (a) => `Google Drive: ${a}`],
  [/^على الجهاز: (.*)$/s, (a) => `On this computer: ${a}`],
  [/^أمسح "(.*)"؟$/s, (a) => `Delete "${a}"?`, true],
  [/^📍 علامة عند (.*)$/s, (a) => `📍 Marker at ${a}`],
  [/^بيتحط الكابشن على الفيديو… (.*)$/s, (a) => `Adding captions to the video… ${a}`],
  [/^بينزّل موديل الكلام \(أول مرة بس، 190 ميجا\)… (.*)$/s, (a) => `Downloading the speech model (first time only, 190 MB)… ${a}`],
  [/^بيسمع التسجيل ويكتب… (.*)$/s, (a) => `Listening and writing… ${a}`],
  [/^محرك الكابشن وقف (.*)$/s, (a) => `The caption engine stopped ${a}`],
  [/^الخدمة مش متاحة \((.*)\)$/s, (a) => `The service is unavailable (${a})`],
  [/^(.*)\. اكتب خطواتك بنفسك \(كل خطوة في سطر\) ودوس ارسم\.$/s, (a) => `${a}. Type your own steps (one per line) and press Draw.`],
  [/^فرع (\d+)$/, (n) => `Branch ${n}`],
  [/^Something went wrong: (.*)$/s, (a) => `Something went wrong: ${a}`],
];

export function toEnglish(text) {
  const s = String(text);
  if (!AR.test(s)) return s;
  const [, lead, core, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  if (Object.hasOwn(EN, core)) return lead + EN[core] + tail;
  if (core.includes('\n') && core.split('\n').every((l) => Object.hasOwn(EN, l))) return lead + core.split('\n').map((l) => EN[l]).join('\n') + tail;
  for (const [re, fn, verbatim] of PATTERNS) {
    const m = re.exec(core);
    if (m) return lead + fn(...m.slice(1).map((part) => (verbatim ? part : toEnglish(part)))) + tail;
  }
  return s;
}
// For text that never reaches the page as an element: dialogs, clipboard, new board items.
export const tr = (s) => (currentLang() === 'en' ? toEnglish(s) : s);

/* ------------------------------------------------------------- the page */
const ATTRS = ['title', 'placeholder', 'aria-label', 'label', 'alt'];
const SKIP = '#dhikrText, .link-text, [data-user], script, style, textarea';
const seen = new WeakMap(); // node -> { key: { ar, en } }

function swap(node, key, value, write, english) {
  const memo = seen.get(node) || {};
  if (english) {
    const en = toEnglish(value);
    if (en !== value) { memo[key] = { ar: value, en }; seen.set(node, memo); write(en); }
  } else if (memo[key] && memo[key].en === value) write(memo[key].ar);
}
function visit(node, english) {
  if (node.nodeType === Node.TEXT_NODE) {
    const p = node.parentElement;
    if (p && !p.closest(SKIP)) swap(node, 'text', node.nodeValue, (v) => { node.nodeValue = v; }, english);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  for (const a of ATTRS) if (node.hasAttribute(a)) swap(node, a, node.getAttribute(a), (v) => node.setAttribute(a, v), english);
  if (node.matches('script, style')) return;
  for (const child of node.childNodes) visit(child, english);
}

let started = false;
export function startTranslator() {
  if (started || typeof document === 'undefined') return;
  started = true;
  const root = document.documentElement;
  const dress = () => {
    const l = currentLang();
    if (root.lang !== l) root.lang = l;
    const dir = l === 'ar' ? 'rtl' : 'ltr';
    if (root.dir !== dir) root.dir = dir;
  };
  dress();
  visit(root, currentLang() === 'en');
  new MutationObserver((list) => {
    const english = currentLang() === 'en';
    if (list.some((m) => m.target === root && m.attributeName === 'lang')) { visit(root, english); return; }
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => visit(n, english));
      else if (m.type === 'characterData') visit(m.target, english);
      else if (english && m.target !== root) { const v = m.target.getAttribute(m.attributeName); if (v != null) swap(m.target, m.attributeName, v, (x) => m.target.setAttribute(m.attributeName, x), true); }
    }
  }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'lang'] });
  // Another window of the program changed the language.
  addEventListener('storage', (e) => { if (e.key === 'zrec-lang') dress(); });
}
startTranslator();
