(() => {
  "use strict";

  // 在样式表加载前读取选择，跨页时直接显示选中的配色。
  const root = document.documentElement;
  const key = "yukinei-theme";
  const night = "theme-night";
  const day = "theme-peach";

  function apply(theme) {
    const dark = theme === night;
    root.classList.toggle(night, dark);
    root.classList.toggle(day, !dark);
    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-label", dark ? "切换到浅色" : "切换到深色");
      toggle.hidden = false;
    }
  }

  function restore() {
    try {
      apply(localStorage.getItem(key));
    } catch {
      apply(day);
    }
  }

  restore();
  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;
    apply(root.classList.contains(night) ? night : day);
    toggle.addEventListener("click", () => {
      const theme = root.classList.contains(night) ? day : night;
      apply(theme);
      try {
        localStorage.setItem(key, theme);
      } catch {
        // 禁用存储时仍可在当前页切换。
      }
    });
  });

  window.addEventListener("storage", (event) => {
    if (event.key === key) apply(event.newValue);
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restore();
  });
})();
