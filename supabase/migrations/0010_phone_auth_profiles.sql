-- Phone-first authentication profile fields.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_phone_unique ON public.profiles(phone) WHERE phone IS NOT NULL;

GRANT UPDATE (full_name, phone, contact_email) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, contact_email, phone, full_name)
  VALUES (new.id, new.email, COALESCE(new.raw_user_meta_data ->> 'contact_email', new.email), COALESCE(new.phone, new.raw_user_meta_data ->> 'phone'), new.raw_user_meta_data ->> 'full_name')
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(excluded.email, public.profiles.email),
    contact_email = COALESCE(excluded.contact_email, public.profiles.contact_email),
    phone = COALESCE(excluded.phone, public.profiles.phone),
    full_name = COALESCE(public.profiles.full_name, excluded.full_name);
  RETURN new;
END;
$$;

DROP POLICY IF EXISTS "Allow individual update access to own profile" ON public.profiles;
CREATE POLICY "Allow individual update access to own profile" ON public.profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Ensure every storefront service has a real UUID row so wallet RPC calls never
-- receive the fallback string identifiers used by the public catalogue.
INSERT INTO public.products (slug, name, description, price, duration_days, duration_label, warranty, type, category, is_vip_membership)
VALUES
('chatgpt-plus','ChatGPT Plus','اشتراك ChatGPT Plus للتفعيل السريع.',349,30,'شهر','شهر','مشترك','AI',false),
('gemini-pro-private','Gemini Pro','حساب Gemini Pro خاص.',499,548,'سنة ونصف','سنة ونصف','خاص','AI',false),
('gemini-pro-shared','Gemini Pro','اشتراك Gemini Pro مشترك.',199,548,'سنة ونصف','سنة ونصف','مشترك','AI',false),
('canva-pro','Canva Pro','اشتراك Canva Pro رسمي.',99,1095,'3 سنوات','3 سنوات','رسمي','Design',false),
('adobe-creative-cloud-month','Adobe Creative Cloud','اشتراك Adobe Creative Cloud لجهاز واحد.',399,30,'شهر','شهر','جهاز واحد','Design',false),
('adobe-creative-cloud-quarter','Adobe Creative Cloud','اشتراك Adobe Creative Cloud لمدة ثلاثة أشهر.',999,90,'3 شهور','3 شهور','3 شهور','Design',false),
('elevenlabs','ElevenLabs','اشتراك ElevenLabs للصوت بالذكاء الاصطناعي.',2800,365,'سنة','سنة','خاص / مشترك','AI',false),
('envato-elements','Envato Elements','اشتراك Envato Elements للأصول الرقمية.',399,30,'شهر','شهر','مشترك','Assets',false),
('microsoft-365','Microsoft Office 365','اشتراك Microsoft Office 365.',99,365,'سنة','شهر','حساب','Productivity',false),
('windows-11-pro','Windows 11 Pro','مفتاح أصلي لنظام Windows 11 Pro.',199,36500,'مدى الحياة','تفعيل دائم','مفتاح أصلي','Software',false),
('windows-10-pro','Windows 10 Pro','مفتاح أصلي لنظام Windows 10 Pro.',130,36500,'مدى الحياة','تفعيل دائم','مفتاح أصلي','Software',false),
('ilovepdf','iLovePDF Premium','اشتراك iLovePDF Premium.',99,365,'سنة','شهر','حساب','Productivity',false),
('claude-pro','Claude AI Pro','حساب Claude AI Pro خاص.',999,30,'شهر','20 يوم','خاص','AI',false),
('expressvpn','ExpressVPN','اشتراك ExpressVPN.',199,365,'سنة','90 يوم','مشترك','Security',false),
('hma-vpn','HMA VPN','اشتراك HMA VPN.',99,30,'فترة تفعيل','20 يوم','مشترك','Security',false),
('notion-education','Notion Education','اشتراك Notion Education.',99,365,'12 شهر','شهر','حساب','Productivity',false),
('grammarly-pro','Grammarly Pro','اشتراك Grammarly Pro.',199,30,'شهر','شهر','مشترك','Productivity',false),
('linkedin-premium','LinkedIn Business / Career','تفعيل LinkedIn Business أو Career.',250,60,'شهرين','شهرين','تفعيل','Career',false),
('autodesk-all-apps','Autodesk All Apps','حزمة Autodesk التعليمية.',299,1095,'3 سنوات','3 سنوات','تعليمي','Engineering',false),
('midjourney','Midjourney','اشتراك Midjourney Standard.',350,30,'شهر','شهر','Standard','AI',false),
('invato','Invato','اشتراك Invato للأصول الرقمية.',350,30,'شهر','شهر','اشتراك','Assets',false),
('al-mohandes-vip','عضوية المهندس VIP','خصم ودعم وأولوية لأعضاء VIP.',299,365,'سنة','طوال مدة العضوية','VIP','Membership',true)
ON CONFLICT (slug) DO NOTHING;
