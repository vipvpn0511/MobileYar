# موبایل‌یار | MobileYar

پروژه مدیریت تعمیرگاه موبایل — نسخه شروع فاز اول.

## وضعیت مخزن

این مخزن روی شاخه `main` مقداردهی اولیه شده است. فایل‌های کامل بسته شروع هنوز در مخزن قرار نگرفته‌اند؛ بنابراین GitHub Pages و ساخت APK تا بارگذاری سورس کامل فعال نخواهند شد.

## فناوری‌های هدف

- رابط فارسی و راست‌چین (RTL)
- طراحی مینیمال شیشه‌ای با طیف آبی و سفید
- PWA و اجرای آفلاین
- میزبانی وب با GitHub Pages
- آماده‌سازی بسته اندروید با Capacitor و GitHub Actions

## راه‌اندازی پس از افزودن سورس

1. فایل‌های پروژه را در ریشه مخزن قرار دهید؛ `index.html` باید در ریشه باشد.
2. از بخش Settings → Pages، در صورت استفاده از workflow، منبع انتشار را روی GitHub Actions بگذارید.
3. با هر Push به شاخه `main`، workflow انتشار اجرا می‌شود.
4. برای ساخت APK آزمایشی، workflow مربوط به Android Debug را از تب Actions اجرا کنید.

## ساختار مورد انتظار

```text
index.html
css/style.css
js/app.js
js/storage.js
js/utils.js
assets/icon.svg
manifest.webmanifest
sw.js
capacitor.config.json
.github/workflows/pages.yml
.github/workflows/android-debug.yml
tests/README.md
```

> نکته: تا زمانی که فایل‌های سورس واقعی در مخزن قرار نگرفته‌اند، اجرای workflowها ممکن است ناموفق باشد.