# Skillink — الواجهة الأمامية (Next.js)

واجهة React/Next.js (App Router + TypeScript) لـ Skillink API، بثلاثة أدوار: **عميل (USER)** و**شركة (COMPANY)** و**أدمن (ADMIN)**. الواجهة عربية بالكامل (RTL)، وبلا مكتبات UI خارجية.

## التشغيل

```bash
npm install
cp .env.example .env.local   # عدّل API_PROXY_TARGET إن لزم
npm run dev                  # http://localhost:3001
```

- الباك اند (NestJS) يفترض أنه يعمل على `http://localhost:4000` (مثل الـ Postman). لذلك تعمل الواجهة على المنفذ **3001**.
- الطلبات تمر عبر `/api` و`/uploads` في Next ثم تُحوَّل إلى الخادم (`rewrites` في `next.config.mjs`)، فلا تحتاج إعداد CORS.
- لتتصل مباشرة بالخادم بدل الـ proxy: ضع `NEXT_PUBLIC_API_URL=http://localhost:4000/api` وفعّل CORS في الباك اند.
- في وضع التطوير تظهر في صفحة الدخول أزرار حسابات تجريبية (ريم، سامر، Acme، أدمن) من الـ collection. تختفي في `npm run build`.

## الصفحات حسب الدور

| الدور | المسار | الوظيفة |
|---|---|---|
| عام | `/login` `/register` | دخول، تسجيل عميل، تسجيل شركة (تنتظر موافقة الأدمن) |
| عميل | `/client` | رصيد الساعات، ما ينتظر إجراءً منك |
| | `/client/discover` | اقتراحات المطابقة + بحث بتصنيف + إرسال طلب |
| | `/client/requests` و`/[id]` | واردة/مرسلة، تقديم عرض، رفض، إلغاء، قبول العرض (ينشئ اتفاقية) |
| | `/client/agreements` و`/[id]` | تسليم، تأكيد استلام، إلغاء، فتح نزاع، تقييم |
| | `/client/disputes` و`/[id]` | نزاعاتي، رد المقدّم |
| | `/client/wallet` | شراء ساعات، العضوية المميزة، سجل الحركات والمدفوعات |
| | `/client/skills` `/client/profile` `/client/users/[id]` | المهارات، الملف الشخصي والصورة، الملف العام والتقييمات |
| شركة | `/company` | حالة الباقة، دفعها/تجديدها |
| | `/company/employees` | إضافة موظف بالبريد، فك الارتباط |
| أدمن | `/admin` | إحصائيات + تشغيل المهام المجدولة |
| | `/admin/disputes` و`/[id]` | طابور النزاعات وقرار SPLIT / FOR_PROVIDER / FOR_STUDENT |
| | `/admin/companies` `/admin/users` `/admin/categories` `/admin/settings` | اعتماد الشركات، تعطيل/تفعيل المستخدمين، التصنيفات، الإعدادات |

## البنية

```
app/                 الصفحات (client / company / admin + login / register)
components/          ui.tsx (مكونات أساسية + حلقة الساعات)، shell.tsx (الهيكل والحماية حسب الدور)، toast، modal...
lib/api.ts           الاتصال بالـ API: الرد الموحد، تجديد التوكن تلقائياً، إعادة المحاولة بعد 401
lib/auth.tsx         جلسة المستخدم (login / register / logout)
lib/types.ts         أنواع كل الردود كما في الـ collection
lib/format.ts        التواريخ وتسميات الحالات بالعربية
```

## ملاحظات

- التوكنات تُحفظ في `localStorage`. التجديد يتم قبل انتهاء الـ accessToken بـ 30 ثانية، وبطلب واحد مشترك لأن الـ refresh token يدور وجلسة واحدة لكل مستخدم.
- حماية الصفحات في المتصفح فقط (`Shell`)؛ الصلاحية الحقيقية يفرضها الـ Guards في الباك اند (403).
- قيم `sessionType` المستعملة: `ONLINE` و`IN_PERSON` و`BOTH`. أسماء الإعدادات في `SETTING_LABEL` (lib/format.ts) تخمينية ما عدا `HOUR_PRICE`؛ المفتاح غير المعروف يُعرض كما هو.
- شرط اكتمال الملف (`profileComplete`) يحدده الباك اند؛ الواجهة تعرض تنبيهاً عندما يكون `false` وتعرض رسالة الخطأ كما يرسلها الخادم.
