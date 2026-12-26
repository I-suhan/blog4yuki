(() => {
  "use strict";

  const form = document.querySelector("#text-stats-form");
  if (!form) return;
  const input = document.querySelector("#text-stats-input");
  const status = document.querySelector("#text-stats-status");
  const results = document.querySelector("#text-stats-results");
  const submit = form.querySelector("button");
  const apiBase = window.YUKINEI_API?.tools;
  const fields = ["characters", "words", "lines", "bytes"];

  // 与 Go 工具的 unicode.IsSpace、strings.Fields 和 UTF-8 字节数保持一致。
  function localStats(text) {
    return {
      characters: Array.from(text.replace(/\p{White_Space}/gu, "")).length,
      words: (text.match(/\P{White_Space}+/gu) || []).length,
      lines: text ? text.split("\n").length : 0,
      bytes: new TextEncoder().encode(text).length,
    };
  }

  input.addEventListener("input", () => {
    results.hidden = true;
    if (!submit.disabled) status.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = input.value;
    status.textContent = "统计中…";
    submit.disabled = true;
    results.hidden = true;
    let data;
    if (apiBase) {
      try {
        const response = await fetch(`${apiBase}/api/v1/tools/text-stats/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: AbortSignal.timeout(4000),
        });
        if (response.ok) {
          const result = await response.json();
          if (fields.every((key) => Number.isInteger(result?.[key]))) data = result;
        }
      } catch {
        // 服务不可用时沿用浏览器统计。
      }
    }
    if (data) {
      status.textContent = "统计完成。";
    } else {
      data = localStats(text);
      status.textContent = "已在浏览器中完成统计。";
    }
    submit.disabled = false;

    if (input.value !== text) {
      status.textContent = "文本已修改，请重新统计。";
      return;
    }
    for (const key of fields) {
      document.querySelector(`#text-stats-${key}`).textContent = data[key].toLocaleString("zh-CN");
    }
    results.hidden = false;
  });
})();
