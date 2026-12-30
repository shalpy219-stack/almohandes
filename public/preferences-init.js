(function () {
  try {
    var theme = localStorage.getItem("al-mohandes-theme");
    if (theme !== "light" && theme !== "dark") theme = window.__AL_MOHANDES_DEFAULT_THEME__ === "dark" ? "dark" : "light";
    var language = localStorage.getItem("al-mohandes-language") === "en" ? "en" : "ar";
    var root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(theme);
    root.dataset.theme = theme;
    root.dataset.language = language;
    root.lang = language;
    root.dir = language === "ar" ? "rtl" : "ltr";
    root.style.colorScheme = theme;
  } catch (_) {}
})();
