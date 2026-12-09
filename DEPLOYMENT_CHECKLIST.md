# نشر Backend على Cloud Run

1. أنشئ مشروع Google Cloud منفصلاً للتطبيق، وفعّل YouTube Data API v3 وCloud Run وSecret Manager.
2. أنشئ المفتاح من Google Cloud Console، ثم قيّده إلى YouTube Data API v3 وراقب الحصة.
3. أنشئ السر من جهازك دون كتابته في Git:

```bash
export YOUTUBE_API_KEY='ضع المفتاح محلياً فقط'
printf '%s' "$YOUTUBE_API_KEY" | gcloud secrets create vidox-youtube-api-key --data-file=-
unset YOUTUBE_API_KEY
```

4. امنح حساب خدمة Cloud Run صلاحية `Secret Manager Secret Accessor` على السر.
5. نفّذ النشر من مجلد `backend`:

```bash
export GCP_PROJECT_ID='project-id'
export GCP_REGION='me-central1'
./deploy-cloud-run.sh
```

6. اختبر `/healthz` ثم `/v1/recommendations`. يجب أن يعيد `/healthz` قيمة `configured: true` بعد ربط السر.
7. مرّر رابط الخدمة إلى Android في بناء منفصل:

```bash
./gradlew :app:assembleDebug \
  -PvidoxRecommendationsEndpoint=https://SERVICE_URL/v1/recommendations
```

الحاوية تثبت `yt-dlp` لمسار `/v1/resolve` الخاص بالروابط العامة. راقب تحديثاته وتراخيص مكوناته، ولا تستخدم المسار لتجاوز المصادقة أو CAPTCHA أو DRM.

لتشغيل Cobalt الخاص محلياً أو على خادمك:

```bash
cd backend/cobalt
export COBALT_API_URL=https://cobalt.example.com/
docker compose up -d
```

بعد ذلك اضبط `COBALT_API_URL` في Backend الرئيسي. أبقِ المنفذ محلياً أو احمه بمفتاح API وReverse Proxy قبل تعريضه للإنترنت.

لا تجعل عنوان الخدمة أو اسم السر سراً. لا تضع قيمة `YOUTUBE_API_KEY` في `gradle.properties` أو `BuildConfig` أو APK. قبل الإنتاج، راجع الحصة، سجلات الأخطاء، سياسة الخصوصية، وشروط YouTube API.
