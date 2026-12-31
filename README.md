# Recora — مسجّل شاشة شخصي زي Loom

تطبيق ويب بيشتغل كله جوه المتصفح: من غير سيرفر، من غير حساب، ومن غير اشتراك.
الفيديوهات بتتحفظ على جهازك بس (جوه المتصفح نفسه).

## بيعمل إيه

- **تسجيل الشاشة** (الشاشة كلها، نافذة، أو تاب) + **فقاعة كاميرا** دائرية أو مربعة تقدر تسحبها لأي مكان وتكبّرها أو تخفيها وانت بتسجّل.
- **المايك** + **صوت الجهاز/التاب** (لو المتصفح والنظام بيسمحوا) متجمّعين في تراك صوت واحد، مع زرار كتم المايك.
- 3 أوضاع: شاشة + كاميرا، شاشة بس، كاميرا بس.
- عدّ تنازلي 3 ثواني، إيقاف مؤقت/استكمال، إنهاء، إلغاء.
- **تحكم عائم** (Chrome / Edge): نافذة صغيرة فوق أي برنامج فيها التايمر وإيقاف مؤقت وإنهاء، عشان تتحكم وانت في برنامج تاني.
- بعد التسجيل: معاينة، **قص البداية والنهاية** (سريع، أو دقيق بالثانية)، تحميل، **تحويل لـ MP4**، تغيير الاسم، حذف.
- **مكتبة** فيها كل تسجيلاتك بالصور المصغّرة والمدة والحجم.
- عربي وإنجليزي (زرار في الأعلى).

## إزاي تفتحه على جهازك

لازم يتفتح من سيرفر محلي (مش بالضغط المزدوج على الملف)، لأن المتصفح بيمنع تسجيل الشاشة وملفات الـ module من `file://`.

افتح Terminal جوه فولدر `loom-recorder` واكتب واحد من دول:

```
npx serve .
```

أو (لو عندك Python):

```
python3 -m http.server 8080
```

وبعدين افتح في Chrome أو Edge: `http://localhost:3000` (مع serve) أو `http://localhost:8080` (مع Python).

`localhost` بيتعامل كموقع آمن، فتسجيل الشاشة والكاميرا هيشتغلوا عادي.

## إزاي ترفعه مجانًا (عشان تفتحه من أي كمبيوتر)

الفولدر ده موقع ثابت (static)، فأي استضافة مجانية تنفع. الموقع لازم يكون `https`.

**GitHub Pages**
1. اعمل repo جديد وارفع فيه محتوى الفولدر (index.html و app.js و styles.css وفولدر vendor).
2. Settings ← Pages ← Source: `Deploy from a branch` ← `main` / `root` ← Save.
3. بعد دقيقة هيبقى على `https://USERNAME.github.io/REPO/`.

**Vercel**
1. `npx vercel` من جوه الفولدر (أو Import للـ repo من vercel.com).
2. Framework: `Other`، من غير build command، و output directory هو الفولدر نفسه.

ملاحظة: ملف `vendor/ffmpeg/ffmpeg-core.wasm` حجمه حوالي 32 ميجا، وده أقل من حد GitHub (100 ميجا للملف) وحد Vercel.

## حدود لازم تعرفها

- **الكمبيوتر بس**: تسجيل الشاشة مش مدعوم في متصفحات الموبايل. على الموبايل تقدر تستخدم وضع "الكاميرا بس".
- **أحسن تجربة على Chrome أو Edge**. Firefox و Safari بيسجلوا، بس التحكم العائم وبعض خيارات المشاركة مش موجودة فيهم.
- **صوت الجهاز**: على Windows و ChromeOS تقدر تشارك صوت الشاشة كلها. على Mac، Chrome بيسمح بصوت التاب بس (اختار تاب وفعّل "Share tab audio").
- **فقاعة الكاميرا بتتركّب جوه الفيديو نفسه** (على canvas)، فبتبان في الملف النهائي في أي وضع مشاركة.
- **التسجيلات محفوظة في المتصفح** (IndexedDB). لو مسحت بيانات الموقع أو المتصفح هتتمسح، فحمّل اللي محتاجه. التطبيق بيطلب من المتصفح يحفظها بشكل دائم، بس ده مش ضمان.
- **القص والتحويل** بيستخدموا ffmpeg.wasm، وبيتحمّل أول مرة بس (حوالي 32 ميجا). القص السريع دقته حوالي ثانية. القص الدقيق والتحويل لـ MP4 بيعيدوا الترميز فبياخدوا وقت قريب من طول الفيديو أو أكتر. الفيديوهات الكبيرة جدًا (فوق ~1.5 جيجا) ممكن متتعالجش جوه المتصفح.
- **الصيغة**: Chrome و Edge الحديثين بيسجلوا MP4 مباشرة (ده الافتراضي). لو المتصفح مش بيدعم، بيسجّل WebM، وتقدر تحوّله لـ MP4 من صفحة الفيديو.
- لو التاب بتاع التطبيق اتقفل أثناء التسجيل، التسجيل بيضيع. خلّي التاب مفتوح (ممكن في الخلفية).

## خطوات ممكن نضيفها بعدين

- **لينك مشاركة** زي Loom: رفع الفيديو تلقائيًا على Google Drive أو Cloudflare R2 أو Supabase وتجيب لينك تبعته.
- تسجيل الصوت فقط، رسم على الشاشة أثناء التسجيل، ترجمة تلقائية (captions).
- اختصارات كيبورد عامة (محتاجة إضافة Chrome).

## الملفات

- `index.html` – الواجهة
- `styles.css` – التصميم
- `app.js` – كل المنطق (تسجيل، تركيب الكاميرا، المكتبة، القص)
- `vendor/ffmpeg/` – ffmpeg.wasm (نسخة @ffmpeg/ffmpeg 0.12.15 و @ffmpeg/core 0.12.10). ffmpeg.wasm مرخّص MIT، والـ core مبني من FFmpeg ومكتبات منها x264 (GPL). للاستخدام الشخصي مفيش مشكلة.

---

## English summary

Browser-only personal screen recorder (Loom-style). Screen/window/tab + draggable camera bubble + mic and system audio, countdown, pause/resume, floating Picture-in-Picture controls (Chrome/Edge), local library in IndexedDB, trim (fast stream-copy or frame-accurate re-encode) and WebM→MP4 via ffmpeg.wasm loaded on demand.

Run locally with `npx serve .` (or `python3 -m http.server`) and open `http://localhost:…` in Chrome/Edge. Host free on GitHub Pages or Vercel as a static site (HTTPS required). Desktop only for screen capture.

## الكاميرا العايمة ولينك المشاركة

- بعد ما تختار الشاشة، اضغط "اعرض الكاميرا العايمة وابدأ" (Chrome / Edge). لو مشارك الشاشة كلها، النافذة العايمة نفسها هي اللي بتظهر في الفيديو.
- "لينك مشاركة" بيرفع الفيديو على Google Drive بتاعك ويعمل لينك أي حد معاه يقدر يتفرج. محتاج `GOOGLE_CLIENT_ID` في `config.js`.
- القفل (دخول بحساب Google بتاعك بس) بيشتغل لما `OWNER_SHA256` يتحط في `config.js`. هو قفل للواجهة، مش بيمنع حد ينسخ الكود العام.

## Captions, backgrounds, drawing
- **Captions** (installed Windows program): [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (MIT) with the `small-q5_1` model, about 190 MB downloaded once, about 0.5 GB of memory only while captioning.
- **Camera backgrounds**: [MediaPipe](https://github.com/google-ai-edge/mediapipe) selfie segmentation (Apache-2.0), in `vendor/mediapipe/`. Runs on your device.
- **AI drawing**: the free [Pollinations](https://github.com/pollinations/pollinations) text service, no key, limited per day. Only the text you type is sent. Without it, your own lines become the diagram.

## Phone and tablet (installable)
Open the site, then "Add to Home Screen" (iPhone, Safari) or "Install app" (Android, Chrome). It then opens like an app and works offline.
Phones can't record the screen, so they record the camera or the whiteboard with the camera. Captions need the Windows program.
Recordings are kept on each device separately.

## Languages
`i18n.js` switches the whole interface between Arabic and English, including the Windows program's own windows.
