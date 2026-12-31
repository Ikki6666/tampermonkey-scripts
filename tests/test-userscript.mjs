import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const file = process.argv[2] || fileURLToPath(new URL('../scripts/trendshift-zh.user.js', import.meta.url));
const source = fs.readFileSync(file, 'utf8');

let code = source.replace(/\}\)\(\);\s*$/, 'globalThis.__test = { translateRaw, translateCore, EXACT, TOPICS, norm, parseGoogleGtx, parseLlmContent, normalizeChatUrl, shouldTranslateDesc, formatDescErrorInfo, descFormatHttpError, descExtractTransportError, descThinkingParams };\n})();');
assert.notEqual(code, source, 'IIFE closing marker not found');

const sandbox = {
  document: { documentElement: null, readyState: 'complete', addEventListener() {} },
  MutationObserver: class { observe() {} },
  NodeFilter: { SHOW_TEXT: 4 },
  localStorage: { getItem() { return null; }, setItem() {} },
  queueMicrotask: (fn) => fn(),
  console,
};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const { translateRaw, EXACT, TOPICS, parseGoogleGtx, parseLlmContent, normalizeChatUrl, shouldTranslateDesc, formatDescErrorInfo, descFormatHttpError, descExtractTransportError, descThinkingParams } = sandbox.__test;

// 1. 词表完整性：无重复键、译文非空且包含中文
const arrStart = source.indexOf('const EXACT = new Map([') + 'const EXACT = new Map('.length;
const arrEnd = source.indexOf('].map(([k, v]) => [norm(k), v]));', arrStart) + 1;
const rawPairs = vm.runInNewContext('(' + source.slice(arrStart, arrEnd) + ')');
assert.equal(rawPairs.length, EXACT.size, `Duplicate EXACT keys detected (${rawPairs.length} raw vs ${EXACT.size} unique)`);
for (const [k, v] of rawPairs) {
  assert.ok(typeof k === 'string' && k.trim().length > 0, 'Empty key');
  assert.ok(typeof v === 'string' && v.length > 0, `Empty translation for ${k}`);
  assert.match(v, /[\u3400-\u9fff]/, `Translation for "${k}" has no Chinese: ${v}`);
}

// 2. 不应翻译的内容
const mustStayEnglish = [
  'JavaScript', 'TypeScript', 'Go', 'Python', 'Rust', 'C', 'C++', 'C#', 'PHP',
  'Ruby', 'Swift', 'Kotlin', 'Zig', 'Dart', 'Java', 'HTML', 'CSS', 'Shell',
  'DeadInternetStudios/wet-pixels', 'wzc520pyfm/open-intelligent-ui',
  'Pixel art, solved. With dynamic lighting. An AI agent skill and Python toolkit for any game engine.',
  'A font that underlines AI clichés as you type',
  'A font that underlines AI clichés as you type | Trendshift',
  'got 652 new stars in the week of Dec 21.',
  'https://github.com/example/repo',
  'MIT License', '300K+', 'owner/repo',
];
for (const s of mustStayEnglish) {
  assert.equal(translateRaw(s, {}), s, `Should not translate: ${s}`);
}

// 3. 通用精确词条与参数化规则
const cases = [
  ['Live trending repositories', '实时趋势仓库'],
  ['Weekly trending repositories', '每周趋势仓库'],
  ['Monthly trending repositories', '每月趋势仓库'],
  ['Yearly trending repositories', '每年趋势仓库'],
  ['Daily', '日榜'],
  ['Weekly', '周榜'],
  ['Monthly', '月榜'],
  ['Yearly', '年榜'],
  ['Submit repository', '提交仓库'],
  ['All languages', '全部语言'],
  ['Gained today', '今日新增'],
  ['Gained this week', '本周新增'],
  ['Like firecrawl/firecrawl, 15 likes', '为 firecrawl/firecrawl 点赞（15 个赞）'],
  ['Like foo/bar, 1 like', '为 foo/bar 点赞（1 个赞）'],
  ['Bookmark foo/bar, 3 bookmarks', '收藏 foo/bar（3 次收藏）'],
  ['Bookmark foo/bar, 1 bookmark', '收藏 foo/bar（1 次收藏）'],
  ['Mentioned on X, Reddit, Hacker News', '提及平台：X、Reddit、Hacker News'],
  ['Repository created in 2026', '创建于 2026 年的仓库'],
  ['Top AI agent open-source projects (2026)', '热门 AI 智能体开源项目（2026）'],
  ['Load more repositories (AI agent)', '加载更多仓库（AI 智能体）'],
  ['December 2026', '2026年12月'],
  ['May 2026', '2026年5月'],
  ['May', '5月'],
  ['Dec 30, 2026', '2026年12月30日'],
  ['Dec 1, 2026', '2026年12月1日'],
  ['December 1st, 2026', '2026年12月1日'],
  ['Thursday, December 31st, 2026', '2026年12月31日（周四）'],
  ['Dec 30', '12月30日'],
  ['Nov 26 – Dec 31, 2026', '2026年11月26日至12月31日'],
  ['Dec 21 to 27, 2026', '2026年12月21日至27日'],
  ['Dec 21 – 27', '12月21日 – 27日'],
  ['Nov 30 – Dec 6', '11月30日 – 12月6日'],
  ['Dec 30, 11:30 PM UTC', '12月30日 23:30 UTC'],
  ['Dec 30, 12:05 AM UTC', '12月30日 00:05 UTC'],
  ['Dec 30, 12:05 PM UTC', '12月30日 12:05 UTC'],
  ['23rd, Dec 2026', '2026年12月23日'],
  ['This week (Dec 28 – Jan 3)', '本周（12月28日 – 1月3日）'],
  ['This month (December 2026)', '本月（2026年12月）'],
  ['Weekly rankings for this period have not been generated yet. Try a different week', '每周排名在该周期尚未生成，请尝试其他周'],
  ['No data for this month', '该月暂无数据'],
  ['No trending repositories for this language in the selected month. Try another month or pick a different language', '所选月份暂无该语言的趋势仓库，请选择其他月份或其他语言'],
  ['Multi-select: 4 of 483 options selected. Select languages', '多选：已选 4 / 共 483 项。选择语言'],
  ['Multi-select: 0 of 483 options selected. Select languages', '多选：已选 0 / 共 483 项。选择语言'],
  ['28 days ago', '28 天前'],
  ['over the past 36 days', '过去 36 天'],
  ['in 36 days', '近 36 天'],
  ['Top 25 in TypeScript', '前 25 名（TypeScript）'],
  ['Top 25 overall', '全站前 25 名'],
  ['#8 on the Trendshift daily list for TypeScript', '在 Trendshift 每日榜单中排名第 8（TypeScript）'],
  ['Weekly trending GitHub repositories | Trendshift', 'GitHub 每周趋势仓库 | Trendshift'],
  ['Topics | Trendshift', '话题 | Trendshift'],
  ['Sign in | Trendshift', '登录 | Trendshift'],
  ['wzc520pyfm/open-intelligent-ui — GitHub trending stats & insights | Trendshift', 'wzc520pyfm/open-intelligent-ui — GitHub 趋势数据与洞察 | Trendshift'],
  ['onedump (opens in new tab)', 'onedump（在新标签页打开）'],
  ['API docs (opens in new tab)', 'API 文档（在新标签页打开）'],
  ['Keep it under 200 characters, this one has 230', '请控制在 200 个字符以内，当前为 230 个字符'],
  ['“AI tools” is full — a folder holds up to 500 repositories', '“AI tools”已满——每个收藏夹最多存放 500 个仓库'],
  ['Saved to “AI tools” and 2 others', '已保存到“AI tools”和另外 2 个收藏夹'],
  ['Ranked in the Trendshift top 25 for the week, after ranking outside it the week before', '在这一周进入 Trendshift 前 25 名，且前一周期未入榜'],
  ['Listed on GitHub Trending on at least one day of the month', '这个月内至少有一天登上 GitHub Trending'],
  ['Published at least one release in the December 2026', '2026年12月内至少发布过一次版本'],
];
for (const [input, expected] of cases) {
  assert.equal(translateRaw(input, {}), expected, `Case failed: ${input}`);
}

// 4. 上下文消歧与多节点拼接
function mockEl(opts = {}) {
  const role = opts.role || null;
  return {
    tagName: opts.tag || 'span',
    parentElement: opts.parent || null,
    getAttribute(name) {
      if (name === 'role') return role;
      return opts.attrs && name in opts.attrs ? opts.attrs[name] : null;
    },
    closest(sel) {
      if (opts.topicCtx && sel.includes('a[href^="/topics/"]')) return {};
      if (opts.h1Ctx && sel.includes('h1')) return this;
      if (opts.radiogroup && sel.includes('[role="radiogroup"]')) return {};
      if (opts.rdp && sel.includes('rdp')) return {};
      if (opts.optionCtx && sel.includes('[role="option"]')) return {};
      if (role === 'radio' && sel.includes('[role="radio"]')) return this;
      if (role === 'option' && sel.includes('[role="option"]')) return this;
      return null;
    },
  };
}

// 语言名在普通位置保留英文，在话题链接内翻译话题词
assert.equal(translateRaw('Python', { el: mockEl(), isAttr: false }), 'Python');
assert.equal(translateRaw('AI agent', { el: mockEl({ topicCtx: true }), isAttr: false }), 'AI 智能体');
assert.equal(translateRaw('Game', { el: mockEl(), isAttr: false }), 'Game');
assert.equal(translateRaw('Game', { el: mockEl({ topicCtx: true }), isAttr: false }), '游戏');
assert.equal(translateRaw('AI agent', { el: mockEl({ tag: 'h1', h1Ctx: true }), isAttr: false }), 'AI 智能体');
assert.equal(translateRaw('Connections page', {}), '连接管理页面');
assert.equal(translateRaw('Python, not selected', { el: mockEl({ role: 'option' }), isAttr: true, attr: 'aria-label' }), 'Python，未选中');
assert.equal(translateRaw('Python, selected', { el: mockEl({ role: 'option' }), isAttr: true, attr: 'aria-label' }), 'Python，已选中');
assert.equal(translateRaw('Su', { el: mockEl({ tag: 'TH' }), isAttr: false }), '日');
assert.equal(translateRaw('Daily', { el: mockEl({ radiogroup: true }), isAttr: false }), '按日');
assert.equal(translateRaw('Monthly', { el: mockEl({ radiogroup: true }), isAttr: false }), '按月');
assert.equal(translateRaw('System', { el: mockEl({ role: 'radio' }), isAttr: false }), '跟随系统');
assert.equal(translateRaw('New', { el: mockEl({ role: 'status' }), parentText: 'New 2026' }), '创建于');
assert.equal(translateRaw('New', { el: mockEl(), parentText: 'Signal posts New' }), '新');
assert.equal(translateRaw('2026', { el: mockEl({ role: 'status' }), parentText: 'New 2026' }), '2026');
assert.equal(translateRaw('on', { el: mockEl(), parentText: 'Turn it on' }), 'on');
assert.equal(translateRaw('of', { el: mockEl(), parentText: '1 of 5' }), '/');

// 模拟一组兄弟文本节点按快照 parentText 翻译
function translateNodes(nodes, parentText, parentOpts = {}) {
  return nodes.map((n) => {
    if (!n.trim()) return n;
    return translateRaw(n, { el: mockEl(parentOpts), parentText });
  }).join('');
}

assert.equal(
  translateNodes(['First achieved ', 'on', '23rd, Dec 2026', 'for TypeScript'], 'First achieved on 23rd, Dec 2026 for TypeScript'),
  '首次达成于 2026年12月23日（TypeScript）'
);
assert.equal(
  translateNodes([" has trended on Trendshift's", ' ', 'daily', ' ', 'list'], "owner/repo has trended on Trendshift's daily list"),
  ' 登上了 Trendshift 每日 榜单'
);
assert.equal(
  translateNodes([' has been featured on GitHub Trending, first reaching', '#', '1', 'on', 'Oct 16, 2023'], "user has been featured on GitHub Trending, first reaching #1 on Oct 16, 2023"),
  ' 曾登上 GitHub Trending，首次上榜排名#1，日期：2023年10月16日'
);
assert.equal(
  translateNodes(['Featured on GitHub Trending', ' ', '135', ' ', 'times', ' ', 'of all days'], 'Featured on GitHub Trending 135 times of all days').trim(),
  '曾登上 GitHub Trending 135 次'
);
assert.equal(
  translateNodes(['3', ' ', 'topics'], '3 topics'),
  '3 个话题'
);
assert.equal(translateNodes(['New ', '2026'], 'New 2026'), '创建于 2026');

// 5. 二次翻译幂等（已翻译的中文不会再次被改动）
for (const [, expected] of cases) {
  assert.equal(translateRaw(expected, {}), expected, `Not idempotent: ${expected}`);
}
assert.equal(translateRaw('首次达成于 ', { parentText: '首次达成于 2026年12月23日' }), '首次达成于 ');
assert.equal(translateRaw('on', { parentText: '首次达成于 2026年12月23日' }), '');
assert.equal(translateRaw('daily', { parentText: 'owner 登上了 Trendshift 每日榜单' }), '每日');
assert.equal(translateRaw('daily', { parentText: 'daily', blockText: "owner/repo has trended on Trendshift's daily list" }), '每日');
assert.equal(translateRaw('Option ', { parentText: 'Option  1' }), '方案 ');
assert.equal(translateRaw('Step ', { parentText: 'Step  2' }), '步骤 ');

console.log(`All unit tests passed (${EXACT.size} exact entries, ${TOPICS.size} topics, ${cases.length} pattern/exact cases).`);

// 6. 详情弹窗与相对时间词条
const modalCases = [
  ['Repository Details', '仓库详情'],
  ['last commit', '最近提交'],
  ['last user commit', '最近人工提交'],
  ['created', '创建于'],
  ['about 9 hours ago', '约 9 小时前'],
  ['about 1 hour ago', '约 1 小时前'],
  ['about 1 minute ago', '约 1 分钟前'],
  ['less than a minute ago', '不到 1 分钟前'],
  ['about a year ago', '约 1 年前'],
  ['over 2 years ago', '超过 2 年前'],
  ['almost 3 months ago', '将近 3 个月前'],
  ['less than 5 minutes ago', '不到 5 分钟前'],
  ['last commit about 9 hours ago', '最近提交 约 9 小时前'],
  ['created about 10 hours ago', '创建于 约 10 小时前'],
  ['last user commit about 3 days ago', '最近人工提交 约 3 天前'],
];
for (const [input, expected] of modalCases) {
  assert.equal(translateRaw(input, {}), expected, `Modal case failed: ${input}`);
}

// 7. 引擎纯函数：Google gtx 解析与 LLM 解析、URL 归一化
assert.equal(
  parseGoogleGtx(JSON.stringify([[['像素艺术，', 'Pixel art'], ['具有动态光照。', 'With dynamic lighting.'], ['', null]], 'en'])),
  '像素艺术，具有动态光照。'
);
assert.throws(() => parseGoogleGtx('{"error":"bad"}'));
assert.throws(() => parseGoogleGtx('not json'));

assert.deepEqual([...parseLlmContent('["简介一", "简介二"]')], ['简介一', '简介二']);
assert.deepEqual([...parseLlmContent('```json\n["简介A", "简介B"]\n```')], ['简介A', '简介B']);
assert.deepEqual([...parseLlmContent('这里是结果：["简介X", "简介Y"] 以上')], ['简介X', '简介Y']);
assert.throws(() => parseLlmContent('没有数组'));

assert.equal(normalizeChatUrl('https://api.deepseek.com/v1/'), 'https://api.deepseek.com/v1/chat/completions');
assert.equal(normalizeChatUrl('https://api.example.com/v1/chat/completions'), 'https://api.example.com/v1/chat/completions');
assert.equal(normalizeChatUrl(''), '');

// 8. 简介文本过滤规则（跳过纯中文、URL、仓库名、过短文本）
assert.equal(shouldTranslateDesc('Pixel art, solved. With dynamic lighting.'), true);
assert.equal(shouldTranslateDesc('现代 Windows 任务管理器 · A modern task manager for Windows, built with Rust'), true);
assert.equal(shouldTranslateDesc('这是一个已经写好的中文项目简介，不需要再翻译。'), false);
assert.equal(shouldTranslateDesc('https://example.com/repo'), false);
assert.equal(shouldTranslateDesc('owner/repo'), false);
assert.equal(shouldTranslateDesc('ab'), false);

console.log('Engine & modal tests all passed.');

// 9. 错误详情提取与分类展示（不泄露密钥）
assert.equal(descFormatHttpError(401, '{"error":{"message":"Invalid API key"}}'), 'HTTP 401: Invalid API key');
assert.ok(descFormatHttpError(502, '<html>Bad Gateway</html>').includes('HTTP 502'));

const connectErr = descExtractTransportError({ exception: 'Refused to connect to "http://127.0.0.1:3425/v1/chat/completions": This domain is not a part of the @connect list' });
assert.ok(connectErr.includes('not a part of the @connect list'));
assert.ok(formatDescErrorInfo(connectErr).short.includes('跨域权限未允许'));
assert.ok(formatDescErrorInfo(descFormatHttpError(401, '{"error":{"message":"bad key"}}')).short.includes('401'));
assert.ok(formatDescErrorInfo(descFormatHttpError(404, '')).short.includes('404'));
assert.ok(formatDescErrorInfo('request timeout').short.includes('超时'));
assert.ok(!descFormatHttpError(401, '{"error":{"message":"bad token sk-abcdefghijkl123456"}}').includes('sk-abcdefghijkl123456'));
assert.ok(!formatDescErrorInfo('Authorization: Bearer sk-supersecret123456789').detail.includes('sk-supersecret123456789'));

// 确认头部不再固定声明 @connect（避免严格白名单拦截用户自定义网关）
assert.equal(/^\/\/ @connect\b/m.test(source), false, 'Script must not pin @connect whitelist');
assert.ok(source.includes('// @grant        GM_xmlhttpRequest'));

console.log('Error formatting & @connect header checks passed.');

// 10. 思考开关请求参数格式
const onParams = JSON.parse(JSON.stringify(descThinkingParams(true)));
const offParams = JSON.parse(JSON.stringify(descThinkingParams(false)));
assert.deepEqual(onParams, { thinking: { type: 'enabled' } });
assert.deepEqual(offParams, { thinking: { type: 'disabled' }, chat_template_kwargs: { enable_thinking: false } });
console.log('Thinking params tests passed.');
