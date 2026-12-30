-- «المهندس» — بيانات بذرة Neon، تُشغَّل بعد neon/schema.sql.
-- المصادر: categories من 0006، باقات 0002، كتالوج 0005 (= supabase/seed.sql
-- حرفيًا عدا تعليق الترويسة)، site_settings/site_benefits من 0007،
-- store_settings من 0017. منتجات 0010 مجموعة جزئية من الكتالوج فلم تُكرر.
-- كل الإدخالات idempotent (on conflict) عدا site_benefits كما في الأصل
-- (لا قيد فريد عليها؛ إعادة التشغيل تكرر صفوفها الأربع).


-- التصنيفات (0006)
insert into public.categories (slug, name_ar, description, icon_key, sort_order, is_featured)
values
  ('AI', 'ذكاء اصطناعي', 'مساعدات الكتابة والصور والصوت بالذكاء الاصطناعي.', 'sparkles', 10, true),
  ('Design', 'تصميم', 'أدوات التصميم والمونتاج وصناعة المحتوى.', 'palette', 20, true),
  ('Productivity', 'إنتاجية', 'برامج الدراسة والعمل وتنظيم الملفات.', 'briefcase', 30, true),
  ('Assets', 'أصول رقمية', 'قوالب وصور وفيديوهات وملفات إبداعية.', 'layers', 40, true),
  ('Software', 'برامج', 'تراخيص البرامج وأنظمة التشغيل.', 'monitor', 50, false),
  ('Security', 'حماية وVPN', 'خدمات الخصوصية والاتصال الآمن.', 'shield', 60, false),
  ('Career', 'وظائف', 'أدوات تطوير المسار المهني.', 'badge', 70, false),
  ('Engineering', 'هندسة', 'برامج التصميم والنمذجة الهندسية.', 'ruler', 80, false),
  ('Membership', 'العضوية', 'مزايا وخصومات نادي المهندس.', 'crown', 90, false),
  ('Bundles', 'الباقات', 'مجموعات خدمات بسعر أوفر.', 'boxes', 100, true)
on conflict (slug) do update set
  name_ar = excluded.name_ar,
  description = excluded.description,
  icon_key = excluded.icon_key,
  sort_order = excluded.sort_order;

-- باقات (0002)
insert into public.products
  (slug, name, description, price, old_price, duration_days, duration_label, warranty, type, category, is_vip_membership)
values
  ('bundle-ai-starter', 'باقة الذكاء الاصطناعي', 'ChatGPT Plus + Gemini Pro + Grammarly Pro', 669, 747, 30, 'شهر', 'حسب كل خدمة', '3 خدمات', 'Bundles', false),
  ('bundle-creator', 'باقة المصمم', 'Canva Pro + Adobe Creative Cloud + Envato Elements', 789, 897, 30, 'شهر', 'حسب كل خدمة', '3 خدمات', 'Bundles', false),
  ('bundle-productivity', 'باقة العمل والدراسة', 'Microsoft 365 + Notion Education + iLovePDF Premium', 269, 297, 365, 'سنة', 'حسب كل خدمة', '3 خدمات', 'Bundles', false)
on conflict (slug) do nothing;

-- الكتالوج (0005 / seed.sql)
insert into public.products
  (slug, name, description, price, old_price, duration_days, duration_label, warranty, type, category, is_vip_membership)
values
  ('chatgpt-plus', 'ChatGPT Plus', 'وصول أسرع وأولوية لأحدث نماذج ChatGPT لمساعدتك في الكتابة والبحث والعمل اليومي.', 349, null, 30, 'شهر', 'شهر', 'مشترك', 'AI', false),
  ('gemini-pro-private', 'Gemini Pro', 'حساب خاص للاستخدام الاحترافي مع مدة طويلة مناسبة للدراسة والعمل وصناعة المحتوى.', 499, null, 548, 'سنة ونصف', 'سنة ونصف', 'خاص', 'AI', false),
  ('gemini-pro-shared', 'Gemini Pro', 'اشتراك اقتصادي بمدة طويلة يتيح لك الاستفادة من أدوات Gemini المتقدمة.', 199, null, 548, 'سنة ونصف', 'سنة ونصف', 'مشترك', 'AI', false),
  ('canva-pro', 'Canva Pro', 'أدوات تصميم احترافية وقوالب ومكتبة محتوى واسعة للمصممين وصنّاع المحتوى.', 99, null, 1095, '3 سنوات', '3 سنوات', 'رسمي', 'Design', false),
  ('adobe-creative-cloud-month', 'Adobe Creative Cloud', 'مجموعة تطبيقات Adobe الإبداعية لجهاز واحد، مناسبة للتصميم والمونتاج والإنتاج.', 399, null, 30, 'شهر', 'شهر', 'جهاز واحد', 'Design', false),
  ('adobe-creative-cloud-quarter', 'Adobe Creative Cloud', 'ثلاثة أشهر من تطبيقات Adobe الإبداعية للمشروعات الممتدة وفرق المحتوى.', 999, null, 90, '3 شهور', '3 شهور', '3 شهور', 'Design', false),
  ('elevenlabs', 'ElevenLabs', 'إنشاء أصوات واقعية بالذكاء الاصطناعي للتعليق الصوتي والفيديو والبودكاست.', 2800, null, 365, 'سنة', 'سنة', 'خاص / مشترك', 'AI', false),
  ('envato-elements', 'Envato Elements', 'مكتبة ضخمة من القوالب والفيديوهات والصور والخطوط والملفات الإبداعية.', 399, null, 30, 'شهر', 'شهر', 'مشترك', 'Assets', false),
  ('microsoft-365', 'Microsoft Office 365', 'حساب Office للعمل على Word وExcel وPowerPoint وخدمات Microsoft السحابية.', 99, null, 365, 'سنة', 'شهر', 'حساب', 'Productivity', false),
  ('windows-11-pro', 'Windows 11 Pro', 'مفتاح أصلي لتفعيل Windows 11 Pro على جهازك بشكل دائم.', 199, null, 36500, 'مدى الحياة', 'تفعيل دائم', 'مفتاح أصلي', 'Software', false),
  ('windows-10-pro', 'Windows 10 Pro', 'مفتاح أصلي لتفعيل Windows 10 Pro مع تفعيل دائم.', 130, null, 36500, 'مدى الحياة', 'تفعيل دائم', 'مفتاح أصلي', 'Software', false),
  ('ilovepdf', 'iLovePDF Premium', 'أدوات متقدمة لتحرير وضغط وتحويل ملفات PDF بسرعة ومن أي جهاز.', 99, null, 365, 'سنة', 'شهر', 'حساب', 'Productivity', false),
  ('claude-pro', 'Claude AI Pro', 'حساب خاص للاستفادة من Claude في التحليل والبرمجة والكتابة طويلة السياق.', 999, null, 30, 'شهر', '20 يوم', 'خاص', 'AI', false),
  ('expressvpn', 'ExpressVPN', 'اتصال خاص وسريع لحماية تصفحك والوصول الآمن من أجهزة متعددة.', 199, null, 365, 'سنة', '90 يوم', 'مشترك', 'Security', false),
  ('hma-vpn', 'HMA VPN', 'خدمة VPN سهلة الاستخدام للتصفح الآمن وتغيير الموقع الافتراضي.', 99, null, 30, 'فترة تفعيل', '20 يوم', 'مشترك', 'Security', false),
  ('notion-education', 'Notion Education', 'مساحة منظمة للملاحظات والمشروعات والدراسة والعمل الجماعي.', 99, null, 365, '12 شهر', 'شهر', 'حساب', 'Productivity', false),
  ('grammarly-pro', 'Grammarly Pro', 'تحسين الكتابة الإنجليزية والتدقيق والأسلوب أثناء العمل والدراسة.', 199, null, 30, 'شهر', 'شهر', 'مشترك', 'Productivity', false),
  ('linkedin-premium', 'LinkedIn Business / Career', 'مزايا احترافية للبحث عن الوظائف وبناء العلاقات وتطوير المسار المهني.', 250, null, 60, 'شهرين', 'شهرين', 'تفعيل', 'Career', false),
  ('autodesk-all-apps', 'Autodesk All Apps', 'حزمة Autodesk التعليمية للتصميم الهندسي والعمارة والنمذجة ثلاثية الأبعاد.', 299, null, 1095, '3 سنوات', '3 سنوات', 'تعليمي', 'Engineering', false),
  ('midjourney', 'Midjourney', 'الخطة القياسية لتوليد صور إبداعية عالية الجودة بالذكاء الاصطناعي.', 350, 400, 30, 'شهر', 'شهر', 'Standard', 'AI', false),
  ('invato', 'Invato', 'اشتراك شهري للوصول إلى أصول وقوالب رقمية لمشروعاتك الإبداعية.', 350, 400, 30, 'شهر', 'شهر', 'اشتراك', 'Assets', false),
  ('al-mohandes-vip', 'عضوية المهندس VIP', 'خصم دائم 10٪ على الاشتراكات، أولوية في الدعم، وعروض خاصة للأعضاء.', 299, null, 365, 'سنة', 'طوال مدة العضوية', 'VIP', 'Membership', true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  old_price = excluded.old_price,
  duration_days = excluded.duration_days,
  duration_label = excluded.duration_label,
  warranty = excluded.warranty,
  type = excluded.type,
  category = excluded.category,
  is_vip_membership = excluded.is_vip_membership;

-- ربط المنتجات بتصنيفاتها (من 0006، بعد إدخال المنتجات)
update public.products as product
set category_id = category.id
from public.categories as category
where product.category = category.slug
  and product.category_id is null;

-- إعدادات الموقع والمزايا (0007/0012)
insert into public.site_settings (id) values ('main') on conflict (id) do nothing;

INSERT INTO public.site_benefits (title, description, icon_key, sort_order) VALUES
  ('تفعيل سريع', 'متابعة شخصية حتى استلام وتفعيل اشتراكك.', 'zap', 1),
  ('دعم فني متواصل', 'نحن معك قبل الشراء وبعده لحل أي مشكلة.', 'headphones', 2),
  ('ضمان واضح', 'مدة الضمان مكتوبة قبل الشراء بدون أي مفاجآت.', 'shield', 3),
  ('باقات موفرة', 'اجمع خدماتك المفضلة ووفر حتى 15٪ فورًا.', 'boxes', 4)
ON CONFLICT DO NOTHING;

-- إعدادات المتجر (0017)
insert into public.store_settings (id) values ('main') on conflict (id) do nothing;
