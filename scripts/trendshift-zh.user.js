// ==UserScript==
// @name         Trendshift 中文翻译
// @namespace    https://trendshift.io/
// @version      1.1.4
// @description  将 Trendshift 常用功能界面翻译为中文，支持可选的项目简介双语翻译（保留仓库名、原文与用户内容）。
// @match        https://trendshift.io/*
// @homepageURL  https://github.com/Ikki6666/tampermonkey-scripts
// @updateURL    https://raw.githubusercontent.com/Ikki6666/tampermonkey-scripts/main/scripts/trendshift-zh.user.js
// @downloadURL  https://raw.githubusercontent.com/Ikki6666/tampermonkey-scripts/main/scripts/trendshift-zh.user.js
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_xmlhttpRequest
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  const STORE_KEY = 'trendshift-zh-enabled';
  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'CODE', 'PRE',
    'KBD', 'SAMP', 'TEXTAREA', 'TEMPLATE', 'IFRAME',
  ]);
  const TEXT_ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const ATTR_SELECTOR = '[placeholder],[aria-label],[title],[alt],input[type="button"],input[type="submit"],input[type="reset"]';
  const SKIP_SELECTOR = 'script,style,noscript,svg,code,pre,kbd,samp,textarea,template,iframe,[contenteditable="true"],[contenteditable=""],[data-tszh-desc],[data-tszh-notice]';

  function norm(value) {
    return String(value || '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  }

  const MONTH_NUM = {
    January: 1, Jan: 1,
    February: 2, Feb: 2,
    March: 3, Mar: 3,
    April: 4, Apr: 4,
    May: 5,
    June: 6, Jun: 6,
    July: 7, Jul: 7,
    August: 8, Aug: 8,
    September: 9, Sep: 9, Sept: 9,
    October: 10, Oct: 10,
    November: 11, Nov: 11,
    December: 12, Dec: 12,
  };
  const MONTH_ALT = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';
  const WEEKDAY_ALT = 'Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sun|Mon|Tue|Wed|Thu|Fri|Sat';

  const WEEKDAY_ZH = {
    Sunday: '周日', Sun: '周日',
    Monday: '周一', Mon: '周一',
    Tuesday: '周二', Tue: '周二',
    Wednesday: '周三', Wed: '周三',
    Thursday: '周四', Thu: '周四',
    Friday: '周五', Fri: '周五',
    Saturday: '周六', Sat: '周六',
  };
  const WEEKDAY_MINI = { Su: '日', Mo: '一', Tu: '二', We: '三', Th: '四', Fr: '五', Sa: '六' };

  const TOPICS = new Map([
    ['3D generation', '3D 生成'],
    ['Agent sandbox', 'Agent 沙箱'],
    ['AI agent', 'AI 智能体'],
    ['AI chat', 'AI 聊天'],
    ['AI coding assistant', 'AI 编程助手'],
    ['AI image generation', 'AI 图像生成'],
    ['AI infrastructure', 'AI 基础设施'],
    ['AI memory', 'AI 记忆'],
    ['AI skills', 'AI 技能'],
    ['AI translation', 'AI 翻译'],
    ['AI video generation', 'AI 视频生成'],
    ['Audio production', '音频制作'],
    ['Authentication', '身份认证'],
    ['Backup', '备份'],
    ['Browser automation', '浏览器自动化'],
    ['Bundler', '打包工具'],
    ['Curated list', '精选合集'],
    ['Data streaming', '数据流'],
    ['Data visualization', '数据可视化'],
    ['Digital human', '数字人'],
    ['Document parsing', '文档解析'],
    ['Document processing', '文档处理'],
    ['Embedded', '嵌入式'],
    ['Emulator', '模拟器'],
    ['File manager', '文件管理器'],
    ['File sharing', '文件分享'],
    ['Game', '游戏'],
    ['Game engine', '游戏引擎'],
    ['Home automation', '智能家居'],
    ['Image editing', '图像编辑'],
    ['Image recognition', '图像识别'],
    ['Job search', '求职招聘'],
    ['Language model', '语言模型'],
    ['Learning resources', '学习资源'],
    ['LLM evaluation', 'LLM 评测'],
    ['LLM gateway', 'LLM 网关'],
    ['LLM inference', 'LLM 推理'],
    ['LLM training', 'LLM 训练'],
    ['Media downloader', '媒体下载工具'],
    ['Messaging bot', '聊天机器人'],
    ['Monitoring', '监控'],
    ['Music player', '音乐播放器'],
    ['Online store', '在线商城'],
    ['Pentesting', '渗透测试'],
    ['Proxy', '代理'],
    ['Robotics', '机器人'],
    ['Search engine', '搜索引擎'],
    ['Speech to text', '语音转文字'],
    ['Static analysis', '静态分析'],
    ['Text to speech', '文字转语音'],
    ['Trading bot', '交易机器人'],
    ['UI components', 'UI 组件'],
    ['UI framework', 'UI 框架'],
    ['Vector database', '向量数据库'],
    ['Video editing', '视频剪辑'],
    ['Voice agent', '语音智能体'],
    ['Web scraping', '网页抓取'],
    ['Workflow automation', '工作流自动化'],
  ].map(([k, v]) => [norm(k), v]));

  const EXACT = new Map([
    // 导航与页脚
    ['Trending repositories', '趋势仓库'],
    ['Daily', '日榜'],
    ['Weekly', '周榜'],
    ['Monthly', '月榜'],
    ['Yearly', '年榜'],
    ['Signal posts', 'Signal 动态'],
    ['Signal post', 'Signal 动态'],
    ['Live mentions', '实时提及'],
    ['Topics', '话题'],
    ['GitHub trending', 'GitHub 趋势'],
    ['Repositories', '仓库'],
    ['Developers', '开发者'],
    ['Insights', '洞察'],
    ['Stats', '统计'],
    ['Advertise', '广告合作'],
    ['Advertise on Trendshift', '在 Trendshift 投放广告'],
    ['Sign in', '登录'],
    ['Log in', '登录'],
    ['Log out', '退出登录'],
    ['Sign up to upgrade', '注册并升级'],
    ['Footer', '页脚'],
    ['Legal', '法律信息'],
    ['More', '更多'],
    ['Social', '关注我们'],
    ['Contact us', '联系我们'],
    ['Pricing', '价格方案'],
    ['Terms and conditions', '服务条款'],
    ['Terms and Conditions', '服务条款'],
    ['Privacy policy', '隐私政策'],
    ['Privacy Policy', '隐私政策'],
    ['Your go-to destination for discovering trending open-source projects and uncovering the insights that matter', '发现热门开源项目、洞察关键趋势的首选之地'],
    ['What they build speaks louder than words', '作品胜于言语'],
    ['Trendshift, created by', 'Trendshift，由'],
    ['with ❤️', '用 ❤️ 打造'],
    ['Featured', '精选'],
    ['monthly visitors', '月访客量'],
    ['Want to advertise your product to high-intent tech audiences at a simple, flat rate?', '想以简单透明的固定价格，向高意向科技受众推广你的产品吗？'],
    ['Reach', '触达'],
    ['developers every month', '名开发者（每月）'],
    ['In front of', '触达'],
    ['Advertise to', '面向'],
    ['Your brand here', '你的品牌展示在这里'],

    // 通用按钮、表单与无障碍属性
    ['Close', '关闭'],
    ['Cancel', '取消'],
    ['Done', '完成'],
    ['Copy', '复制'],
    ['Copied', '已复制'],
    ['Retry', '重试'],
    ['Try again', '重试'],
    ['Loading', '加载中'],
    ['Loading...', '加载中...'],
    ['Loading…', '加载中…'],
    ['Load more', '加载更多'],
    ['Read more', '展开'],
    ['Read less', '收起'],
    ['Read full on', '前往阅读'],
    ['posted by', '发布者'],
    [', posted by', '，发布者'],
    ['View details', '查看详情'],
    ['View all', '查看全部'],
    ['View all →', '查看全部 →'],
    ['Get started', '立即开始'],
    ['Back to home', '返回首页'],
    ['Back', '返回'],
    ['Save', '保存'],
    ['Saving', '保存中'],
    ['Added', '已添加'],
    ['Removed', '已移除'],
    ['Menu', '菜单'],
    ['All', '全部'],
    ['Scroll to top', '回到顶部'],
    ['Notifications alt+T', '通知 Alt+T'],
    ['Site', '网站导航'],
    ['Products', '产品'],
    ['Open search', '打开搜索'],
    ['Close search', '关闭搜索'],
    ['Clear search', '清除搜索'],
    ['Toggle navigation menu', '展开或收起导航菜单'],
    ['Search mode', '搜索模式'],
    ['Step through the posts', '切换动态'],
    ['Previous post', '上一条动态'],
    ['Next post', '下一条动态'],
    ['Newest Signal posts', '最新 Signal 动态'],
    ['Newest Signal post', '最新 Signal 动态'],
    ['Every post is built on', '每条动态均基于'],
    ['New', '新'],
    ['Today', '今天'],
    ['Just now', '刚刚'],
    ['within the hour', '1 小时内'],
    ['(opens in new tab)', '（在新标签页打开）'],
    ['and', '和'],
    ['or', '或'],
    ['Or', '或'],
    ['404 · Page not found', '404 · 页面未找到'],
    ['This page flew the nest', '这个页面飞走了'],
    ["The page you're after moved or never existed", '你要找的页面已移动，或从未存在过'],

    // 首页、周期榜单与卡片
    ['Live trending repositories', '实时趋势仓库'],
    ['Live trending repositories caught as they rise, not after they peak. An alternative to GitHub Trending', '在开源项目刚起势时就能发现的实时趋势仓库，GitHub Trending 的替代选择'],
    ['Weekly trending repositories', '每周趋势仓库'],
    ["Weekly trending repositories with sustained momentum, not one-day spikes. An alternative to GitHub Trending's weekly view", '持续保持增长势头的每周趋势仓库，而非单日脉冲式上涨，是 GitHub Trending 周榜的替代视图'],
    ['Monthly trending repositories', '每月趋势仓库'],
    ['Monthly trending repositories with sustained momentum across the full month, not just one strong week', '整个月持续保持增长势头的仓库，而非只靠单周冲高'],
    ['Yearly trending repositories', '每年趋势仓库'],
    ['Yearly trending repositories with sustained momentum across the full year, not just one strong month', '全年持续保持增长势头的仓库，而非只靠单月冲高'],
    ['Trending timeframe', '趋势时间范围'],
    ['Submit repository', '提交仓库'],
    ['All languages', '全部语言'],
    ['All Languages', '全部语言'],
    ['Select a programming language', '选择编程语言'],
    ['Programming language', '编程语言'],
    ['Gained today', '今日新增'],
    ['Gained this week', '本周新增'],
    ['Gained this month', '本月新增'],
    ['Gained this year', '今年新增'],
    ['Mentioned on', '提及'],
    ['Featured on GitHub Trending', '曾登上 GitHub Trending'],
    ['over the past year', '过去一年'],
    ['All days', '全部时间'],
    ['Last 7 Days', '最近 7 天'],
    ['Last 30 Days', '最近 30 天'],
    ['Last one year', '最近一年'],
    ['Show 25', '显示 25'],
    ['Show 50', '显示 50'],
    ['Show 100', '显示 100'],
    ['Previous day', '前一天'],
    ['Next day', '下一天'],
    ['Previous week', '上一周'],
    ['Next week', '下一周'],
    ['Previous month', '上一个月'],
    ['Next month', '下一个月'],
    ['Previous year', '上一年'],
    ['Next year', '下一年'],
    ['Go to the Previous Month', '上一个月'],
    ['Go to the Next Month', '下一个月'],
    ['Choose the Month', '选择月份'],
    ['Choose the Year', '选择年份'],
    ['Sunday', '星期日'],
    ['Monday', '星期一'],
    ['Tuesday', '星期二'],
    ['Wednesday', '星期三'],
    ['Thursday', '星期四'],
    ['Friday', '星期五'],
    ['Saturday', '星期六'],
    ['January', '1月'], ['Jan', '1月'],
    ['February', '2月'], ['Feb', '2月'],
    ['March', '3月'], ['Mar', '3月'],
    ['April', '4月'], ['Apr', '4月'],
    ['May', '5月'],
    ['June', '6月'], ['Jun', '6月'],
    ['July', '7月'], ['Jul', '7月'],
    ['August', '8月'], ['Aug', '8月'],
    ['September', '9月'], ['Sep', '9月'],
    ['October', '10月'], ['Oct', '10月'],
    ['November', '11月'], ['Nov', '11月'],
    ['December', '12月'], ['Dec', '12月'],
    ["Trending repos for the selected language haven't been generated yet. Pick another language to explore current trending repos", '所选语言的趋势仓库尚未生成。请选择其他语言查看当前趋势仓库'],
    ['Waiting on data for this language', '正在等待该语言的数据'],
    ['Trending repository data will appear here once available', '趋势仓库数据生成后会显示在这里'],
    ['Data is not available yet', '数据暂未生成'],
    ['No data available', '暂无数据'],
    ['No data', '暂无数据'],
    ['No data for this month yet', '本月数据暂未生成'],
    ['No figure', '暂无数据'],
    ['Not trending', '未上榜'],
    ['Not in the Trendshift top 25 in this period', '本期未进入 Trendshift 前 25 名'],
    ['GitHub trending repositories', 'GitHub 趋势仓库'],
    ['The repositories have continued to trend on GitHub Trending', '持续登上 GitHub Trending 的开源仓库'],
    ['GitHub trending developers', 'GitHub 趋势开发者'],
    ['Developers who have continued to trend on GitHub Trending', '持续登上 GitHub Trending 的开发者'],

    // 搜索（基础 + AI）
    ['Basic', '基础'],
    ['AI search', 'AI 搜索'],
    ['Search repositories and developers', '搜索仓库和开发者'],
    ['Search repositories, developers...', '搜索仓库、开发者...'],
    ['Describe what you need', '描述你的需求'],
    ['Looking for repositories, alternatives or trends?', '想找什么仓库、替代方案或趋势？'],
    ['Search with AI', '使用 AI 搜索'],
    ['Search results', '搜索结果'],
    ['Searching...', '搜索中...'],
    ['Searching with AI…', '正在使用 AI 搜索…'],
    ['Searching with AI...', '正在使用 AI 搜索...'],
    ['No result found', '未找到结果'],
    ['No results found', '未找到结果'],
    ['No repositories fit closely enough', '没有足够匹配的相关仓库'],
    ['You may want to try', '你可以尝试'],
    ['Try one of these', '试试这些'],
    ['Try searching', '试试搜索'],
    ['Recent AI searches', '最近的 AI 搜索'],
    ['Recent searches', '最近搜索'],
    ['Back to your search', '返回搜索'],
    ['Search by name', '按名称搜索'],
    ['Search in plain words, then ↵', '用自然语言描述，然后按 ↵'],
    ['Try describing it another way', '换个说法描述试试'],
    ["AI search didn't get that", 'AI 搜索没能理解你的描述'],
    ['AI search is unavailable right now', 'AI 搜索暂时不可用'],
    ['Oops, Search is not available at the moment', '抱歉，搜索暂时不可用'],
    ['Slow down, you can search again in a minute', '操作太频繁了，请一分钟后再搜索'],
    ['This takes a little longer than Basic search', '这比基础搜索耗时稍长'],
    ['Sign in to search with AI', '登录后使用 AI 搜索'],
    ['Unlock AI search with Signal', '订阅 Signal 解锁 AI 搜索'],
    ['Your Signal subscription has ended', '你的 Signal 订阅已结束'],
    ["You've used this hour's AI searches", '本小时的 AI 搜索次数已用完'],
    ['Renew Signal', '续订 Signal'],
    ['Skills that make AI coding agents better at design', '让 AI 编程智能体更擅长设计的技能'],
    ['AI gateways that route requests across LLM providers', '能在多个大模型服务商之间路由请求的 AI 网关'],

    // 提交仓库弹窗与提示
    ['Submit a GitHub repository', '提交 GitHub 仓库'],
    ["Add a repository Trendshift isn't tracking yet, we will monitor and recommend it based on its growing momentum", '添加一个 Trendshift 尚未收录的仓库，我们会持续监测并根据其增长势头进行推荐'],
    ['Repository', '仓库'],
    ['owner/repo or GitHub URL', 'owner/repo 或 GitHub 链接'],
    ['Paste a GitHub URL, or type owner/repo', '粘贴 GitHub 链接，或输入 owner/repo'],
    ['Submit', '提交'],
    ['Submitting', '提交中'],
    ['Submitting...', '提交中...'],
    ['Submitting…', '提交中…'],
    ['Repository name or GitHub URL is required', '请输入仓库名称或 GitHub 链接'],
    ['Invalid repository name', '仓库名称格式无效'],
    ['Repository not found on GitHub', '在 GitHub 上未找到该仓库'],
    ['Added to Trendshift', '已添加到 Trendshift'],
    ['Something went wrong', '出了点问题'],
    ['Something went wrong, please try again', '出了点问题，请稍后重试'],

    // 点赞、收藏、登录弹窗与收藏夹
    ['Sign in to like repositories', '登录后点赞仓库'],
    ['Sign in to like this', '登录后点赞'],
    ['Your likes help decide what trends on Trendshift. Passwordless — we email you a six-digit code', '你的点赞将决定 Trendshift 的热门趋势。无需密码——我们会向你的邮箱发送 6 位验证码'],
    ['Your likes help decide what trends', '你的点赞将决定热门趋势'],
    ['Like removed', '已取消点赞'],
    ['Sign in to bookmark repositories', '登录后收藏仓库'],
    ['Sign in to bookmark this', '登录后收藏'],
    ['Bookmarks are private to your account, with folders to keep them in. Passwordless — we email you a six-digit code', '收藏仅你的账号可见，并可用收藏夹整理。无需密码——我们会向你的邮箱发送 6 位验证码'],
    ['Added to your Bookmarks', '已加入收藏'],
    ['Removed from your Bookmarks', '已取消收藏'],
    ['Mark membership is unavailable', '收藏状态服务暂不可用'],
    ['Discover trends that matter', '发现值得关注的趋势'],
    ['A signal layer for building your own open-source trend analysis', '助你构建专属开源趋势分析的情报层'],
    ['Email', '邮箱'],
    ['Your email address', '你的邮箱地址'],
    ['Continue with email', '使用邮箱继续'],
    ['By continuing, you agree to our', '继续即表示你同意我们的'],
    ['Login code', '登录验证码'],
    ['Resend code', '重新发送验证码'],
    ['Use a different email', '更换邮箱'],
    ['A new code is on its way', '新验证码已发出'],
    ['Verifying…', '验证中…'],
    ['Verifying...', '验证中...'],
    ['The security check didn’t finish. Try again in a moment, or reload the page', '安全验证未完成，请稍后重试或刷新页面'],
    ['Too many requests, please try again later', '请求过于频繁，请稍后再试'],
    ['Google sign-in failed. Please try again', 'Google 登录失败，请重试'],
    ['No credential received from Google', '未收到 Google 登录凭证'],
    ['Your folders', '你的收藏夹'],
    ['New folder', '新建收藏夹'],
    ['Give the folder a name', '为收藏夹命名'],
    ['No folders yet — create one above', '还没有收藏夹——先在上方创建一个'],
    ['Add to folder', '加入收藏夹'],
    ['Your folders could not be loaded', '无法加载你的收藏夹'],

    // 实时提及、Signal 动态
    ['Real-time mentions from X plus the latest from Reddit and Hacker News. Updated every 10 minutes', '来自 X 的实时提及，以及 Reddit 和 Hacker News 的最新讨论，每 10 分钟更新一次'],
    ['No recent mentions yet', '最近暂无提及'],
    ['Repositories will appear here as soon as we pick up fresh social mentions', '一旦捕捉到新的社交提及，仓库就会显示在这里'],
    ['Older posts', '更早的动态'],
    ['More signal posts', '更多 Signal 动态'],
    ['Copy link', '复制链接'],
    ['Link copied', '链接已复制'],
    ['Share on X', '分享到 X'],
    ['Where the figures come from', '数据来源说明'],
    ['Repositories in this post', '本篇动态涉及的仓库'],
    ['Explore Trendshift Signal', '探索 Trendshift Signal'],
    ['Follow @trendshift_io on', '前往关注'],
    ['Follow @trendshift_io on X', '在 X 上关注 @trendshift_io'],
    ['A few short findings a day on what’s moving in open source, each from a different aspect. Every post is built on Trendshift Signal, which lets your AI agent answer the open-source questions a web search can’t', '每天分享几条关于开源领域变化的简短发现，每条从不同角度出发。所有动态均基于 Trendshift Signal——它能让你的 AI 智能体回答网页搜索无法解答的开源问题'],

    // 仓库与开发者详情、图表与成就
    ['Visit GitHub', '前往 GitHub'],
    ['website', '官网'],
    ['Website', '官网'],
    ['contributors', '位贡献者'],
    ['contributor', '位贡献者'],
    ['Momentum', '增长势头'],
    ['Activity and trending', '活跃与趋势'],
    ['Activity and trending period', '活跃与趋势统计周期'],
    ['Stars gained', '新增 Stars'],
    ['Forks gained', '新增 Forks'],
    ['Merged PRs', '合并 PR'],
    ['merged PRs', '合并 PR'],
    ['merged PR', '合并 PR'],
    ['Mentions', '提及'],
    ['Downloads', '下载量'],
    ['Downloads gained', '新增下载量'],
    ['Total', '总计'],
    ['#1 on the list', '榜单第 1 名'],
    ['Rank that day', '当日排名'],
    ['Best rank that month', '当月最佳排名'],
    ['where the repository ranked each day it made the top 25', '仓库每天进入前 25 名时的排名位置'],
    ['the best rank each month, on any day it made the top 25', '每月进入前 25 名当天的最佳排名'],
    ["Stars, forks and merged pull requests each day or month, lined up with the repository's rank on Trendshift Trending", '每日或每月新增的 Stars、Forks 与合并 PR 数，并与仓库在 Trendshift 趋势榜上的排名对照展示'],
    ['Stars, forks, merged pull requests and Trendshift Trending rank, by day', '按日统计的新增 Stars、Forks、合并 PR 数及 Trendshift 趋势榜排名'],
    ['Stars, forks, merged pull requests and best Trendshift Trending rank, by month', '按月统计的新增 Stars、Forks、合并 PR 数及 Trendshift 趋势榜最佳排名'],
    ['The stars, forks and merged pull requests this repository gains each day and each month will appear here once available', '该仓库每日和每月新增的 Stars、Forks 与合并 PR 数据在可用后会显示在这里'],
    ['Catch the signal behind the open source trends', '洞察开源趋势背后的信号'],
    ['Power your AI with Trendshift intelligence from', 'Trendshift 收录'],
    ['tracked repositories', '个已追踪仓库，为你的 AI 提供数据支持'],
    ['Mentions and achievements', '提及与成就'],
    ['Social mentions', '社交提及'],
    ['Achievements', '成就'],
    ['You might also like', '相关推荐'],
    ["Trendshift snapshots GitHub's daily Trending list and runs its own trending list", 'Trendshift 每日快照 GitHub 趋势榜，并发布自己的趋势榜单'],
    ['Trendshift snapshots the GitHub Trending daily list', 'Trendshift 每日快照 GitHub 趋势榜'],
    ['Repository Of The Day', '每日最佳仓库'],
    ['Spike day', '爆发日'],
    ['On GitHub trending', '登上 GitHub Trending'],
    ['Release published', '发布新版本'],
    ['Trendshift top 25', 'Trendshift 前 25 名'],
    ['GitHub trending history', 'GitHub 趋势历史'],
    ['Where the repository ranked on GitHub Trending, one dot for each day it was on a list', '该仓库在 GitHub Trending 上的排名记录，每个点代表上榜的一天'],
    ['Shows when the developer has appeared on GitHub Trending across any language', '展示该开发者曾登上 GitHub Trending 的时间分布（不限语言）'],
    ['Embed Badge', '嵌入徽章'],
    ['Embed the GitHub Trending Badge', '嵌入 GitHub Trending 徽章'],
    ['Embed the Trendshift badge', '嵌入 Trendshift 徽章'],
    ['Badge theme', '徽章主题'],
    ['Theme', '主题'],
    ['Preview', '预览'],
    ['Embed code', '嵌入代码'],
    ['The badge in light mode', '浅色模式下的徽章'],
    ['The badge in dark mode', '深色模式下的徽章'],
    ["The badge in a mode that matches the reader's system appearance settings", '跟随读者系统外观设置的徽章'],
    ['Badge updates automatically if the repository earns a better Trendshift placement', '当仓库在 Trendshift 获得更高排名时，徽章会自动更新'],

    // Insights 与 Stats
    ['Open source trends & monthly insights', '开源趋势与月度洞察'],
    ['Monthly insights on how GitHub stars are distributed across topics, which projects are gaining dominance, and how the open-source ecosystem is shifting', '从话题维度洞察 GitHub Stars 分布、领先项目的崛起以及开源生态的变化'],
    ['Fragmentation Index', '碎片化指数'],
    ['How concentrated or splintered is each topic across GitHub star share', '各话题在 GitHub Stars 份额上的集中度与分散程度'],
    ['Top open-source repositories by topic', '按话题划分的顶级开源仓库'],
    ['How to read this page', '如何阅读本页'],
    ["We haven't crunched the numbers for", '尚未统计出'],
    ['yet. Try an earlier month', '的数据，请尝试更早的月份'],
    ['Learn how HHI score bands and trend labels should be interpreted', '了解 HHI 分数区间与趋势标签的含义'],
    ['HHI score', 'HHI 分数'],
    ['The Herfindahl-Hirschman Index measures how star share is distributed across repos in a topic. Higher means fewer repos dominate', '赫芬达尔—赫希曼指数（HHI）衡量 Stars 份额在一个话题内各仓库间的分布情况。数值越高，说明 Stars 越集中于少数仓库'],
    ['> 0.25 — A few repos hold most of the stars', '> 0.25 — 少数仓库占据大部分 Stars'],
    ['0.15 – 0.25 — Stars are shared among several repos', '0.15 – 0.25 — Stars 由多个仓库共同分享'],
    ['< 0.15 — Stars are spread across many repos', '< 0.15 — Stars 分散在众多仓库中'],
    ['Trend', '趋势'],
    ['How the distribution is changing compared to last month', '分布情况相较上个月的变化'],
    ['Consolidating', '趋于集中'],
    ['Stars concentrating into fewer repos', 'Stars 正向更少的仓库集中'],
    ['Fragmenting', '趋于分散'],
    ['Stars spreading across more repos', 'Stars 正分散到更多仓库'],
    ['Stable', '稳定'],
    ['Distribution largely unchanged', '分布格局基本不变'],
    ['Monthly stars and forks by programming language', '各编程语言每月新增 Stars 与 Forks'],
    ['Charts show the monthly stars and forks gained by each programming language, aggregated across all repositories tracked by Trendshift', '图表展示各编程语言每月新增的 Stars 与 Forks，汇总自 Trendshift 追踪的所有仓库'],
    ['Yearly stars and forks comparison by language', '各编程语言年度 Stars 与 Forks 对比'],
    ['Compare stars and forks across languages throughout the year, aggregated across all repositories tracked by Trendshift', '对比全年各语言的 Stars 与 Forks 变化，汇总自 Trendshift 追踪的所有仓库'],
    ['Multi-select dropdown. Use arrow keys to navigate, Enter to select, and Escape to close.', '多选下拉框。使用方向键浏览，回车键选择，按 Esc 键关闭。'],
    ['No options selected', '未选择任何选项'],
    ['Select languages', '选择语言'],
    ['Search options...', '搜索选项...'],
    ['Search through available options', '搜索可用选项'],
    ['Type to filter options. Use arrow keys to navigate results.', '输入以筛选选项，使用方向键浏览结果。'],
    ['Clear all', '全部清除'],

    // 话题页
    ['AI-curated topics', 'AI 精选话题'],
    ['AI-categorized trends, curated by Trendshift to surface what matters', '由 AI 分类、经 Trendshift 整理的趋势话题，帮你发现真正重要的方向'],
    ['Trending topics', '热门话题'],
    ['Explore the top trends by month', '按月探索热门趋势'],
    ['All topics', '全部话题'],
    ['Browse all topics on Trendshift', '浏览 Trendshift 上的全部话题'],
    ['Other topics', '其他话题'],
    ['Browse other topics on Trendshift', '浏览 Trendshift 上的其他话题'],
    ['Search topics...', '搜索话题...'],
    ['Search topics', '搜索话题'],
    ['No topics found', '未找到相关话题'],

    // Signal 产品与 MCP 页常用标签
    ["Trendshift Signal lets your AI agent answer the open source questions a web search can't", '让你的 AI 智能体回答网页搜索无法解答的开源问题'],
    ['Connect your AI agent', '连接你的 AI 智能体'],
    ['Get Signal for', '获取 Signal：'],
    ['/month', '/月'],
    ['$9 /month', '$9/月'],
    ['repositories tracked', '个仓库已纳入追踪'],
    ['300K+ repositories tracked', '已追踪 300K+ 个仓库'],
    ['Pick a question', '选择一个问题'],
    ['Used Trendshift', '已查询 Trendshift'],
    ['Looking in Trendshift…', '正在查询 Trendshift…'],
    ['Send the question', '发送问题'],
    ['Ask any question about open source once you connect', '连接后即可提问任何开源相关问题'],
    ['Real answers, real data', '真实回答，真实数据'],
    ['The conversation in Claude', 'Claude 中的对话演示'],
    ['Every answer here came from Trendshift MCP', '这里的每个回答都来自 Trendshift MCP'],
    ['What is heating up in open source on Trendshift?', 'Trendshift 上有哪些正在升温的开源方向？'],
    ['What new alternatives to Electron are taking off on Trendshift?', 'Trendshift 上有哪些新兴的 Electron 替代方案正在走红？'],
    ['What did AI agent sandboxes ship in November, according to Trendshift?', '据 Trendshift 数据，AI Agent 沙箱在 11 月有哪些新发布？'],
    ['How have T3 Code, Orca and Multica grown since September, according to Trendshift?', '据 Trendshift 数据，T3 Code、Orca 和 Multica 自 9 月以来增长如何？'],
    ['Upgrade to Signal', '升级到 Signal'],
    ['Subscribe to Trendshift Signal', '订阅 Trendshift Signal'],
    ['Subscribe to Signal, then use it through MCP, the API or both', '订阅 Signal，然后通过 MCP、API 或两者同时使用'],
    ['MCP server access to Trendshift intelligence', '通过 MCP 服务器访问 Trendshift 情报数据'],
    ['API access to Trendshift intelligence', '通过 API 访问 Trendshift 情报数据'],
    ['Built-in AI search on trendshift.io', 'trendshift.io 内置 AI 搜索'],
    ['Billed monthly via Stripe. Cancel anytime', '通过 Stripe 按月计费，可随时取消'],
    ['MCP, for your AI agent', 'MCP：供你的 AI 智能体使用'],
    ['Ask in plain words, and your agent looks it up in Trendshift', '用自然语言提问，你的智能体会去 Trendshift 查询'],
    ['Claude Recommended', 'Claude 推荐'],
    ['Recommended', '推荐'],
    ['Add the Trendshift connector, sign in and allow it', '添加 Trendshift 连接器，登录并授权'],
    ['Add to Claude', '添加到 Claude'],
    ['Claude Code, Codex, Cursor and other apps', 'Claude Code、Codex、Cursor 等应用'],
    ['Paste the MCP address, then sign in and allow it', '粘贴 MCP 地址，然后登录并授权'],
    ['Set it up with MCP', '通过 MCP 配置'],
    ['API, for your own code', 'API：供你自己的代码调用'],
    ['Create an API key and use it in a script or an app', '创建 API 密钥，在脚本或应用中使用'],
    ['Create an API key', '创建 API 密钥'],
    ['API docs', 'API 文档'],
    ['Cancellation policy', '取消政策'],
    ['Subscription terms', '订阅条款'],
    ['subscription terms', '订阅条款'],
    ['cancellation policy', '取消政策'],
    ['I understand the', '我已理解'],
    ['(no re-distribution of the data) and the', '（数据不得再分发）和'],
    ['Cancel anytime from your billing page. Your access continues to the end of the current billing period: Stripe finalizes the cancellation at period end, and you are not charged again.', '可随时在账单页面取消。当前计费周期结束前仍可继续使用：Stripe 会在周期结束时完成取消，之后不再扣费。'],
    ['The data you get through Signal, from the MCP server or the API, is licensed for your own products and analysis. Re-distributing or reselling the raw data to other people or companies is not permitted. Read the full', '通过 Signal（MCP 服务器或 API）获取的数据仅授权用于你自己的产品与分析。禁止向其他个人或公司再分发或转售原始数据。阅读完整的'],
    ['Sign in to open Connections', '登录后打开连接管理'],
    ['Connections', '连接管理'],

    // MCP 文档页
    ['Connect Trendshift to Claude, Cursor, Codex or any app that supports MCP', '将 Trendshift 连接到 Claude、Cursor、Codex 或任何支持 MCP 的应用'],
    ['Choose how to connect', '选择连接方式'],
    ['Ways to connect', '连接方式'],
    ['Option 1', '方案一'],
    ['Option 2', '方案二'],
    ['Add it in Claude', '在 Claude 中添加'],
    ['Web, desktop and phone', '网页版、桌面端和手机端'],
    ['Trendshift is available as a connector in Claude. Add it and sign in with your Trendshift account', 'Trendshift 已作为连接器上架 Claude。添加后使用你的 Trendshift 账号登录即可'],
    ['Find it yourself', '手动查找'],
    ['MCP address', 'MCP 地址'],
    ['Copy MCP address', '复制 MCP 地址'],
    ['Steps for your app', '对应应用的配置步骤'],
    ['Your app', '你的应用'],
    ['Other apps', '其他应用'],
    ['Run in your terminal', '在终端中运行'],
    ['Your browser opens Trendshift, where you sign in and allow it', '浏览器会打开 Trendshift，在那里登录并授权'],
    ['Copy Claude Code commands', '复制 Claude Code 命令'],
    ['Copy Codex commands', '复制 Codex 命令'],
    ['Copy Cursor settings', '复制 Cursor 配置'],
    ['Add to Cursor', '添加到 Cursor'],
    ['Then connect Trendshift in Cursor, where you sign in and allow it', '然后在 Cursor 中连接 Trendshift，并登录授权'],
    ['Add the MCP address as a remote MCP server, then sign in and allow it', '将 MCP 地址添加为远程 MCP 服务器，然后登录并授权'],
    ["If your app can't sign in this way, create an API key in Connections and send it as a bearer token", '如果你的应用无法通过此方式登录，请在连接管理中创建 API 密钥，并以 Bearer Token 方式发送'],
    ["If it doesn't connect", '如果无法连接'],
    ['Trendshift asks you to subscribe', 'Trendshift 提示需要订阅'],
    ["Your app doesn't use Trendshift", '你的应用没有调用 Trendshift'],
    ['Your app asks you to connect again', '你的应用提示需要重新连接'],
    ['Disconnect an app', '断开应用连接'],
    ['Get help', '获取帮助'],
    ['Signal subscription required', '需要 Signal 订阅'],
    ['All Connectors', '全部连接器'],

    // 法律页章节标题
    ['Terms and Conditions for Trendshift', 'Trendshift 服务条款'],
    ['Privacy Policy for Trendshift', 'Trendshift 隐私政策'],
    ['Overview', '概述'],
    ['Accounts', '账号'],
    ['Acceptable use', '可接受的使用规范'],
    ['Subscriptions and billing', '订阅与计费'],
    ['Intellectual property', '知识产权'],
    ['Third-party data', '第三方数据'],
    ['Disclaimer and limitation of liability', '免责声明与责任限制'],
    ['Account termination', '账号终止'],
    ['Changes to terms', '条款变更'],
    ['Contact', '联系方式'],
    ['Information we collect', '我们收集的信息'],
    ['How we use your information', '我们如何使用你的信息'],
    ['Connected apps', '已连接的应用'],
    ['Cookies', 'Cookie 说明'],
    ['Third-party services', '第三方服务'],
    ['Data security', '数据安全'],
    ['Changes to this policy', '本政策的变更'],

    // 浏览器标签页标题前缀（拼接 | Trendshift 前匹配）
    ['Weekly trending GitHub repositories', 'GitHub 每周趋势仓库'],
    ['Monthly trending GitHub repositories', 'GitHub 每月趋势仓库'],
    ['Yearly trending GitHub repositories', 'GitHub 每年趋势仓库'],
    ['Live trending GitHub repositories — daily momentum ranking', 'GitHub 实时趋势仓库 — 每日增长势头榜'],
    ['GitHub trending history — every repository that ever trended', 'GitHub 趋势历史 — 所有曾上榜的仓库'],
    ['GitHub repos people are mentioning live on X with latest Reddit & Hacker News posts', '大家在 X 上实时提及的 GitHub 仓库，以及 Reddit 和 Hacker News 的最新讨论'],
    ['Advertise to 300K+ tech audiences', '面向 300K+ 科技受众投放广告'],
    ['Signal posts: short findings on what’s moving in open source', 'Signal 动态：开源趋势中的简短发现'],
    ['Trendshift Signal — power your AI with Trendshift intelligence on open source trends', 'Trendshift Signal — 用开源趋势情报增强你的 AI'],
    ['Trendshift MCP — connect Trendshift to Claude and other AI apps', 'Trendshift MCP — 连接 Claude 与其他 AI 应用'],
    ['Stats and charts based on GitHub engagement data', '基于 GitHub 互动数据的统计与图表'],

    // 广告投放页常用标题与标签
    ['Base stats: 1,600 to 2,200 clicks per campaign/month', '基础数据：每次活动每月约 1,600 至 2,200 次点击'],
    ['Where your ad appears', '广告展示位置'],
    ['Two shared placements, woven into the pages audiences read', '两个共享广告位，自然融入用户阅读的页面'],
    ['Sidebar', '侧边栏'],
    ['Feed', '信息流'],
    ['Your ad', '你的广告'],
    ['Simple, flat pricing', '简单透明的定价'],
    ['per click', '每次点击'],
    ['You pay only for the clicks you get', '只为实际获得的点击付费'],
    ['Minimum $100 to start', '最低 $100 起投'],
    ['We keep it running until your clicks are delivered', '持续投放，直到约定点击量全部完成'],
    ['Reporting and billing', '报告与结算'],
    ['How you pay, and how you see what you paid for', '付款方式与消费明细查看方式'],
    ['Reporting', '数据报告'],
    ['Every click tracked in Google Analytics', '每次点击均在 Google Analytics 中追踪'],
    ['A short report after week one, then monthly', '首周后提供简报，之后按月提供报告'],
    ['Billing', '账单结算'],
    ['Pay securely through Stripe', '通过 Stripe 安全付款'],
    ['Charged only once your campaign is accepted, usually within a day', '广告活动确认后才会扣费，通常在一天内'],
    ['No refunds once a campaign is live', '广告活动上线后不支持退款'],
    ['Who we work with', '适合哪些广告主'],
    ['Good fit', '适合'],
    ['Not a fit', '不适合'],
    ['What we need from you', '我们需要你提供什么'],
    ['A few details, and we take it from there', '提供几项信息即可，剩下的交给我们'],
    ['Ready when you are', '随时准备好开始'],
    ['Send us those details and we will take it from there', '把以上信息发给我们，剩下的交给我们处理'],
    ['Contact us to start', '联系我们开始投放'],
    ['or email', '或发送邮件至'],
    ['Sidebar placement preview', '侧边栏广告位预览'],
    ['Feed placement preview', '信息流广告位预览'],
    ['breadcrumb', '面包屑导航'],
    ['Breadcrumb', '面包屑导航'],
    ['Connections page', '连接管理页面'],
    ['Built by Julian Li', '由 Julian Li 打造'],
    ['Example of adding Trendshift in Claude', '在 Claude 中添加 Trendshift 的示例'],
    ['Plugins in Claude', 'Claude 中的插件'],
    ['Example questions', '示例问题'],
    ['Signal plan', 'Signal 套餐'],
    ['Trendshift — GitHub trending repositories & open-source insights', 'Trendshift — GitHub 趋势仓库与开源洞察'],
    ['Connectors', '连接器'],
    ['Skills', '技能'],
    ['Repository Details', '仓库详情'],
    ['last commit', '最近提交'],
    ['last user commit', '最近人工提交'],
    ['created', '创建于'],
  ].map(([k, v]) => [norm(k), v]));

  const PERIOD_ADJ_ZH = { daily: '每日', weekly: '每周', monthly: '每月', yearly: '每年' };
  const PERIOD_SHORT_NOUN = { day: '日期', week: '周', month: '月份', year: '年份' };
  const TIME_UNIT_ZH = {
    second: '秒', seconds: '秒',
    minute: '分钟', minutes: '分钟', min: '分钟',
    hour: '小时', hours: '小时',
    day: '天', days: '天',
    week: '周', weeks: '周',
    month: '个月', months: '个月',
    year: '年', years: '年',
  };
  const SEP = String.raw`\s*(?:[–—-]|to)\s*`;

  function monthNum(name) {
    return MONTH_NUM[name] || 0;
  }

  function to24h(hourStr, minuteStr, ampm) {
    let h = Number(hourStr);
    if (ampm === 'AM') {
      if (h === 12) h = 0;
    } else if (h !== 12) {
      h += 12;
    }
    return String(h).padStart(2, '0') + ':' + minuteStr;
  }

  const PATTERNS = [
    // 后缀“（在新标签页打开）”
    [/^(.+) \(opens in new tab\)$/, (m, ctx, depth) => {
      const inner = translateCore(norm(m[1]), ctx, depth + 1);
      return (inner === null ? m[1] : inner) + '（在新标签页打开）';
    }],

    // 点赞 / 收藏按钮隐藏标签
    [/^(Like|Unlike|Bookmark) (.+), (\d[\d,]*) (like|likes|bookmark|bookmarks)$/, (m) => {
      if (m[1] === 'Like') return `为 ${m[2]} 点赞（${m[3]} 个赞）`;
      if (m[1] === 'Unlike') return `取消对 ${m[2]} 的点赞（${m[3]} 个赞）`;
      return `收藏 ${m[2]}（${m[3]} 次收藏）`;
    }],

    // react-day-picker 日历无障碍标签
    [new RegExp('^(?:(Today), )?(?:(' + WEEKDAY_ALT + '), )?(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th), (\\d{4})(, selected)?$'), (m) => {
      const mn = monthNum(m[3]);
      if (!mn) return null;
      const wd = m[2] && WEEKDAY_ZH[m[2]] ? `（${WEEKDAY_ZH[m[2]]}）` : '';
      return `${m[1] ? '今天，' : ''}${m[5]}年${mn}月${Number(m[4])}日${wd}${m[6] ? '，已选中' : ''}`;
    }],

    // 多选下拉框提示与 aria-live 播报
    [/^Multi-select: (\d+) of (\d+) options selected\. (.*)$/, (m, ctx, depth) => {
      const rest = m[3] ? translateCore(norm(m[3]), ctx, depth + 1) || m[3] : '';
      return `多选：已选 ${m[1]} / 共 ${m[2]} 项${rest ? '。' + rest : ''}`;
    }],
    [/^Option removed\. (\d+) of (\d+) options selected\.$/, (m) => `已移除选项。已选 ${m[1]} / ${m[2]} 项`],
    [/^(.+) selected\. (\d+) of (\d+) options selected\.$/, (m) => `${m[1]} 已选中。已选 ${m[2]} / ${m[3]} 项`],
    [/^(\d+) of (\d+) options selected\.$/, (m) => `已选 ${m[1]} / ${m[2]} 项`],
    [/^(\d+) options? selected: (.+)$/, (m) => `已选择 ${m[1]} 项：${m[2]}`],
    [/^Clear all (\d+) selected options$/, (m) => `清除全部 ${m[1]} 个已选项`],
    [/^Remove (.+) from selection$/, (m) => `移除 ${m[1]}`],
    [/^Dropdown opened\. (\d+) options available\. Use arrow keys to navigate\.$/, (m) => `下拉框已展开，共 ${m[1]} 个选项。使用方向键浏览。`],
    [/^(\d+) options? found for "(.+)"$/, (m) => `找到 ${m[1]} 个匹配“${m[2]}”的选项`],

    // 徽章、排名与趋势图
    [/^#(\d+) on the Trendshift (daily|weekly|monthly|yearly) list for (.+)$/, (m) => `在 Trendshift ${PERIOD_ADJ_ZH[m[2]]}榜单中排名第 ${m[1]}（${m[3]}）`],
    [/^#(\d+) on the Trendshift (daily|weekly|monthly|yearly) list$/, (m) => `在 Trendshift ${PERIOD_ADJ_ZH[m[2]]}榜单中排名第 ${m[1]}`],
    [/^(?:Mentioned on) (.+)$/, (m) => `提及平台：${m[1].split(', ').join('、')}`],
    [/^Repository created in (\d{4})$/, (m) => `创建于 ${m[1]} 年的仓库`],
    [/^Add this badge to your website or GitHub README file to show this (repository|developer) has been featured on (GitHub Trending|Trendshift)$/, (m) => (
      m[1] === 'repository'
        ? `将此徽章添加到你的网站或 GitHub README，展示该仓库曾登上 ${m[2]}`
        : `将此徽章添加到你的网站或 GitHub README，展示该开发者曾登上 ${m[2]}`
    )],
    [/^Badge updates automatically when the (repository|developer) ranks higher on GitHub Trending$/, (m) => (
      m[1] === 'repository'
        ? '当仓库在 GitHub Trending 排名上升时，徽章会自动更新'
        : '当开发者在 GitHub Trending 排名上升时，徽章会自动更新'
    )],
    [/^Best #(\d+)$/, (m) => `最佳第 ${m[1]} 名`],
    [/^best rank #(\d+)$/, (m) => `最佳排名 #${m[1]}`],
    [/^#1 on (.+)$/, (m) => `第 1 名：${m[1]}`],
    [/^(.+) ranking trend chart$/, (m) => (m[1] === 'all language' ? '全部语言排名趋势图' : `${m[1]} 排名趋势图`)],
    [/^How fast (.+) is gaining stars, and where it lands on Trendshift and GitHub Trending$/, (m) => `${m[1]} 的 Star 增长速度，以及在 Trendshift 和 GitHub Trending 上的排名`],
    [/^Where people are talking about (.+), and every badge it has earned$/, (m) => `大家在何处讨论 ${m[1]}，以及它获得的所有徽章`],
    [/^Repositories close to (.+)$/, (m) => `与 ${m[1]} 相似的仓库`],
    [/^Load more repositories \((.+)\)$/, (m, ctx, depth) => `加载更多仓库（${topicOrSelf(m[1], ctx, depth)}）`],
    [/^Top (.+) open-source projects \((\d{4})\)$/, (m, ctx, depth) => `热门 ${topicOrSelf(m[1], ctx, depth)}开源项目（${m[2]}）`],
    [/^(.*) — GitHub trending stats & insights$/, (m) => `${m[1]} — GitHub 趋势数据与洞察`],
    [/^Fragmentation Index by topic — (.+)$/, (m, ctx, depth) => `各话题碎片化指数 — ${dateOrSelf(m[1], ctx, depth)}`],
    [/^The most popular open-source AI agents, skills, and trending projects ranked by GitHub stars for (.+)$/, (m, ctx, depth) => `${dateOrSelf(m[1], ctx, depth)}最受欢迎的开源 AI 智能体、技能与趋势项目（按 GitHub Stars 排名）`],
    [/^(Daily|Weekly|Monthly|Yearly) trending repositories (?:—|for) (.+)$/, (m, ctx, depth) => {
      const label = { Daily: '每日', Weekly: '每周', Monthly: '每月', Yearly: '每年' }[m[1]];
      return `${label}趋势仓库 — ${dateOrSelf(m[2], ctx, depth)}`;
    }],
    [/^The left and right arrow keys step from (day|month) to \1; Home and End go to the first and the last$/, (m) => (
      m[1] === 'day'
        ? '按左右方向键逐日切换，按 Home 和 End 键跳到首尾'
        : '按左右方向键逐月切换，按 Home 和 End 键跳到首尾'
    )],
    [/^The left and right arrow keys step from (.+) to .+; Home and End go to the first and the last$/, () => '按左右方向键逐项切换，按 Home 和 End 键跳到首尾'],

    // 历史周期下拉与空状态
    [/^This (week|month|year|day) \((.+)\)$/, (m, ctx, depth) => {
      const label = { week: '本周', month: '本月', year: '今年', day: '今天' }[m[1]];
      return `${label}（${dateOrSelf(m[2], ctx, depth)}）`;
    }],
    [/^Week of (.+) – (.+)$/, (m, ctx, depth) => `${dateOrSelf(m[1], ctx, depth)} 至 ${dateOrSelf(m[2], ctx, depth)}`],
    [/^No data for this (day|week|month|year)$/, (m) => {
      const label = { day: '该日', week: '该周', month: '该月', year: '该年' }[m[1]];
      return `${label}暂无数据`;
    }],
    [/^(.+) rankings for this period have not been generated yet\. Try a different (day|week|month|year)$/, (m) => {
      const labelMap = { Daily: '每日', Weekly: '每周', Monthly: '每月', Yearly: '每年', daily: '每日', weekly: '每周', monthly: '每月', yearly: '每年' };
      const label = labelMap[m[1]] || m[1];
      return `${label}排名在该周期尚未生成，请尝试其他${PERIOD_SHORT_NOUN[m[2]]}`;
    }],
    [/^No trending repositories for this language in the selected (day|week|month|year)\. Try another (day|week|month|year) or pick a different language$/, (m) => {
      if (m[1] !== m[2]) return null;
      return `所选${PERIOD_SHORT_NOUN[m[1]]}暂无该语言的趋势仓库，请选择其他${PERIOD_SHORT_NOUN[m[1]]}或其他语言`;
    }],

    // 日期与时间（注意 Month YYYY 必须放在 Month Day 之前）
    [new RegExp('^(' + MONTH_ALT + ') (\\d{4})$'), (m) => {
      const mn = monthNum(m[1]);
      return mn ? `${m[2]}年${mn}月` : null;
    }],
    [new RegExp('^(' + WEEKDAY_ALT + '), (' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?, (\\d{4})$'), (m) => {
      const mn = monthNum(m[2]);
      if (!mn || !WEEKDAY_ZH[m[1]]) return null;
      return `${m[4]}年${mn}月${Number(m[3])}日（${WEEKDAY_ZH[m[1]]}）`;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?, (\\d{4})$'), (m) => {
      const mn = monthNum(m[1]);
      return mn ? `${m[3]}年${mn}月${Number(m[2])}日` : null;
    }],
    [new RegExp('^(\\d{1,2})(?:st|nd|rd|th), (' + MONTH_ALT + ') (\\d{4})$'), (m) => {
      const mn = monthNum(m[2]);
      return mn ? `${m[3]}年${mn}月${Number(m[1])}日` : null;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?' + SEP + '(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?, (\\d{4})$'), (m) => {
      const m1 = monthNum(m[1]);
      const m2 = monthNum(m[3]);
      return m1 && m2 ? `${m[5]}年${m1}月${Number(m[2])}日至${m2}月${Number(m[4])}日` : null;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?' + SEP + '(\\d{1,2}), (\\d{4})$'), (m) => {
      const mn = monthNum(m[1]);
      return mn ? `${m[4]}年${mn}月${Number(m[2])}日至${Number(m[3])}日` : null;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?' + SEP + '(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?$'), (m) => {
      const m1 = monthNum(m[1]);
      const m2 = monthNum(m[3]);
      return m1 && m2 ? `${m1}月${Number(m[2])}日 – ${m2}月${Number(m[4])}日` : null;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?' + SEP + '(\\d{1,2})$'), (m) => {
      const mn = monthNum(m[1]);
      return mn ? `${mn}月${Number(m[2])}日 – ${Number(m[3])}日` : null;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?, (\\d{1,2}):(\\d{2}) ([AP]M) UTC$'), (m) => {
      const mn = monthNum(m[1]);
      return mn ? `${mn}月${Number(m[2])}日 ${to24h(m[3], m[4], m[5])} UTC` : null;
    }],
    [new RegExp('^(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?$'), (m) => {
      const mn = monthNum(m[1]);
      return mn ? `${mn}月${Number(m[2])}日` : null;
    }],
    [/^(\d{1,2}):(\d{2}) ([AP]M)( UTC)?$/, (m) => `${to24h(m[1], m[2], m[3])}${m[4] || ''}`],

    // 相对时间与计数
    [/^over the past (\d+) days$/, (m) => `过去 ${m[1]} 天`],
    [/^(last user commit|last commit|created) ((?:about|less than|over|almost) .+ ago|\d+ .+ ago)$/, (m, ctx, depth) => {
      const label = { 'last user commit': '最近人工提交', 'last commit': '最近提交', 'created': '创建于' }[m[1]];
      const rest = translateCore(m[2], ctx, depth + 1) || m[2];
      return `${label} ${rest}`;
    }],
    [/^less than a minute ago$/, () => '不到 1 分钟前'],
    [/^about (\d+|a|an) (minute|minutes|min|hour|hours|day|days|week|weeks|month|months|year|years) ago$/, (m) => {
      const n = m[1] === 'a' || m[1] === 'an' ? 1 : Number(m[1]);
      return `约 ${n} ${TIME_UNIT_ZH[m[2]] || '分钟'}前`;
    }],
    [/^(less than|over|almost) (\d+|a|an) (minute|minutes|min|hour|hours|day|days|week|weeks|month|months|year|years) ago$/, (m) => {
      const n = m[2] === 'a' || m[2] === 'an' ? 1 : Number(m[2]);
      const prefix = { 'less than': '不到', 'over': '超过', 'almost': '将近' }[m[1]];
      return `${prefix} ${n} ${TIME_UNIT_ZH[m[3]] || '分钟'}前`;
    }],
    [/^(\d+) (second|seconds|minute|minutes|min|hour|hours|day|days|week|weeks|month|months|year|years) ago$/, (m) => `${m[1]} ${TIME_UNIT_ZH[m[2]]}前`],
    [/^(\d+) (post|posts)$/, (m) => `${m[1]} 篇`],
    [/^(\d+) topics?$/, (m) => `${m[1]} 个话题`],
    [/^in (\d+) days$/, (m) => `近 ${m[1]} 天`],
    [/^Top (\d+) in (.+)$/, (m) => `前 ${m[1]} 名（${m[2]}）`],
    [/^Top (\d+) overall$/, (m) => `全站前 ${m[1]} 名`],
    [/^Its biggest day for stars in the (.+), with at least 100 and three times its 28-day daily average$/, (m, ctx, depth) => `${periodSpanZh(m[1], ctx, depth)} Star 增长最多的一天：新增至少 100，且达到其 28 天日均值的 3 倍`],
    [/^Listed on GitHub Trending on at least one day of the (.+)$/, (m, ctx, depth) => `${periodSpanZh(m[1], ctx, depth)}内至少有一天登上 GitHub Trending`],
    [/^Published at least one release in the (.+)$/, (m, ctx, depth) => `${periodSpanZh(m[1], ctx, depth)}内至少发布过一次版本`],
    [/^Ranked in the Trendshift top 25 for the (.+), after ranking outside it the (.+) before$/, (m) => (
      m[1] === m[2] ? `在${periodSpanZh(m[1], {}, 0)}进入 Trendshift 前 25 名，且前一周期未入榜` : null
    )],

    // 其他动态提示
    [/^Keep it under (\d+) characters, this one has (\d+)$/, (m) => `请控制在 ${m[1]} 个字符以内，当前为 ${m[2]} 个字符`],
    [/^Server error! status: (\d+)$/, (m) => `服务器错误！状态码：${m[1]}`],
    [/^Or put this in (.+)$/, (m) => `或将此配置放入 ${m[1]}`],
    [/^“(.+)” is full — a folder holds up to 500 repositories$/, (m) => `“${m[1]}”已满——每个收藏夹最多存放 500 个仓库`],
    [/^Saved to “(.+)” and (\d+) others?$/, (m) => `已保存到“${m[1]}”和另外 ${m[2]} 个收藏夹`],
    [/^Removed from “(.+)” and (\d+) others?$/, (m) => `已从“${m[1]}”和另外 ${m[2]} 个收藏夹中移除`],
    [/^Saved to “(.+)”$/, (m) => `已保存到“${m[1]}”`],
    [/^Removed from “(.+)”$/, (m) => `已从“${m[1]}”移除`],
    [/^“(.+)” and (\d+) others?$/, (m) => `“${m[1]}”和另外 ${m[2]} 个`],
  ];

  function periodSpanZh(text, ctx, depth) {
    const value = norm(text);
    if (value === 'week') return '这一周';
    if (value === 'month') return '这个月';
    let m = /^week of (.+)$/i.exec(value);
    if (m) return `${dateOrSelf(m[1], ctx, depth)}这一周`;
    m = /^month of (.+)$/i.exec(value);
    if (m) return dateOrSelf(m[1], ctx, depth);
    return dateOrSelf(value, ctx, depth);
  }

  function topicOrSelf(text, ctx, depth) {
    const key = norm(text);
    if (TOPICS.has(key)) return TOPICS.get(key);
    const translated = translateCore(key, ctx, depth + 1);
    return translated === null ? String(text) : translated;
  }

  function dateOrSelf(text, ctx, depth) {
    const value = norm(text);
    if (/^\d{4}$/.test(value)) return value + '年';
    const translated = translateCore(value, ctx, depth + 1);
    return translated === null ? String(text) : translated;
  }

  function closest(el, selector) {
    return el && typeof el.closest === 'function' ? el.closest(selector) : null;
  }

  function inRadio(el) {
    if (!el) return false;
    return el.getAttribute('role') === 'radio' || !!closest(el, '[role="radio"],[role="radiogroup"]');
  }

  function translateCore(core, ctx, depth) {
    ctx = ctx || {};
    depth = depth || 0;
    if (depth > 6) return null;
    core = norm(core);
    if (!core) return null;

    const el = ctx.el || null;
    const parentText = ctx.parentText !== undefined
      ? ctx.parentText
      : (el && el.parentElement ? el.parentElement.textContent : '');
    const npt = norm(parentText);
    let blockRaw = ctx.blockText;
    if (blockRaw === undefined) {
      const blockEl = closest(el, 'p,li,dd,figcaption');
      blockRaw = blockEl ? blockEl.textContent : parentText;
    }
    const bpt = norm(blockRaw);
    const tag = el && el.tagName ? el.tagName : '';
    const isOptionContext = ctx.attr === 'aria-label' && (
      (el && el.getAttribute && el.getAttribute('role') === 'option') || !!closest(el, '[role="option"]')
    );

    if (isOptionContext) {
      let m = /^(.+), not selected$/.exec(core);
      if (m) return `${m[1]}，未选中`;
      m = /^(.+), selected$/.exec(core);
      if (m) return `${m[1]}，已选中`;
    }

    if (WEEKDAY_MINI[core] && (tag === 'TH' || closest(el, '[class*="rdp"]'))) {
      return WEEKDAY_MINI[core];
    }
    if (core === 'Day' && (tag === 'TH' || closest(el, 'th,[role="columnheader"]'))) {
      return '日期';
    }
    if ((core === 'Daily' || core === 'Monthly') && closest(el, '[role="radiogroup"]')) {
      return core === 'Daily' ? '按日' : '按月';
    }
    if ((core === 'Light' || core === 'Dark' || core === 'System') && inRadio(el)) {
      return { Light: '浅色', Dark: '深色', System: '跟随系统' }[core];
    }
    if (core === 'New') {
      const isBadge = (el && el.getAttribute && el.getAttribute('role') === 'status')
        || (el && el.parentElement && el.parentElement.getAttribute('role') === 'status')
        || /^New \d{4}$/.test(npt);
      if (isBadge) return '创建于';
    }

    const firstAchievedCtx = /^(?:First achieved\b|首次达成于)/.test(bpt);
    if (firstAchievedCtx) {
      if (core === 'First achieved') return '首次达成于';
      if (core === 'on') return '';
      const m = /^for (.+)$/.exec(core);
      if (m) return `（${m[1]}）`;
    }

    const trendedCtx = bpt.includes("has trended on Trendshift's") || bpt.includes('登上了 Trendshift');
    if (trendedCtx) {
      if (core === "has trended on Trendshift's") return '登上了 Trendshift';
      if (core === 'daily') return '每日';
      if (core === 'list') return '榜单';
    }

    const devFeaturedCtx = bpt.includes('has been featured on GitHub Trending, first reaching') || bpt.includes('曾登上 GitHub Trending，首次上榜排名');
    if (devFeaturedCtx) {
      if (core === 'has been featured on GitHub Trending, first reaching') return '曾登上 GitHub Trending，首次上榜排名';
      if (core === 'on') return '，日期：';
    }

    if (core === 'of' && /^\d+\s+of\s+\d+$/.test(npt)) return '/';
    if (core === 'Option' && /^Option\s+\d/.test(npt)) return '方案';
    if (core === 'Step' && /^Step\s+\d/.test(npt)) return '步骤';

    if ((core === 'topic' || core === 'topics') && /^\d+\s+topics?$/.test(npt)) return '个话题';

    const featuredCountCtx = /Featured on GitHub Trending|曾登上 GitHub Trending/.test(npt)
      && (npt.includes('of all days') || /\d+\s*次/.test(npt));
    if (featuredCountCtx) {
      if (core === 'times') return '次';
      if (core === 'of all days') return '';
    }

    if (TOPICS.has(core) && closest(el, 'a[href^="/topics/"],[role="option"],[role="combobox"],h1')) {
      return TOPICS.get(core);
    }

    const exact = EXACT.get(core);
    if (exact !== undefined) return exact;

    const TITLE_SUFFIX = ' | Trendshift';
    if (core.endsWith(TITLE_SUFFIX)) {
      const prefix = core.slice(0, -TITLE_SUFFIX.length);
      const zhPrefix = translateCore(prefix, ctx, depth + 1);
      return zhPrefix !== null ? `${zhPrefix}${TITLE_SUFFIX}` : null;
    }

    for (let i = 0; i < PATTERNS.length; i++) {
      const match = PATTERNS[i][0].exec(core);
      if (match) {
        const out = PATTERNS[i][1](match, ctx, depth);
        if (out !== null && out !== undefined) return out;
      }
    }
    return null;
  }

  function translateRaw(raw, ctx) {
    if (typeof raw !== 'string' || !raw || !raw.trim()) return raw;
    const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
    const lead = match[1];
    const trail = match[3];
    const core = norm(match[2]);
    const zh = translateCore(core, ctx, 0);
    if (zh === null || zh === undefined) return raw;
    if (zh === '') return '';
    return lead + zh + trail;
  }

  // ===== 可选：项目简介双语翻译（默认关闭） =====
  const DESC_ENABLED_KEY = 'trendshift-zh-desc-enabled';
  const DESC_ENGINE_KEY = 'trendshift-zh-desc-engine';
  const LLM_BASE_KEY = 'trendshift-zh-llm-base';
  const LLM_MODEL_KEY = 'trendshift-zh-llm-model';
  const LLM_API_KEY = 'trendshift-zh-llm-key';
  const LLM_THINKING_KEY = 'trendshift-zh-llm-thinking';
  const DESC_CARD_SELECTOR = 'p.text-muted-foreground.text-sm.leading-5';

  function descGmGet(key, defVal) {
    if (typeof GM_getValue === 'function') {
      try {
        return GM_getValue(key, defVal);
      } catch (_) {
        // 回退 localStorage
      }
    }
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? defVal : JSON.parse(raw);
    } catch (_) {
      return defVal;
    }
  }

  function descGmSet(key, val) {
    if (typeof GM_setValue === 'function') {
      try {
        GM_setValue(key, val);
        return;
      } catch (_) {
        // 回退 localStorage
      }
    }
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {
      // 忽略存储异常
    }
  }

  let descEnabled = descGmGet(DESC_ENABLED_KEY, false) === true;
  let descEngine = descGmGet(DESC_ENGINE_KEY, 'gtx') === 'llm' ? 'llm' : 'gtx';
  let descThinking = descGmGet(LLM_THINKING_KEY, true) !== false;

  function hashDesc(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 ^ (c + i), 2246822519);
    }
    return str.length.toString(36) + '-' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  }

  function shouldTranslateDesc(text) {
    const s = norm(text);
    if (s.length < 3 || s.length > 1000) return false;
    if (/^https?:\/\/\S+$/i.test(s) || /^\S+\/\S+$/.test(s)) return false;
    const cjk = (s.match(/[\u3400-\u9fff]/g) || []).length;
    const latin = (s.match(/[A-Za-z]/g) || []).length;
    if (cjk >= 3 && cjk >= latin * 0.6) return false;
    return /[A-Za-z\u3400-\u9fff]/.test(s);
  }

  function parseGoogleGtx(responseText) {
    const data = JSON.parse(responseText);
    if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error('invalid gtx response');
    const out = data[0]
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    if (!out) throw new Error('empty gtx translation');
    return out;
  }

  function parseLlmContent(content) {
    let s = String(content || '').trim();
    if (!s) throw new Error('empty llm content');
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    if (!s.startsWith('[')) {
      const a = s.indexOf('[');
      const b = s.lastIndexOf(']');
      if (a >= 0 && b > a) s = s.slice(a, b + 1);
    }
    const arr = JSON.parse(s);
    if (!Array.isArray(arr)) throw new Error('llm content is not array');
    return arr.map((x) => (typeof x === 'string' ? x.trim() : ''));
  }

  function normalizeChatUrl(base) {
    let u = String(base || '').trim().replace(/\/+$/, '');
    if (!u) return '';
    if (!/\/chat\/completions$/.test(u)) u += '/chat/completions';
    return u;
  }

  function descCleanErrorText(raw) {
    return String(raw || '')
      .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1***')
      .replace(/sk-[A-Za-z0-9_-]{4,}/g, 'sk-***')
      .replace(/[A-Za-z0-9_-]{32,}/g, '[token]')
      .slice(0, 300);
  }

  function descFormatHttpError(status, responseText) {
    let detail = '';
    try {
      const data = JSON.parse(responseText || '');
      if (data && typeof data === 'object') {
        const msg = (data.error && (data.error.message || data.error.msg)) || data.message || data.msg || '';
        if (typeof msg === 'string') detail = msg;
      }
    } catch (_) {
      // 非 JSON 响应取纯文本片段
      detail = String(responseText || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    }
    const clean = descCleanErrorText(detail).trim();
    return 'HTTP ' + status + (clean ? ': ' + clean : '');
  }

  function descExtractTransportError(e) {
    if (!e) return 'network error';
    if (typeof e === 'string') return descCleanErrorText(e);
    const candidate = e.exception || e.error || e.message || e.statusText || (e.response && (e.response.statusText || e.response.error)) || '';
    return descCleanErrorText(candidate || 'network error');
  }

  function formatDescErrorInfo(message) {
    const detail = descCleanErrorText(message || 'unknown error');
    let short = '翻译失败（点击重试）';
    if (/not a part of the @connect list|Blocked by @connect|Refused to connect|@connect/i.test(detail)) {
      short = '跨域权限未允许，请在油猴授权后点击重试';
    } else if (/HTTP 401|HTTP 403/.test(detail)) {
      short = (detail.match(/HTTP 40[13]/) || ['HTTP 401'])[0] + ' 鉴权失败（点击重试）';
    } else if (/HTTP 404/.test(detail)) {
      short = 'HTTP 404 接口路径不存在（点击重试）';
    } else if (/HTTP 429/.test(detail)) {
      short = 'HTTP 429 请求限流（点击重试）';
    } else if (/HTTP 5\d\d/.test(detail)) {
      short = (detail.match(/HTTP 5\d\d/) || ['HTTP 500'])[0] + ' 网关错误（点击重试）';
    } else if (/timeout|timed out|超时/i.test(detail)) {
      short = '请求超时（点击重试）';
    } else if (/Failed to fetch|network error/i.test(detail)) {
      short = '网络连接/CORS 失败（点击重试）';
    }
    return { short, detail };
  }

  function descThinkingParams(thinkOn) {
    return thinkOn
      ? { thinking: { type: 'enabled' } }
      : { thinking: { type: 'disabled' }, chat_template_kwargs: { enable_thinking: false } };
  }

  // IndexedDB 译文缓存 + 内存热缓存（避开 GM_setValue 单键容量限制）
  const descMemCache = new Map();
  let descCacheGen = 0;
  let descDbPromise = null;
  function descOpenDb() {
    if (descDbPromise) return descDbPromise;
    descDbPromise = new Promise((resolve, reject) => {
      try {
        if (typeof indexedDB === 'undefined') {
          reject(new Error('no indexedDB'));
          return;
        }
        const req = indexedDB.open('trendshift-zh-desc-cache', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('idb open failed'));
      } catch (e) {
        reject(e);
      }
    }).catch((e) => {
      descDbPromise = null;
      throw e;
    });
    return descDbPromise;
  }

  let descCacheReadyPromise = null;
  function descWarmCache() {
    if (descCacheReadyPromise) return descCacheReadyPromise;
    descCacheReadyPromise = descOpenDb().then((db) => new Promise((resolve) => {
      try {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor || descMemCache.size >= 5000) return;
          if (typeof cursor.value === 'string' && cursor.value) {
            descMemCache.set(String(cursor.key), cursor.value);
          }
          cursor.continue();
        };
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(true);
        tx.onabort = () => resolve(true);
      } catch (_) {
        resolve(true);
      }
    })).catch(() => true);
    return descCacheReadyPromise;
  }

  function descCacheGet(key) {
    if (descMemCache.has(key)) return Promise.resolve(descMemCache.get(key));
    return descWarmCache()
      .then(() => (descMemCache.has(key) ? descMemCache.get(key) : null))
      .catch(() => null);
  }

  function descCachePut(key, val) {
    if (!val) return;
    if (descMemCache.size >= 5000) descMemCache.delete(descMemCache.keys().next().value);
    descMemCache.set(key, val);
    descOpenDb().then((db) => new Promise((resolve, reject) => {
      try {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('idb put failed'));
      } catch (e) {
        reject(e);
      }
    })).catch(() => {});
  }

  const descActiveHttp = new Set();
  function descAbortAllHttp() {
    for (const rec of Array.from(descActiveHttp)) {
      try {
        rec.abort();
      } catch (_) {
        // 忽略中止异常
      }
    }
  }

  function descHttp(opts) {
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer = null;
      let handle = null;
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const rec = {
        abort: () => {
          try {
            if (handle && typeof handle.abort === 'function') handle.abort();
            if (controller) controller.abort();
          } catch (_) {
            // 忽略中止异常
          }
          finish(reject, new Error('aborted'));
        },
      };
      const finish = (fn, arg) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        descActiveHttp.delete(rec);
        fn(arg);
      };
      descActiveHttp.add(rec);

      if (typeof GM_xmlhttpRequest === 'function') {
        try {
          handle = GM_xmlhttpRequest({
            method: opts.method || 'GET',
            url: opts.url,
            headers: opts.headers || {},
            data: opts.data,
            timeout: opts.timeout || 20000,
            onload: (r) => finish(resolve, { status: r.status, text: r.responseText || '' }),
          onerror: (e) => finish(reject, new Error(descExtractTransportError(e))),
            ontimeout: () => finish(reject, new Error('request timeout')),
          });
        } catch (e) {
          finish(reject, e);
        }
        return;
      }

      timer = setTimeout(() => {
        if (controller) controller.abort();
      }, opts.timeout || 20000);
      const fetchOpts = {
        method: opts.method || 'GET',
        headers: opts.headers || {},
      };
      if (opts.data !== undefined) fetchOpts.body = opts.data;
      if (controller) fetchOpts.signal = controller.signal;
      fetch(opts.url, fetchOpts)
        .then((r) => r.text().then((text) => finish(resolve, { status: r.status, text })), (e) => finish(reject, e))
        .catch((e) => finish(reject, e));
    });
  }

  async function translateWithGtx(text) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=' + encodeURIComponent(text);
        const r = await descHttp({ method: 'GET', url, timeout: 15000 });
        if (r.status < 200 || r.status >= 300) {
          const httpErr = new Error(descFormatHttpError(r.status, r.text));
          if (r.status !== 429 && r.status < 500) httpErr.noRetry = true;
          throw httpErr;
        }
        return parseGoogleGtx(r.text);
      } catch (e) {
        lastErr = e;
        if (e && (e.message === 'aborted' || e.noRetry)) throw e;
        if (attempt < 2) await new Promise((res) => setTimeout(res, 1200 * (attempt + 1)));
      }
    }
    throw lastErr || new Error('gtx failed');
  }

  async function translateBatchWithLlm(texts, thinkOn) {
    const url = normalizeChatUrl(descGmGet(LLM_BASE_KEY, ''));
    const model = (descGmGet(LLM_MODEL_KEY, '') || 'deepseek-chat').trim();
    const apiKey = descGmGet(LLM_API_KEY, '') || '';
    if (!url || !apiKey) throw new Error('LLM_NOT_CONFIGURED');
    const payload = {
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: '你是开源项目简介的专业翻译。将用户给出的 JSON 字符串数组中的每条简介翻译为自然、简洁的简体中文。保留品牌、产品名、编程语言、框架、命令、文件格式、URL 等专有名词不译（如 GitHub、LLM、Star、Fork、Godot、MQTT、Python 等）。只返回一个 JSON 字符串数组，元素顺序和数量必须与输入严格一致，不要输出解释或 Markdown 代码块。',
        },
        { role: 'user', content: JSON.stringify(texts) },
      ],
    };
    Object.assign(payload, descThinkingParams(thinkOn));
    const body = JSON.stringify(payload);
    const r = await descHttp({
      method: 'POST',
      url,
      timeout: 45000,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
      data: body,
    });
    if (r.status < 200 || r.status >= 300) throw new Error(descFormatHttpError(r.status, r.text));
    const data = JSON.parse(r.text);
    const content = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : '';
    const arr = parseLlmContent(content);
    if (arr.length !== texts.length) throw new Error('LLM array length mismatch');
    return arr;
  }

  const descGtxQueue = [];
  let descGtxActive = 0;
  function scheduleGtxText(text) {
    return new Promise((resolve, reject) => {
      descGtxQueue.push({ text, resolve, reject });
      pumpGtxQueue();
    });
  }
  function pumpGtxQueue() {
    while (descGtxActive < 3 && descGtxQueue.length) {
      const job = descGtxQueue.shift();
      descGtxActive += 1;
      translateWithGtx(job.text)
        .then(job.resolve, job.reject)
        .finally(() => {
          descGtxActive -= 1;
          pumpGtxQueue();
        });
    }
  }

  const descLlmQueue = [];
  let descLlmActive = 0;
  let descLlmTimer = null;
  function scheduleLlmText(text, thinkOn) {
    return new Promise((resolve, reject) => {
      descLlmQueue.push({ text, thinkOn: Boolean(thinkOn), resolve, reject });
      if (descLlmQueue.length >= 12) {
        if (descLlmTimer) {
          clearTimeout(descLlmTimer);
          descLlmTimer = null;
        }
        flushLlmQueue();
      } else if (!descLlmTimer) {
        descLlmTimer = setTimeout(() => {
          descLlmTimer = null;
          flushLlmQueue();
        }, 120);
      }
    });
  }
  function flushLlmQueue() {
    if (!descLlmQueue.length) return;
    if (descLlmActive >= 2) {
      if (!descLlmTimer) {
        descLlmTimer = setTimeout(() => {
          descLlmTimer = null;
          flushLlmQueue();
        }, 200);
      }
      return;
    }
    const firstThinkOn = descLlmQueue[0].thinkOn;
    const batch = [];
    let chars = 0;
    for (let i = 0; i < descLlmQueue.length && batch.length < 12;) {
      const next = descLlmQueue[i];
      if (next.thinkOn !== firstThinkOn || (batch.length > 0 && chars + next.text.length > 6000)) {
        i += 1;
        continue;
      }
      descLlmQueue.splice(i, 1);
      batch.push(next);
      chars += next.text.length;
    }
    descLlmActive += 1;
    translateBatchWithLlm(batch.map((b) => b.text), firstThinkOn)
      .then((arr) => {
        for (let i = 0; i < batch.length; i++) {
          const v = arr[i];
          if (v) batch[i].resolve(v);
          else batch[i].reject(new Error('empty llm item'));
        }
      }, (err) => {
        for (const item of batch) item.reject(err);
      })
      .finally(() => {
        descLlmActive -= 1;
        flushLlmQueue();
      });
  }

  const descInflight = new Map();
  function getDescTranslation(source, mode, thinkOn) {
    const model = (descGmGet(LLM_MODEL_KEY, '') || 'deepseek-chat').trim();
    const tag = mode === 'llm' ? ('llm:' + model + (thinkOn ? ':think' : ':nothink')) : 'gtx';
    const cacheKey = tag + ':' + hashDesc(source);
    if (descInflight.has(cacheKey)) return descInflight.get(cacheKey);
    const gen = descCacheGen;
    const base = descCacheGet(cacheKey).then((cached) => {
      if (cached) return cached;
      return mode === 'llm' ? scheduleLlmText(source, thinkOn) : scheduleGtxText(source);
    }).then((text) => {
      if (text && gen === descCacheGen) descCachePut(cacheKey, text);
      return text;
    });
    const wrapped = base.finally(() => {
      if (descInflight.get(cacheKey) === wrapped) descInflight.delete(cacheKey);
    });
    descInflight.set(cacheKey, wrapped);
    return wrapped;
  }

  async function clearDescCache() {
    descCacheGen += 1;
    descMemCache.clear();
    descInflight.clear();
    if (descEnabled) {
      resetLoadedDescEntries();
    } else {
      for (const entry of descEntries.values()) entry.reqSeq = (entry.reqSeq || 0) + 1;
    }
    try {
      const db = await descOpenDb();
      await new Promise((resolve) => {
        try {
          const tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').clear();
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
          tx.onabort = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    } catch (_) {
      // IndexedDB 不可用时内存缓存已清空
    }
    descCacheReadyPromise = Promise.resolve(true);
    showDescNotice(descEnabled
      ? '简介译文缓存已清空，正按当前配置重翻可见简介（配置与 Key 已保留）'
      : '简介译文缓存已清空（API 配置与 Key 已保留）');
    return true;
  }

  let noticeEl = null;
  let noticeTimer = null;
  function showDescNotice(text) {
    try {
      if (!noticeEl) {
        noticeEl = document.createElement('div');
        noticeEl.setAttribute('data-tszh-notice', '1');
        noticeEl.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483000;background:rgba(24,24,27,0.92);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;line-height:1.4;box-shadow:0 4px 16px rgba(0,0,0,0.18);pointer-events:none;';
      }
      noticeEl.textContent = text;
      const host = document.body || document.documentElement;
      if (host && noticeEl.parentNode !== host) host.appendChild(noticeEl);
      if (noticeTimer) clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => {
        if (noticeEl && noticeEl.parentNode) noticeEl.remove();
        noticeEl = null;
      }, 2800);
    } catch (_) {
      // 提示气泡失败不影响主功能
    }
  }

  const descEntries = new Map();
  let descIO = null;
  let descDomObserver = null;
  let descScanTimer = null;

  function queryDescParagraphs() {
    const set = new Set(document.querySelectorAll(DESC_CARD_SELECTOR));
    for (const dlg of document.querySelectorAll('[role="dialog"]')) {
      for (const p of dlg.querySelectorAll('p')) {
        if (p.classList.contains('max-w-[64ch]')) set.add(p);
      }
    }
    return Array.from(set);
  }

  function ensureEntryDiv(entry) {
    const p = entry.p;
    if (!entry.div) {
      const div = document.createElement('div');
      div.setAttribute('data-tszh-desc', '1');
      div.className = 'tszh-desc-zh';
      try {
        const cs = getComputedStyle(p);
        div.style.fontSize = cs.fontSize || '14px';
        div.style.color = cs.color || 'inherit';
      } catch (_) {
        div.style.fontSize = '14px';
      }
      div.style.margin = '0';
      div.style.lineHeight = '1.5';
      div.style.borderLeft = '2px solid rgba(124,58,237,0.4)';
      div.style.paddingLeft = '8px';

      const badge = document.createElement('span');
      badge.textContent = '译';
      badge.style.cssText = 'display:inline-block;margin-right:6px;padding:0 4px;border-radius:3px;font-size:10px;font-weight:600;line-height:16px;vertical-align:1px;color:#7c3aed;background:rgba(124,58,237,0.12);';
      entry.textNode = document.createTextNode('');
      div.appendChild(badge);
      div.appendChild(entry.textNode);
      entry.div = div;
    }
    if (p.isConnected && entry.p.nextElementSibling !== entry.div) {
      p.insertAdjacentElement('afterend', entry.div);
    }
    if (!entry.clickBound) {
      entry.clickBound = true;
      entry.div.style.cursor = entry.status === 'error' ? 'pointer' : 'default';
      entry.div.addEventListener('click', () => {
        if (descEnabled && entry.status === 'error' && entry.p.isConnected) startDescEntry(entry, true);
      });
    } else if (entry.div) {
      entry.div.style.cursor = entry.status === 'error' ? 'pointer' : 'default';
    }
  }

  function setDescEntryStatus(entry, status, text, detail) {
    entry.status = status;
    ensureEntryDiv(entry);
    if (entry.div) {
      entry.div.setAttribute('data-status', status);
      if (status === 'error' && detail) entry.div.setAttribute('title', '点击重试。失败原因：' + detail);
      else entry.div.removeAttribute('title');
    }
    if (entry.textNode) entry.textNode.nodeValue = status === 'loading' ? '翻译中…' : String(text || '');
  }

  function startDescEntry(entry, force) {
    if (!descEnabled || !entry.p.isConnected) return;
    const source = norm(entry.p.textContent);
    if (!shouldTranslateDesc(source)) return;
    if (!force && (entry.status === 'loading' || entry.status === 'done') && entry.source === source) return;

    entry.source = source;
    entry.reqSeq = (entry.reqSeq || 0) + 1;
    const seq = entry.reqSeq;
    const mode = descEngine;
    const thinkOn = descThinking;
    setDescEntryStatus(entry, 'loading', '翻译中…');

    getDescTranslation(source, mode, thinkOn).then((text) => {
      if (!descEnabled || !entry.p.isConnected || seq !== entry.reqSeq) return;
      setDescEntryStatus(entry, 'done', text);
    }).catch((err) => {
      if (!descEnabled || !entry.p.isConnected || seq !== entry.reqSeq) return;
      const info = err && err.message === 'LLM_NOT_CONFIGURED'
        ? { short: '未配置大模型 API，请到油猴菜单设置（点击重试）', detail: 'LLM Base URL 或 API Key 为空' }
        : formatDescErrorInfo(err && err.message ? err.message : String(err));
      setDescEntryStatus(entry, 'error', info.short, info.detail);
    });
  }

  function scanDescDom() {
    if (!descEnabled) return;
    for (const [p, entry] of Array.from(descEntries)) {
      if (!p.isConnected) {
        if (entry.div) entry.div.remove();
        if (descIO) descIO.unobserve(p);
        descEntries.delete(p);
        continue;
      }
      if (entry.div && entry.div.isConnected && p.nextElementSibling !== entry.div) {
        p.insertAdjacentElement('afterend', entry.div);
      }
      const curSrc = norm(p.textContent);
      if (entry.status !== 'idle' && curSrc !== entry.source) {
        entry.status = 'idle';
        entry.source = curSrc;
        entry.reqSeq = (entry.reqSeq || 0) + 1;
        if (entry.div) {
          entry.div.remove();
          entry.div = null;
          entry.textNode = null;
        }
        if (descIO) {
          descIO.unobserve(p);
          descIO.observe(p);
        } else {
          startDescEntry(entry, true);
        }
      }
    }

    for (const p of queryDescParagraphs()) {
      if (!shouldTranslateDesc(p.textContent)) continue;
      if (!descEntries.has(p)) {
        const entry = { p, div: null, textNode: null, source: norm(p.textContent), status: 'idle', clickBound: false, reqSeq: 0 };
        descEntries.set(p, entry);
        if (descIO) descIO.observe(p);
        else startDescEntry(entry, false);
      }
    }
  }

  function scheduleDescScan() {
    if (!descEnabled || descScanTimer) return;
    descScanTimer = setTimeout(() => {
      descScanTimer = null;
      scanDescDom();
    }, 60);
  }

  function resetLoadedDescEntries() {
    if (!descEnabled) return;
    for (const entry of descEntries.values()) {
      entry.reqSeq = (entry.reqSeq || 0) + 1;
      entry.status = 'idle';
      if (entry.div) {
        entry.div.remove();
        entry.div = null;
        entry.textNode = null;
      }
      if (descIO) {
        descIO.unobserve(entry.p);
        descIO.observe(entry.p);
      } else if (entry.p.isConnected) {
        startDescEntry(entry, true);
      }
    }
  }

  function setDescEnabled(next) {
    descEnabled = Boolean(next);
    descGmSet(DESC_ENABLED_KEY, descEnabled);
    if (descEnabled) {
      if (!descIO && typeof IntersectionObserver === 'function') {
        descIO = new IntersectionObserver((entries) => {
          if (!descEnabled) return;
          for (const e of entries) {
            if (e.isIntersecting) {
              const entry = descEntries.get(e.target);
              if (entry) startDescEntry(entry, false);
            }
          }
        }, { rootMargin: '120px 0px' });
      }
      if (!descDomObserver && typeof MutationObserver === 'function') {
        descDomObserver = new MutationObserver((mutations) => {
          for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            const host = m.target && m.target.nodeType === 1 ? m.target : (m.target ? m.target.parentElement : null);
            if (closest(host, '[data-tszh-desc],[data-tszh-notice]')) continue;
            scheduleDescScan();
            break;
          }
        });
        descDomObserver.observe(document, { childList: true, characterData: true, subtree: true });
      }
      scanDescDom();
      showDescNotice('项目简介双语翻译已开启（翻译视口内简介）');
    } else {
      if (descDomObserver) descDomObserver.disconnect();
      if (descIO) descIO.disconnect();
      if (descScanTimer) {
        clearTimeout(descScanTimer);
        descScanTimer = null;
      }
      if (descLlmTimer) {
        clearTimeout(descLlmTimer);
        descLlmTimer = null;
      }
      while (descGtxQueue.length) descGtxQueue.shift().reject(new Error('aborted'));
      while (descLlmQueue.length) descLlmQueue.shift().reject(new Error('aborted'));
      descAbortAllHttp();
      for (const el of document.querySelectorAll('[data-tszh-desc]')) el.remove();
      descEntries.clear();
      showDescNotice('项目简介双语翻译已关闭');
    }
    registerAllMenus();
  }

  function promptDescLlmConfig() {
    const promptFn = (typeof window !== 'undefined' && typeof window.prompt === 'function')
      ? window.prompt.bind(window)
      : (typeof prompt === 'function' ? prompt : null);
    if (!promptFn) {
      showDescNotice('当前环境不支持弹窗输入配置');
      return false;
    }
    const base = promptFn('大模型 Base URL（OpenAI 兼容接口，例如 https://api.deepseek.com/v1）', descGmGet(LLM_BASE_KEY, '') || 'https://api.deepseek.com/v1');
    if (base === null) return false;
    const model = promptFn('模型名称（例如 deepseek-chat）', descGmGet(LLM_MODEL_KEY, '') || 'deepseek-chat');
    if (model === null) return false;
    const key = promptFn('API Key（仅保存在油猴扩展存储中，不写入网页存储）', descGmGet(LLM_API_KEY, '') || '');
    if (key === null) return false;

    const b = String(base).trim();
    const m = String(model).trim();
    const k = String(key).trim();
    if (!b || !m || !k) {
      showDescNotice('未保存：Base URL、Model、API Key 均不能为空');
      return false;
    }
    descGmSet(LLM_BASE_KEY, b);
    descGmSet(LLM_MODEL_KEY, m);
    descGmSet(LLM_API_KEY, k);
    resetLoadedDescEntries();
    registerAllMenus();
    showDescNotice('大模型 API 配置已保存');
    return true;
  }

  function switchDescEngine() {
    const next = descEngine === 'llm' ? 'gtx' : 'llm';
    if (next === 'llm' && !descGmGet(LLM_API_KEY, '')) {
      if (!promptDescLlmConfig()) {
        showDescNotice('未完成大模型配置，仍使用免费接口');
        registerAllMenus();
        return;
      }
    }
    descEngine = next;
    descGmSet(DESC_ENGINE_KEY, next);
    resetLoadedDescEntries();
    registerAllMenus();
    showDescNotice(next === 'llm' ? '简介引擎已切换为大模型 API' : '简介引擎已切换为免费接口');
  }

  function switchDescThinking() {
    descThinking = !descThinking;
    descGmSet(LLM_THINKING_KEY, descThinking);
    if (descEngine === 'llm') resetLoadedDescEntries();
    registerAllMenus();
    const tip = descThinking ? '思考模式已开启（先推理再翻译）' : '思考模式已关闭（直接输出译文，速度更快）';
    showDescNotice(descEngine === 'llm' ? tip : tip + '｜仅大模型引擎生效');
  }

  let menuCommandIds = [];
  let fallbackMenusDone = false;
  function registerAllMenus() {
    if (typeof GM_registerMenuCommand !== 'function') return;
    const canRefresh = typeof GM_unregisterMenuCommand === 'function';
    if (!canRefresh && fallbackMenusDone) return;
    if (canRefresh) {
      for (const id of menuCommandIds) {
        try {
          GM_unregisterMenuCommand(id);
        } catch (_) {
          // 忽略注销异常
        }
      }
      menuCommandIds = [];
    } else {
      fallbackMenusDone = true;
    }

    const add = (label, fn) => {
      try {
        menuCommandIds.push(GM_registerMenuCommand(label, fn));
      } catch (_) {
        // 不支持菜单命令时仍默认工作
      }
    };
    add('切换 Trendshift 中文 / 英文界面', () => setEnabled(!enabled));
    add(descEnabled ? '简介双语翻译：已开启（点击关闭）' : '简介双语翻译：已关闭（点击开启）', () => setDescEnabled(!descEnabled));
    add(descEngine === 'llm' ? '简介引擎：大模型 API（点击切换为免费接口）' : '简介引擎：免费接口（点击切换为大模型）', switchDescEngine);
    add(descThinking ? '思考模式：已开启（点击关闭）' : '思考模式：已关闭（点击开启）', switchDescThinking);
    add('设置大模型 API（Base URL / Model / Key）', promptDescLlmConfig);
    add('清空简介译文缓存（保留配置）', () => { clearDescCache(); });
  }

  // 恢复上次记忆状态（默认关闭）
  if (descEnabled) setDescEnabled(true);

  const textRecords = new Map();
  const attrRecords = new Map();
  const pendingRoots = new Set();
  const pendingAttrEls = new Set();
  let scheduled = false;
  let flushCount = 0;
  let savedLang = null;
  let enabled = readEnabled();

  function readEnabled() {
    if (typeof GM_getValue === 'function') {
      try {
        return GM_getValue(STORE_KEY, true) !== false;
      } catch (_) {
        // 回退到 localStorage
      }
    }
    try {
      return localStorage.getItem(STORE_KEY) !== '0';
    } catch (_) {
      return true;
    }
  }

  function writeEnabled(value) {
    if (typeof GM_setValue === 'function') {
      try {
        GM_setValue(STORE_KEY, value);
        return;
      } catch (_) {
        // 回退到 localStorage
      }
    }
    try {
      localStorage.setItem(STORE_KEY, value ? '1' : '0');
    } catch (_) {
      // 隐私模式下忽略存储异常
    }
  }

  function isSkippedElement(el) {
    if (!el || el.nodeType !== 1) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    return !!closest(el, SKIP_SELECTOR);
  }

  function isCandidateText(node) {
    if (!node || node.nodeType !== 3 || !node.parentElement) return false;
    if (!node.nodeValue || !node.nodeValue.trim()) return false;
    return !isSkippedElement(node.parentElement);
  }

  function isTargetInput(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    const type = (el.getAttribute('type') || '').toLowerCase();
    return type === 'button' || type === 'submit' || type === 'reset';
  }

  function processTextNode(node, snapshotParentText, snapshotBlockText) {
    if (!isCandidateText(node)) return;
    const el = node.parentElement;
    const current = node.nodeValue;
    const rec = textRecords.get(node);
    if (rec && current === rec.zh) return;

    const ctx = {
      el,
      isAttr: false,
      parentText: snapshotParentText !== undefined
        ? snapshotParentText
        : (el.textContent || ''),
      blockText: snapshotBlockText,
    };
    const next = translateRaw(current, ctx);
    if (next !== current) {
      node.nodeValue = next;
      textRecords.set(node, { en: current, zh: next });
    } else if (rec) {
      textRecords.delete(node);
    }
  }

  function processElementAttrs(el, parentTexts) {
    if (!el || el.nodeType !== 1 || isSkippedElement(el)) return;
    const attrs = isTargetInput(el) ? TEXT_ATTRS.concat('value') : TEXT_ATTRS;
    const parentRaw = parentTexts && parentTexts.has(el.parentElement)
      ? parentTexts.get(el.parentElement)
      : (el.parentElement ? el.parentElement.textContent : '');

    for (let i = 0; i < attrs.length; i++) {
      const attr = attrs[i];
      const current = el.getAttribute(attr);
      if (current === null || current === '') continue;
      let attrMap = attrRecords.get(el);
      const rec = attrMap ? attrMap.get(attr) : null;
      if (rec && current === rec.zh) continue;

      const next = translateRaw(current, {
        el,
        isAttr: true,
        attr,
        parentText: parentRaw || '',
      });
      if (next !== current) {
        el.setAttribute(attr, next);
        if (!attrMap) {
          attrMap = new Map();
          attrRecords.set(el, attrMap);
        }
        attrMap.set(attr, { en: current, zh: next });
      } else if (attrMap && rec) {
        attrMap.delete(attr);
        if (attrMap.size === 0) attrRecords.delete(el);
      }
    }
  }

  function scanRoots(roots, extraAttrElements) {
    const textSet = new Set();
    const attrSet = new Set();

    const addSubtree = (root) => {
      if (!root) return;
      if (root.nodeType === 3) {
        if (isCandidateText(root)) textSet.add(root);
        return;
      }
      if (root.nodeType !== 1 && root.nodeType !== 9) return;
      if (root.nodeType === 1 && isSkippedElement(root)) return;

      if (root.nodeType === 1 && root.matches && root.matches(ATTR_SELECTOR) && !isSkippedElement(root)) {
        attrSet.add(root);
      }
      if (typeof root.querySelectorAll === 'function') {
        const els = root.querySelectorAll(ATTR_SELECTOR);
        for (let i = 0; i < els.length; i++) {
          if (!isSkippedElement(els[i])) attrSet.add(els[i]);
        }
      }
      if (typeof document.createTreeWalker === 'function') {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          if (isCandidateText(node)) textSet.add(node);
          node = walker.nextNode();
        }
      }
    };

    for (let i = 0; i < roots.length; i++) addSubtree(roots[i]);
    if (extraAttrElements) {
      for (const el of extraAttrElements) {
        if (el && el.nodeType === 1 && !isSkippedElement(el)) attrSet.add(el);
      }
    }

    const parentTexts = new Map();
    const blockTexts = new Map();
    for (const node of textSet) {
      const p = node.parentElement;
      if (p && !parentTexts.has(p)) parentTexts.set(p, p.textContent || '');
      const block = closest(p, 'p,li,dd,figcaption');
      if (block && !blockTexts.has(block)) blockTexts.set(block, block.textContent || '');
    }

    for (const node of textSet) {
      const block = closest(node.parentElement, 'p,li,dd,figcaption');
      processTextNode(node, parentTexts.get(node.parentElement), block ? blockTexts.get(block) : undefined);
    }
    for (const el of attrSet) processElementAttrs(el, parentTexts);
  }

  function pruneRecords() {
    for (const node of textRecords.keys()) {
      if (!node.isConnected) textRecords.delete(node);
    }
    for (const el of attrRecords.keys()) {
      if (!el.isConnected) attrRecords.delete(el);
    }
  }

  function clearPending() {
    pendingRoots.clear();
    pendingAttrEls.clear();
  }

  function scheduleFlush() {
    if (scheduled) return;
    scheduled = true;
    const run = () => {
      scheduled = false;
      if (!enabled) {
        clearPending();
        return;
      }
      const roots = Array.from(pendingRoots);
      const attrs = Array.from(pendingAttrEls);
      clearPending();
      if (roots.length || attrs.length) scanRoots(roots, attrs);
      flushCount += 1;
      if (flushCount % 100 === 0) pruneRecords();
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else Promise.resolve().then(run);
  }

  function restoreAll() {
    for (const [node, rec] of textRecords) {
      if (node.isConnected !== false && node.nodeValue === rec.zh) {
        node.nodeValue = rec.en;
      }
    }
    textRecords.clear();
    for (const [el, attrMap] of attrRecords) {
      if (el.isConnected === false) continue;
      for (const [attr, rec] of attrMap) {
        if (el.getAttribute(attr) === rec.zh) el.setAttribute(attr, rec.en);
      }
    }
    attrRecords.clear();

    const root = document.documentElement;
    if (root) {
      if (savedLang === null) root.removeAttribute('lang');
      else root.setAttribute('lang', savedLang);
    }
  }

  function applyLangZh() {
    const root = document.documentElement;
    if (!root) return;
    if (savedLang === null) savedLang = root.getAttribute('lang');
    if (root.getAttribute('lang') !== 'zh-CN') root.setAttribute('lang', 'zh-CN');
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    writeEnabled(enabled);
    if (enabled) {
      if (document.documentElement) scanRoots([document.documentElement]);
      applyLangZh();
    } else {
      clearPending();
      restoreAll();
    }
  }

  const observer = new MutationObserver((mutations) => {
    if (!enabled) return;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'characterData') {
        if (m.target) pendingRoots.add(m.target);
      } else if (m.type === 'attributes') {
        if (m.target === document.documentElement && m.attributeName === 'lang') {
          if (enabled) applyLangZh();
          continue;
        }
        if (m.target) pendingAttrEls.add(m.target);
      } else if (m.type === 'childList' && m.addedNodes) {
        for (let j = 0; j < m.addedNodes.length; j++) {
          const added = m.addedNodes[j];
          if (added && (added.nodeType === 1 || added.nodeType === 3)) pendingRoots.add(added);
        }
      }
    }
    if (pendingRoots.size || pendingAttrEls.size) scheduleFlush();
  });

  observer.observe(document, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'aria-label', 'title', 'alt', 'value', 'lang'],
  });

  registerAllMenus();

  if (enabled) {
    if (document.documentElement) {
      scanRoots([document.documentElement]);
      applyLangZh();
    }
    if (document.readyState === 'loading' && document.addEventListener) {
      document.addEventListener('DOMContentLoaded', () => {
        if (!enabled || !document.documentElement) return;
        scanRoots([document.documentElement]);
        applyLangZh();
      }, { once: true });
    }
  }
})();
