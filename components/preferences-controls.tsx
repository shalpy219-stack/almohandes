"use client";

import { useEffect, useState } from "react";
import { Globe2, Moon, Sun } from "lucide-react";

type Language = "ar" | "en";
type Theme = "dark" | "light";

const translations: Record<string, string> = {
  "المهندس": "Al-Mohandes",
  "للاشتراكات": "Subscriptions",
  "الاشتراكات": "Subscriptions",
  "الفئات": "Categories",
  "الباقات": "Bundles",
  "الباقات الجاهزة": "Ready bundles",
  "صمم باقتك": "Build your bundle",
  "لماذا المهندس؟": "Why Al-Mohandes?",
  "الإدارة": "Admin",
  "القائمة الرئيسية": "Main menu",
  "فتح قائمة التنقل": "Open navigation menu",
  "دخول": "Sign in",
  "حساب جديد": "Create account",
  "رصيد المحفظة": "Wallet balance",
  "لوحة حسابي": "My dashboard",
  "لوحة الإدارة": "Admin dashboard",
  "حسابي": "My account",
  "ابدأ الآن": "Get started",
  "حساب": "Account",
  "استعراض كل الاشتراكات": "Browse all subscriptions",
  "يثق بنا عملاؤنا": "Trusted by our customers",
  "الاختيارات الأكثر طلبًا": "Most popular choices",
  "عرض جميع الاشتراكات": "View all subscriptions",
  "الأكثر مبيعًا": "Best sellers",
  "عرض التفاصيل": "View details",
  "اشترك الآن": "Subscribe now",
  "اختر اشتراكك": "Choose your subscription",
  "كل الاشتراكات": "All subscriptions",
  "ابحث عن اشتراك": "Search subscriptions",
  "بحث": "Search",
  "جميع الفئات": "All categories",
  "الأحدث": "Newest",
  "السعر: من الأقل للأعلى": "Price: low to high",
  "السعر: من الأعلى للأقل": "Price: high to low",
  "أضف للسلة": "Add to cart",
  "لا توجد نتائج": "No results found",
  "تسجيل الدخول": "Sign in",
  "إنشاء حساب": "Create account",
  "البريد الإلكتروني": "Email address",
  "كلمة المرور": "Password",
  "رقم الهاتف": "Phone number",
  "الاسم الكامل": "Full name",
  "متابعة": "Continue",
  "تسجيل الدخول بواسطة Google": "Continue with Google",
  "أو": "or",
  "تسجيل الخروج": "Sign out",
  "لوحة التحكم": "Dashboard",
  "اشتراكاتك": "Your subscriptions",
  "محفظتي": "My wallet",
  "إيداع رصيد": "Add balance",
  "الدعم الفني": "Support",
  "الرئيسية": "Home",
  "رجوع": "Back",
  "تأكيد": "Confirm",
  "إلغاء": "Cancel",
  "حفظ": "Save",
  "حذف": "Delete",
  "تعديل": "Edit",
  "إضافة": "Add",
  "نشط": "Active",
  "منتهي": "Expired",
  "ملغي": "Cancelled",
  "السعر": "Price",
  "المدة": "Duration",
  "الخدمة": "Service",
  "جنيه": "EGP",
  "الدفع بالمحفظة": "Pay with wallet",
  "الدفع عبر فودافون كاش": "Pay with Vodafone Cash",
  "تم استلام طلبك بنجاح!": "Your order was received successfully!",
  "العودة إلى لوحة التحكم": "Back to dashboard",
  "لماذا تختار المهندس؟": "Why choose Al-Mohandes?",
  "تفعيل سريع": "Fast activation",
  "دعم فني متواصل": "Continuous support",
  "ضمان على كل الاشتراكات": "Warranty on every subscription",
};

const reverseTranslations = Object.fromEntries(
  Object.entries(translations).map(([ar, en]) => [en, ar]),
);

function translateTextNodes(language: Language, root: ParentNode = document.body) {
  const map = language === "en" ? translations : reverseTranslations;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      return node.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    const value = node.nodeValue ?? "";
    const trimmed = value.trim();
    const translated = map[trimmed];
    if (translated) node.nodeValue = value.replace(trimmed, translated);
  }
}

function applyLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  document.documentElement.dataset.language = language;
  translateTextNodes(language);
  localStorage.setItem("al-mohandes-language", language);
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.classList.toggle("light", theme === "light");
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem("al-mohandes-theme", theme);
}

export function PreferencesControls() {
  const [language, setLanguage] = useState<Language>("ar");
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedLanguage = document.documentElement.dataset.language === "en" ? "en" : "ar";
    const savedTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setLanguage(savedLanguage);
    setTheme(savedTheme);
    applyLanguage(savedLanguage);
    applyTheme(savedTheme);

  }, []);

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      if (language !== "en") return;
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) translateTextNodes("en", node as ParentNode);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [language]);

  function toggleLanguage() {
    const next = language === "ar" ? "en" : "ar";
    setLanguage(next);
    applyLanguage(next);
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  }

  return (
    <div className="preferences-controls flex items-center gap-1" aria-label={language === "ar" ? "إعدادات العرض" : "Display preferences"}>
      <button
        type="button"
        onClick={toggleLanguage}
        className="preference-button"
        aria-label={language === "ar" ? "Switch to English" : "التبديل إلى العربية"}
        title={language === "ar" ? "English" : "العربية"}
      >
        <Globe2 className="size-4" aria-hidden="true" />
        <span>{language === "ar" ? "EN" : "ع"}</span>
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        className="preference-button icon-only"
        aria-label={theme === "dark" ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الداكن"}
        title={theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}
      >
        {theme === "dark" ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
