# إضافة مشروع جديد

خمس خطوات، بدون لمس أي HTML يدويًا.

## 1. ضع الصور

انسخ صور اللوحة إلى `assets/img/projects/` بصيغة JPG، وسمِّها باسم قصير بالإنجليزي، مثل `inventory-dashboard.jpg`. الصورة الأولى في المشروع هي الغلاف.

ثم شغّل:

```bash
python scripts/images.py
```

يولّد لكل صورة نسختين WebP بعرض 600 و1200 في `assets/img/projects/webp/`، وصورة مشاركة 1200×630 في `assets/img/og/<slug>.jpg` تُستخدم في `og:image`.

## 2. أضف مدخلًا في `data/projects.json`

```json
{
  "slug": "inventory-dashboard",
  "order": 60,
  "featured": false,
  "status": "published",
  "title": { "ar": "لوحة المخزون", "en": "Inventory dashboard" },
  "summary": { "ar": "سطران يشرحان المشكلة وما بنيته.", "en": "Two lines on the problem and what you built." },
  "tools": ["excel"],
  "sectors": ["other"],
  "sector_label": { "ar": "أخرى", "en": "Other" },
  "case_items": [
    { "label": { "ar": "ما تتابعه اللوحة", "en": "What the dashboard tracks" },
      "value": { "ar": "…", "en": "…" } }
  ],
  "images": [
    { "file": "inventory-dashboard.jpg", "width": 1200, "height": 653,
      "caption": { "ar": "وصف الصورة بالعربي", "en": "Image description" } }
  ]
}
```

- `tools`: `excel` أو `powerbi` أو `looker` أو `sql` أو `sheets`.
- `sectors`: `finance` أو `sales` أو `realestate` أو `hr` أو `projects` أو `other`.
- كل حقل اختياري (مثل `challenge` و`solution` و`result` و`metrics` و`deliverables` و`embed` و`sample_file` و`year`) إذا تُرك فارغًا لا يظهر للزائر، ولا يُكتب مكانه أي نص مؤقت.
- ممنوع اختراق الأرقام: أي رقم لم يُعتمد يبقى خارج الملف ويُكتب في `TODO.md`.

## 3. شغّل البناء

```bash
node scripts/build.mjs
```

يولّد صفحات المشروع بالعربي والإنجليزي، وبطاقات الأعمال، وبطاقات «أعمال مختارة» في الرئيسية، وروابط السابق والتالي، و`sitemap.xml`، وبيانات JSON-LD لكل مشروع.

البناء يفشل برسالة واضحة، ولا يكتب أي ملف، إذا: تكرر `slug`، أو غابت ترجمة، أو لم توجد صورة، أو كانت أداة أو قطاعًا خارج القوائم، أو اختلف عدد التقييمات المعروضة عن `stats.reviews`.

## 4. راجع

افتح الصفحة المولّدة محليًا على 390 و1366، عربي وإنجليزي، فاتح وداكن:

```bash
python -m http.server 8000
```

## 5. ارفع

```bash
git add -A && git commit -m "add project: inventory-dashboard" && git push
```

## تحذير التضمين التفاعلي

`embed` يقبل `looker` أو `powerbi` أو `video`. الصفحة تعرض صورة الغلاف وزر «شغّل اللوحة»، ولا تُحمّل `iframe` إلا بعد الضغط، مع `sandbox` ووصف نصي.

**نشر Power BI على الويب وروابط Looker العامة يراها أي شخص على الإنترنت.** لا تُستخدم إلا ببيانات مُخفاة أو تجريبية، أو بموافقة كتابية من صاحب البيانات. لا تضف رابطًا عامًا للوحة تحتوي بيانات عميل حقيقية.
