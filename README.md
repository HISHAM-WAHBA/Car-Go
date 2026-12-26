# CAR GO – ENGINE CARE (v2.0)

تطبيق عناية بالسيارة: سجل زيوت وتذكير بالصيانة، مراكز تغيير زيوت معتمدة مع تقييمات مستخدمين، كتالوج منتجات، ومساعد ذكي للزيوت. الواجهة WebView خفيفة (JS) مع جسر أندرويد آمن للتوكنات.

## البنية
- `assets/index.html` الواجهة الرئيسية، `assets/catalog.js` المنتجات، `assets/shops.js` محلات مبدئية (المنوفية)، `assets/lang.js` الترجمة الإنجليزية، `assets/fonts/` خط Orbitron لشاشة البداية، `assets/Neon Oil Drop Sports Car Emblem.png` شعار التطبيق.
- `src/eg/cargo/Main.java` WebView + SQLite محلي + تخزين توكن مشفر (Android Keystore) + تنبيهات؛ `src/eg/cargo/Rem.java` جدولة الإشعارات.
- `res/drawable-nodpi/icon.png` أيقونة التطبيق (نفس الشعار).
- `admin-app/` تطبيق الأدمن (WebView للوحة الإدارة).
- `server/worker.js` المساعد الذكي (cargo-ai)؛ `server/admin-worker.js` لوحة الإدارة والمحلات/المنتجات والإحصائيات (cargo-admin)؛ `server/users-worker.js` الحسابات ودخول الإيميل والتقييمات (cargo-users).

## الخدمات المطلوبة
- Cloudflare Workers + D1 باسم `DB` (نفس القاعدة للخادمين cargo-admin وcargo-users مقبولة).
- أسرار Cloudflare لكل Worker حسب الحاجة: `ANTHROPIC_API_KEY` (cargo-ai)، `ADMIN_PASSWORD` (cargo-admin وcargo-users لإشراف التقييمات)، `SENDGRID_API_KEY` + متغير `MAIL_FROM` (cargo-users لإرسال أكواد الإيميل)، ويُفضّل تعيين `ENC_KEY` (مفتاح Base64 بطول 32 بايت) و`HMAC_KEY` قبل الإطلاق العام — بدونها يشتغل الخادم بمفتاح مشتق للتجربة فقط. `DEV_ECHO=1` للتجربة المحلية فقط (بيرجع الكود في الرد) ويجب إيقافه في النشر.
- SendGrid مؤقتاً: فعّل Single Sender Verification على إيميلك واجعله قيمة `MAIL_FROM` (الخطة التجريبية 100 إيميل/يوم لمدة 60 يوم). قبل الإطلاق العام انتقل لدومين رسمي موثّق (DKIM) مع أي مزود.

## البناء
على Ubuntu 24.04 (أو GitHub Actions):
```
sudo apt-get install -y aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openjdk-17-jdk-headless
cd <repo> && sh build.sh        # الناتج out/CarGo.apk
cd admin-app && sh build.sh     # الناتج out/CarGoAdmin.apk
```
التوقيع: لو وُجد `release.keystore` (أو فُكّ من GitHub Secret باسم `CARGO_KEYSTORE_B64` مع كلمة المرور في `CARGO_KEYSTORE_PASSWORD`) يتم التوقيع به، وإلا يُولّد مؤقت. **لا ترفع ملف الـ keystore داخل المستودع أبداً**؛ احتفظ به في مكان آمن — هو المطلوب لأي تحديث مستقبلي. ارفع `versionCode`/`versionName` في `AndroidManifest.xml` مع كل إصدار (الحالي: عميل 2.0/code 20، أدمن 1.1/code 2).

## ملاحظات تشغيلية
- اعتماد المراكز: الحالة "معتمد رسميا" تتطلب إثبات اعتماد + تاريخ معاينة ميدانية + رقم عقد وتاريخ انتهائه (يتم التحقق في الواجهة وفي لوحة الإدارة). العقد المنتهي يُعامل كـ"قيد المراجعة" تلقائياً في التطبيق.
- التقييمات للمستخدمين المسجلين فقط، مرة واحدة لكل مستخدم ومركز، ويمكن إخفاء أي تقييم عبر `/admin/ratings` في cargo-users بمفتاح الأدمن.
- العروض والكوبونات مؤجلة عمداً لهذه النسخة (مكانها محجوز في الواجهة).
- بيانات المستخدمين (إيميل/موبايل/اسم) مشفرة على الخادم، والبحث عن الإيميل يتم ببصمة HMAC. حذف الحساب من التطبيق يحذف المستخدم وجلساته وتقييماته وأكواده.
