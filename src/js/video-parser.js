(() => {
  "use strict";

  const form = document.querySelector("#video-form");
  const input = document.querySelector("#video-url");
  const status = document.querySelector("#video-status");
  const result = document.querySelector("#video-result");
  const frame = document.querySelector("#video-frame");
  const source = document.querySelector("#video-source");
  const parsedLink = document.querySelector("#video-parsed-link");
  const modes = document.querySelectorAll(".video-modes button");

  // 切换时保留输入，暂停本地播放，移除无法直接暂停的跨域播放器。
  for (const button of modes) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      const next = document.getElementById(button.getAttribute("aria-controls"));
      const previous = document.querySelector(".video-modes [aria-pressed=true]");
      const current = document.getElementById(previous.getAttribute("aria-controls"));
      const nextUrl = next.querySelector("input[type=url]");
      if (!nextUrl.value) nextUrl.value = current.querySelector("input[type=url]").value;

      current.querySelector("video")?.pause();
      if (current.querySelector("iframe")) {
        frame.replaceChildren();
        result.hidden = true;
        status.textContent = "";
      }
      current.hidden = true;
      previous.setAttribute("aria-pressed", "false");
      next.hidden = false;
      button.setAttribute("aria-pressed", "true");
    });
  }

  const hostIs = (host, domain) => host === domain || host.endsWith(`.${domain}`);

  function parseVideoUrl(raw) {
    let url;
    try {
      url = new URL(raw.trim());
    } catch {
      throw new Error("请输入有效的视频网址。");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("只支持 HTTP 或 HTTPS 视频链接。");
    }
    const host = url.hostname.toLowerCase();

    if (hostIs(host, "bilibili.com")) {
      const videoMatch = url.pathname.match(/\/(BV[\w]+|av\d+)/i);
      if (!videoMatch) throw new Error("没有识别到 Bilibili 视频编号，请使用视频播放页链接。");
      const id = videoMatch[1];
      const page = Math.max(1, Number.parseInt(url.searchParams.get("p") || "1", 10) || 1);
      const params = new URLSearchParams({ [id.toLowerCase().startsWith("bv") ? "bvid" : "aid"]: id.replace(/^av/i, ""), p: String(page) });
      return { embed: `https://player.bilibili.com/player.html?${params}`, canonical: url.href, title: "Bilibili 视频", kind: "iframe" };
    }

    if (hostIs(host, "youtube.com") || hostIs(host, "youtube-nocookie.com") || host === "youtu.be") {
      let id = "";
      if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
      else if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else id = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] || "";
      if (!/^[\w-]{11}$/.test(id)) throw new Error("没有识别到 YouTube 视频编号，请检查分享链接。");
      return { embed: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`, canonical: url.href, title: "YouTube 视频", kind: "iframe" };
    }

    if (/\.(mp4|webm|ogv|ogg)(?:$)/i.test(url.pathname)) {
      return { embed: url.href, canonical: url.href, title: "在线视频", kind: "video" };
    }
    throw new Error("暂不支持该平台。当前支持 Bilibili、YouTube，以及 MP4、WebM、OGG 直链。");
  }

  function showVideo(video) {
    frame.replaceChildren();
    if (video.kind === "video") {
      const player = document.createElement("video");
      player.controls = true;
      player.playsInline = true;
      player.preload = "metadata";
      player.src = video.embed;
      player.setAttribute("aria-label", video.title);
      frame.append(player);
    } else {
      const player = document.createElement("iframe");
      player.src = video.embed;
      player.title = video.title;
      player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      player.allowFullscreen = true;
      player.referrerPolicy = "strict-origin-when-cross-origin";
      frame.append(player);
    }
    source.href = video.canonical;
    parsedLink.href = video.embed;
    parsedLink.textContent = video.kind === "video" ? "打开视频文件直链 ↗" : "打开解析后的播放器链接 ↗";
    result.hidden = false;
    status.classList.remove("is-error");
    status.textContent = "已识别视频链接。如果播放器不可用，请尝试打开原链接。";
  }

  function play() {
    try {
      showVideo(parseVideoUrl(input.value));
    } catch (error) {
      frame.replaceChildren();
      result.hidden = true;
      status.classList.add("is-error");
      status.textContent = error.message;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    play();
  });

  const initialUrl = new URLSearchParams(window.location.search).get("url");
  if (initialUrl) {
    input.value = initialUrl;
    play();
  }
})();
