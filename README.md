# tampermonkey-scripts

油猴（Tampermonkey / Violentmonkey）用户脚本合集，每个脚本独立一个文件，按需安装。

## 插件列表

| 脚本 | 说明 | 安装 |
| --- | --- | --- |
| `trendshift-zh.user.js` | [Trendshift](https://trendshift.io/) 常用功能界面中文翻译。覆盖导航、日/周/月/年榜单、基础与 AI 搜索、日期与语言筛选、提交仓库弹窗与校验提示、登录提示、话题、仓库详情图表与成就、Insights、Stats、Signal、MCP 等；保留仓库名、项目简介和用户内容原文。支持油猴菜单无刷新切换中英文。 | [点击安装](https://raw.githubusercontent.com/Ikki6666/tampermonkey-scripts/main/scripts/trendshift-zh.user.js) |

## 安装方法

1. 浏览器先安装 [Tampermonkey](https://www.tampermonkey.net/)（或兼容的 Violentmonkey）。
2. 点击上表中的「点击安装」，在弹出的用户脚本安装页点击「安装」。
3. 通过本仓库 raw 链接安装的脚本已配置 `@updateURL` 与 `@downloadURL`，Tampermonkey 会按版本号自动检查更新。

### 已安装但没效果？按顺序检查

1. **「允许运行用户脚本」权限（Manifest V3 常见原因）**：Chrome / Edge / ego 等 Chromium 内核即使已开启右上角「开发者模式」，还可能在篡改猴单独的「详情」页要求开启**「允许运行用户脚本」**（`userScriptsAccess`）。打开 `chrome://extensions` → 找到篡改猴 →「详情」→ 开启该开关。
2. **刷新已打开的旧网页**：脚本不会自动补注入到开启权限之前就已加载完的页面。权限或脚本修改后，手动刷新一下 `https://trendshift.io/`。
3. **扩展与脚本均为启用状态**：确认篡改猴详情页的启用开关开启，且篡改猴弹窗中的总开关与对应脚本开关均开启。
4. **网站访问权限**：篡改猴详情页「网站访问权限」设为「在所有网站上」（或至少包含 `https://trendshift.io/*`）。
5. **立即拉取新版脚本**：若刚推送了新版本，可在篡改猴弹窗点击「检查更新」（或在扩展管理页重载脚本缓存）后刷新页面。

### 安装文件访问权限（仅 Chrome/Edge 手动导入时需要）

直接点击上面的 raw 安装链接无需开启文件访问权限；只有在本机双击 `.user.js` 文件安装时才需要在扩展管理中开启「允许访问文件网址」。

## 目录约定

```text
scripts/
  trendshift-zh.user.js
README.md
```

- 所有用户脚本直接放在 `scripts/` 下，命名统一为小写短横线格式：`<插件名>.user.js`。
- 新增或修改脚本后，同步更新本 README 的插件列表与安装链接。
- 每次修改已发布脚本时递增文件头的 `@version`（遵循语义化版本，如 `1.0.0` → `1.0.1`），否则已安装用户不会收到自动更新。
- 每个脚本只声明必要的 `@match` 域名与 `@grant` 权限，默认不依赖外部库、不额外发起网络请求。
