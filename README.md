# المهندس

## عروض الواجهة الرئيسية

بعد إعداد Supabase، نفّذ `supabase/migrations/0016_hero_offers.sql` في SQL Editor.
من لوحة الإدارة > التسويق > «صور عروض الواجهة الرئيسية» يمكنك رفع صورة أو
إدخال رابط صورة HTTPS، ثم تحديد عنوان ووصف ورابط انتقال وترتيب وحالة العرض.
زر «حفظ» يطبّق التعديلات، وأزرار الأسهم تغيّر الترتيب، ويمكن حذف الصورة.
تظهر التغييرات على `/` بعد حفظها. إذا لم تُنفّذ migration أو لم توجد عروض
نشطة، تعرض الصفحة صورة العضوية الافتراضية دون خطأ.

منصة عربية لإدارة وبيع اشتراكات الأدوات الرقمية، مبنية بأسلوب App Router وTailwind CSS ومتصلة بـ Supabase.

## التشغيل

1. انسخ `.env.example` إلى `.env.local`.
2. أضف Project URL وPublishable Key وSecret Key ورقم واتساب.
3. نفّذ `supabase/migrations/0001_initial_schema.sql` من SQL Editor.
4. نفّذ `supabase/seed.sql` لإضافة المنتجات.
5. شغّل الموقع بالأمر `npm run dev`.

عند عدم وجود مفاتيح Supabase يعمل الموقع في وضع معاينة آمن ببيانات تجريبية.

## تعيين حساب الأدمن

احصل على UUID الخاص بحسابك من Authentication > Users ثم نفّذ:

```sql
update public.profiles
set role = 'admin'
where id = 'YOUR-USER-UUID';
```

## فحص الاشتراكات اليومي

انشر الدالة الموجودة في `supabase/functions/subscription-reminder` باسم
`subscription-reminder`، ثم جدول تشغيلها يوميًا. الدالة تحدّث الاشتراكات المنتهية
وتجمع الاشتراكات التي ستنتهي خلال سبعة أيام. إذا ضبطت
`SUBSCRIPTION_REMINDER_WEBHOOK_URL` ترسل القائمة إلى Webhook خارجي.

الجدول المقترح: `0 5 * * *` للتشغيل الساعة 05:00 UTC.
