# مصادر Backend المفتوحة

يستخدم مسار `/v1/resolve` مشروع **yt-dlp** المفتوح المصدر من GitHub، مثبتاً في الحاوية عند الإصدار `2026.12.06`:

- المستودع: https://github.com/yt-dlp/yt-dlp
- الترخيص الأساسي للمصدر: Unlicense.
- مرجع التثبيت داخل Dockerfile: `2026.12.06`.
- ملف تراخيص الطرف الثالث: https://github.com/yt-dlp/yt-dlp/blob/master/THIRD_PARTY_LICENSES.txt

يستخدم Backend كذلك:

- Express: https://github.com/expressjs/express — MIT.
- express-rate-limit: https://github.com/express-rate-limit/express-rate-limit — MIT.
- dotenv: https://github.com/motdotla/dotenv — BSD-2-Clause.

ترخيص الكود المفتوح لا يمنح حق تنزيل أو إعادة توزيع محتوى YouTube أو Facebook. مسار resolver مقيّد بالمضيفات العامة المحددة، ولا يقبل Cookies أو بيانات دخول أو CAPTCHA أو DRM. يجب استخدامه فقط مع محتوى يملك المستخدم حق تنزيله أو يسمح المصدر بتنزيله.
