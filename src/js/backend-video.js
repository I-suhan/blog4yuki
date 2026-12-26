(() => {
  "use strict";

  const form = document.querySelector("#backend-video-form");
  if (!form) return;

  const input = document.querySelector("#backend-video-url");
  const status = document.querySelector("#backend-video-status");
  const results = document.querySelector("#backend-video-results");
  const submit = form.querySelector("button[type=submit]");
  const apiBase = window.YUKINEI_API?.video;
  if (!apiBase) {
    form.hidden = true;
    status.textContent = "本站暂未接入视频解析服务，暂时无法生成分享链接。你可以切换到「在线播放」。";
    return;
  }
  let hlsLibraryPromise;
  let stream;

  const sleep = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  const loadHlsLibrary = () => {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (!hlsLibraryPromise) {
      hlsLibraryPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.7.0/dist/hls.min.js";
        script.async = true;
        script.onload = () => resolve(window.Hls);
        script.onerror = () => reject(new Error("HLS 播放组件加载失败。"));
        document.head.append(script);
      });
    }
    return hlsLibraryPromise;
  };

  const safeLink = (href, label) => {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  };

  const directLinkInput = (href) => {
    const wrapper = document.createElement("div");
    wrapper.className = "backend-video-direct-link";
    const fieldId = "backend-video-direct-url";
    const label = document.createElement("label");
    label.htmlFor = fieldId;
    label.textContent = "播放视频直链";
    const row = document.createElement("div");
    row.className = "backend-video-direct-link-row";
    const field = document.createElement("input");
    field.id = fieldId;
    field.type = "text";
    field.readOnly = true;
    field.value = href;
    field.setAttribute("aria-label", "可全选复制的播放视频直链");
    field.addEventListener("focus", () => field.select());
    field.addEventListener("click", () => field.select());
    const select = document.createElement("button");
    select.type = "button";
    select.className = "primary-button";
    select.textContent = "全选";
    select.addEventListener("click", () => {
      field.focus();
      field.select();
    });
    row.append(field, select);
    wrapper.append(label, row);
    return wrapper;
  };

  const waitUntilPlayable = async (sessionId) => {
    while (true) {
      const response = await fetch(`${apiBase}/api/v1/videos/play/${encodeURIComponent(sessionId)}/info`);
      const info = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(info.detail || "读取播放信息失败。");
      if (["failed", "stopped"].includes(info.status)) {
        throw new Error(info.error || "媒体处理失败。");
      }
      if (info.is_live === true && ["streaming", "completed"].includes(info.status) && info.playback_url) {
        return info;
      }
      if (info.is_live === false && info.status === "completed" && info.playback_url) {
        return info;
      }
      status.textContent = info.is_live === false
        ? "正在缓存完整视频并上传存储，完成后提供播放直链…"
        : "正在识别视频或直播地址…";
      await sleep(1200);
    }
  };

  const addPlayer = async (info) => {
    const playbackUrl = new URL(info.playback_url, `${apiBase.replace(/\/+$/, "")}/`).href;
    const player = document.createElement("video");
    player.className = "backend-video-player";
    player.controls = true;
    player.playsInline = true;
    player.preload = "metadata";
    if (info.is_live) {
      if (player.canPlayType("application/vnd.apple.mpegurl")) {
        player.src = playbackUrl;
      } else {
        const Hls = await loadHlsLibrary();
        if (!Hls || !Hls.isSupported()) throw new Error("当前浏览器不支持 HLS 播放。");
        stream = new Hls();
        stream.loadSource(playbackUrl);
        stream.attachMedia(player);
        stream.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) status.textContent = "无法播放直播，请检查直播是否仍在进行。";
        });
      }
    } else {
      player.src = playbackUrl;
    }
    player.addEventListener("playing", () => {
      status.textContent = info.is_live ? "直播播放中。" : "缓存视频播放中。";
    });
    player.addEventListener("waiting", () => { status.textContent = "正在缓冲媒体…"; });
    player.addEventListener("error", () => { status.textContent = "无法播放，请检查直链是否仍然有效。"; });

    const title = document.createElement("p");
    title.className = "backend-video-result-title";
    title.textContent = `${info.is_live ? "直播" : "视频"}：${info.title || "已识别媒体"}`;
    results.append(player, title);
    if (info.duration) {
      const meta = document.createElement("p");
      meta.className = "backend-video-result-meta";
      meta.textContent = `时长：${info.duration}`;
      results.append(meta);
    }
    if (info.is_live) {
      const note = document.createElement("p");
      note.className = "backend-video-result-meta";
      note.textContent = "直播采用实时流播放，不提供历史拖动定位。";
      results.append(note, directLinkInput(playbackUrl), safeLink(playbackUrl, "打开直播流直链 ↗"));
    } else {
      const note = document.createElement("p");
      note.className = "backend-video-result-meta";
      note.textContent = "视频已缓存。点选下方链接即可全选复制。";
      results.append(note, directLinkInput(playbackUrl), safeLink(playbackUrl, "打开视频播放直链 ↗"));
    }
    results.hidden = false;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const sourceUrl = input.value.trim();
    stream?.destroy();
    stream = null;
    results.querySelector("video")?.pause();
    results.replaceChildren();
    results.hidden = true;
    status.classList.remove("is-error");
    if (!/^https?:\/\//i.test(sourceUrl)) {
      status.classList.add("is-error");
      status.textContent = "请使用 HTTP 或 HTTPS 链接。";
      return;
    }
    status.textContent = "正在创建媒体任务…";
    submit.disabled = true;

    try {
      const response = await fetch(`${apiBase}/api/v1/videos/play`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: sourceUrl }),
      });
      const session = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(session.detail || `无法创建媒体任务（HTTP ${response.status}）。`);
      const info = await waitUntilPlayable(session.session_id);
      await addPlayer(info);
      status.textContent = info.is_live ? "直播流已连接。" : "视频缓存已就绪，分享链接已生成。";
    } catch (error) {
      status.classList.add("is-error");
      status.textContent = error instanceof TypeError
        ? "暂时无法连接解析服务，请稍后重试，或切换到在线播放。"
        : error.message;
    } finally {
      submit.disabled = false;
    }
  });
})();
