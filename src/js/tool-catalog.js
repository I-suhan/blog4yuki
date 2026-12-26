(() => {
  "use strict";

  const grid = document.querySelector("#tools-grid");
  const apiBase = window.YUKINEI_API?.tools;
  if (!grid || !apiBase) return;

  fetch(`${apiBase}/api/v1/tools`)
    .then((response) => {
      if (!response.ok) throw new Error("工具目录不可用");
      return response.json();
    })
    .then((tools) => {
      if (!Array.isArray(tools)) return;
      for (const tool of tools) {
        if (typeof tool?.id !== "string" || typeof tool.page !== "string") continue;
        if (!/^[a-z][a-z0-9-]*$/.test(tool.id) || !/^\.\/[a-z0-9-]+\.html$/.test(tool.page)) continue;
        if (grid.querySelector(`[data-tool-id="${tool.id}"], [href="${tool.page}"]`)) continue;

        const link = document.createElement("a");
        link.className = "list-link tool-link";
        link.dataset.toolId = tool.id;
        link.href = tool.page;

        const copy = document.createElement("span");
        copy.textContent = tool.title || tool.id;
        const description = document.createElement("small");
        description.textContent = tool.description || "";
        copy.append(description);
        link.append(copy);
        grid.append(link);
      }
    })
    .catch(() => {}); // 服务离线时保留静态工具。
})();
