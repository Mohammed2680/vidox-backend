# VIDOX Recommendations Backend

خدمة صغيرة تفصل YouTube Data API عن تطبيق Android. المفتاح لا يدخل المستودع ولا APK؛ يجب تمرير `YOUTUBE_API_KEY` من Secret Manager أو متغير بيئة في بيئة التشغيل.

## التشغيل

```bash
cd backend
cp .env.example .env
# ضع المفتاح في Secret Manager أو .env محلياً فقط
npm install
YOUTUBE_API_KEY=... npm start
```

نقطة الخدمة:

```text
GET /v1/recommendations?q=technology&hl=ar&region=SA&pageToken=...
```

إذا لم يُرسل `q` يستخدم الخادم قيمة `DEFAULT_QUERY`، وقيمتها الافتراضية `technology`.

وتعيد DTO الذي ينتظره VIDOX: `items`, `videoId`, `title`, `channelTitle`, `thumbnailUrl`, `viewCount`, `duration`, `publishedAt`, و`nextPageToken`.

ولمسار الوسائط العامة يدعم الخادم:

```text
GET /v1/resolve?url=https://www.youtube.com/watch?v=...
```

يستخدم هذا المسار `yt-dlp` داخل الخادم فقط لإرجاع صيغ عامة مؤقتة للفيديوهات المسموح بها. لا يستخدم Cookies أو تسجيل الدخول أو CAPTCHA أو DRM، ولا يُفترض استخدامه لمحتوى غير مصرح بتنزيله.

يمكن تشغيل Cobalt الخاص اختيارياً من `backend/cobalt/docker-compose.yml`. عند ضبط `COBALT_API_URL` في Backend، يحاول مسار الوسائط استخدام خادم Cobalt أولاً ثم يعود إلى yt-dlp. لا تستخدم `api.cobalt.tools` في التطبيق؛ توثيق Cobalt يطلب تشغيل نسخة خاصة أو الحصول على إذن من مالك أي instance.

الخدمة تستخدم `search.list` للحصول على الفيديوهات العامة ثم `videos.list` لجلب المدة والمشاهدات. لا تعيد روابط بث أو تنزيل. يوجد Cache ذاكرة مؤقتة وRate Limiting واختبارات لتطبيع JSON وCache. للإنتاج استخدم HTTPS وSecret Manager ومراقبة quota وقاعدة Redis عند تعدد النسخ.

## اختبار الصحة

```bash
curl http://localhost:8080/healthz
```

قبل ربط APK، مرّر عنوان HTTPS العام أثناء البناء من دون وضع المفتاح:

```bash
./gradlew :app:assembleDebug -PvidoxRecommendationsEndpoint=https://api.example.com/v1/recommendations
```

أو اترك الخاصية غير مضبوطة ليبقى التطبيق في حالة المصدر غير المهيأ. لا تضع `YOUTUBE_API_KEY` في إعدادات Android.

للنشر بالحاوية:

```bash
docker build -t vidox-recommendations ./backend
docker run --rm -p 8080:8080 -e YOUTUBE_API_KEY="$YOUTUBE_API_KEY" vidox-recommendations
```
