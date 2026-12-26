# YUKINEI · 寒酥

[yukinei.com](https://yukinei.com) 的个人主页、笔记和工具。站点保留纯白底色，用桃粉色印章与划线作点缀。配色、布局和交互约定见 [DESIGN.md](DESIGN.md)。

## 预览

前端无需安装依赖或构建。直接打开 [src/index.html](src/index.html)，或在项目根目录运行以下命令，然后访问 [本地首页](http://127.0.0.1:8080/)。

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory src
```

## 页面

| 文件 | 内容 |
| --- | --- |
| [index.html](src/index.html) | 个人介绍和「翻开笔记」入口 |
| [notes.html](src/notes.html) | 按经济学、生活常识、考试资料分组的笔记目录 |
| [notes/](src/notes/) | HTML 阅读页、Markdown 原稿与内部写作模板 |
| [tools.html](src/tools.html) | 视频与直播、文本统计、服务端注册的其他工具 |
| [video.html](src/video.html) | 在线播放与生成分享链接 |
| [text-stats.html](src/text-stats.html) | 字符、词组、行数和 UTF-8 字节统计 |
| [about.html](src/about.html) | 关于寒酥和联系邮箱 |

全站保留右下角快捷操作组。页眉的月亮和太阳用于切换深浅主题，浏览器允许时会通过 `yukinei-theme` 记住选择。

## 样式与脚本

- [tokens.css](src/css/tokens.css) 定义间距、尺寸和字体。[themes.css](src/css/themes.css) 定义主题色、浅粉浓度与冷色阴影。
- [base.css](src/css/base.css) 管理全站排版和静态渐变。[components.css](src/css/components.css) 管理导航、印章、划线、目录条目和快捷操作。
- [css/pages/](src/css/pages/) 分别存放首页与关于、笔记与阅读、工具页面的样式。[notes.css](src/css/pages/notes.css) 只给笔记正文 `.article-body` 添加毛玻璃。新建笔记时将篇名、目录和返回链接放在正文容器外。
- [theme.js](src/js/theme.js) 在页面渲染前应用主题。工具脚本只在相应页面加载。

## 添加笔记

1. 复制 [内部写作模板](src/notes/_note-template.md) 为 `src/notes/标题.md`，填写内容。
2. 在同一目录创建同名 HTML 阅读页。可复制 [考公](src/notes/考公.html) 的页面结构，更新标题、描述和正文。保留一个一级标题和指向上级目录的相对链接。
3. 将阅读页链接加到 [notes.html](src/notes.html) 的对应科目中。长文可参照 [摘录](src/notes/摘录.html) 增加带锚点的折叠目录。
4. 分别在手机和桌面宽度下查看正文、公式和返回链接。

站点没有自动转换 Markdown 的步骤，修改笔记后需同步更新阅读页。[价格计算](src/notes/价格计算.html) 的公式由 KaTeX 预先输出为 MathML，浏览器直接排版，无需加载远程脚本。

## 使用和扩展工具

- **在线播放**由 [video-parser.js](src/js/video-parser.js) 识别哔哩哔哩和 YouTube 播放页，或直接播放 MP4、WebM、OGG 文件。原有 `video.html?url=…` 入口仍可用。平台是否允许嵌入会影响播放效果。
- **生成分享链接**由 [backend-video.js](src/js/backend-video.js) 调用 `POST /api/v1/videos/play`，再通过 `GET /api/v1/videos/play/{session_id}/info` 读取结果。普通视频提供可全选复制的播放直链，直播使用 HLS。存储和有效期由相应后端管理。
- **工具目录**由 [tool-catalog.js](src/js/tool-catalog.js) 读取 `GET /api/v1/tools`，按工具 ID 和页面路径去重。新增工具时在 Go 服务中实现并注册 `toolkit.Tool`，在 `src/` 下添加相应页面。
- **文本统计**由 [text-stats.js](src/js/text-stats.js) 调用 `POST /api/v1/tools/text-stats/`。服务不可用时由浏览器计算。字符数不含空白，词组按空白分隔，字节数按 UTF-8 计算。

本地开发时，可在 Go 服务的项目目录运行 `go run ./cmd/blog-back`。原 Python 视频服务的启动方式见其 README。两者默认使用 `http://127.0.0.1:8000`，同时运行时需分配不同端口。

在 [tool-config.js](src/js/tool-config.js) 加载前设置 `window.YUKINEI_VIDEO_API` 和 `window.YUKINEI_TOOLS_API` 可分别指定视频和工具服务的 HTTPS 地址。工具服务未单独配置时沿用视频服务地址。只有直接打开文件或在本机回环地址预览时默认连接本机服务。公开站点未配置服务时使用静态目录、浏览器文本统计和在线播放，分享面板会提示解析服务尚未接入。

## 部署

网站静态资源目录为 `src/`。使用 Cloudflare Workers 静态资源时，将 `assets.directory` 指向该目录。Wrangler 读取 [src/.assetsignore](src/.assetsignore) 排除笔记原稿和写作模板，参见 [Cloudflare 静态资源过滤说明](https://developers.cloudflare.com/workers/static-assets/binding/#ignoring-assets)。通过其他方式上传时单独排除 `notes/*.md`，以免有人直接访问原稿和模板。

视频网关单独部署，负责提供 R2 缓存的视频文件。静态页面不包含视频解析服务。

## 许可

本项目按 [MIT License](LICENSE) 授权。
