(() => {
  "use strict";

  // 仅在本地预览时自动查找本机服务，公开站点需明确配置服务地址。
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const video = window.YUKINEI_VIDEO_API || (local ? "http://127.0.0.1:8000" : "");
  window.YUKINEI_API = { video, tools: window.YUKINEI_TOOLS_API || video };
})();
