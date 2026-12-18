// YouTube Playables 每周周报汇总分析看板 — 结构化周度数据集
// 周期: 2026-12-07 ~ 2026-12-13 (W50 · 最新)
// 已从 https://playables-0920.app.workbuddy.host 实时同步全量 6 页数据与 132 张竖版封面

window.WEEKLY_REPORT_DATA = {
  meta: {
    weekLabel: "2026 W50 · 12-07 ~ 12-13",
    period: "2026-12-07（周一）— 2026-12-13（周日）",
    generatedAt: "2026-12-14",
    dataNotes: "全量 6 份报告均已同步至 W50 (12-07 ~ 12-13)；我方 18 款业务明细已于 12-16 补抓完整 7 天后台 DAU/时长/崩溃率（含 3 款最新上线新游）。",
    sourceUrl: "https://playables-0920.app.workbuddy.host/?sharecode=NF2FYGKEIF",
    historyArchives: [
      { category: "Playables 周报", count: 5, latest: "2026-12-14", dates: ["2026-12-14", "2026-11-30", "2026-11-29", "2026-11-23", "2026-11-16"] },
      { category: "竞品发行每周追踪", count: 2, latest: "2026-11-30", dates: ["2026-11-30", "2026-11-23"] },
      { category: "每周TOP10后效", count: 5, latest: "2026-12-14", dates: ["2026-12-14", "2026-12-06", "2026-12-02", "2026-11-29", "2026-11-24"] },
      { category: "上架(Listing)看板", count: 4, latest: "2026-12-14", dates: ["2026-12-14", "2026-12-07", "2026-12-06", "2026-12-02"] },
      { category: "平台新热游选品", count: 3, latest: "2026-12-14", dates: ["2026-12-14", "2026-12-06", "2026-12-02"] }
    ]
  },

  // 1. 跨报告核心 KPI 汇总 (W50: 2026-12-14)
  executiveKpis: [
    {
      id: "newPlays",
      label: "我方本周新增游玩 (7天后台)",
      value: "95.9万",
      raw: 959359,
      delta: "18款全出数",
      deltaType: "up",
      sub: "全系累计 488.9万 · 周时长 5.04万h",
      source: "Playables 后台 12-16",
      tab: "portfolio"
    },
    {
      id: "liveGames",
      label: "账户日均 DAU (7天)",
      value: "116,304",
      raw: 116304,
      delta: "▼22.8% 环比",
      deltaType: "warn",
      sub: "12-11 峰值 137,759 · 18款在架",
      source: "Playables 后台 12-16",
      tab: "portfolio"
    },
    {
      id: "topGrowth",
      label: "新游时长王 (+1拍击)",
      value: "10.33 分钟",
      raw: 10.33,
      delta: "崩溃仅 0.86%",
      deltaType: "up",
      sub: "+1肌肉碾墙 8.53m (+136%) · 土耳其 +129%",
      source: "Playables 后台 12-16",
      tab: "portfolio"
    },
    {
      id: "listing",
      label: "上架管线 (Listing)",
      value: "18 在架 / 8 审",
      delta: "1款超预计日",
      deltaType: "warn",
      sub: "4首版 + 4更新 · Coffee Bar已重提",
      source: "上架看板 12-14",
      tab: "listing"
    },
    {
      id: "hiddenGems",
      label: "榜外真金 (截至12-14)",
      value: "64 款",
      delta: "合计 1.15亿",
      deltaType: "warn",
      sub: "TOP10 仍在架 53/60 (下架12%)",
      source: "TOP10 后效",
      tab: "top10"
    },
    {
      id: "sourcing",
      label: "新热游选品 (Playables优选)",
      value: "10 强适配标的",
      delta: "4 P0 · CG+Roblox",
      deltaType: "up",
      sub: "对标64款榜外真金 · 均未进Playables",
      source: "新热游选品",
      tab: "sourcing"
    }
  ],

  // 跨报告核心结论与预警 (W50)
  executiveHighlights: {
    wins: [
      {
        title: "全系累计突破 483.5 万，牛排馆单款冲至 185 万",
        detail: "《主厨请——牛排馆》本周再增 59.0 万（+25.5% 环比，占全系 61.9%），稳居核心增长引擎。",
        tag: "主力稳健"
      },
      {
        title: "第二梯队集体起量：+1 肌肉 (+236%) 与城市要塞 (+192%)",
        detail: "《+1 肌肉，可碾碎墙壁》本周新增 4.1 万（+235.7%）成功兑现 D9–D14 第二波窗口；《城市要塞》+192.3%，《土耳其厨房》+96.7% 破 10 万。",
        tag: "梯队接棒"
      },
      {
        title: "本周 3 款新游一次过审上线，已连续 12 天零驳回",
        detail: "Copperline Rally (12/08, 1.4万)、Obby: Puffy Keycaps (12/09, 1.0万)、+1 Muscle Power Slap (12/10, 1.0万) 净审仅 10–11 天；11/21 后提审 5 款全一次过。",
        tag: "审核提速"
      },
      {
        title: "Coffee Bar 已于 12/11 完成整改重提",
        detail: "12/11 单日提交 3 个 Chef Please 版本（Coffee Bar 重提 + Pizza v2 + Turkish v2），预计 12/21–12/22 过审。",
        tag: "阻断解除"
      }
    ],
    risks: [
      {
        title: "Drop 100 Floors 已越过预计过审日 (12/13)",
        detail: "12/02 提审至今已等 12 天，距 14 天慢线仅剩 2 天，是本期审核队列唯一超期项，需重点盯防。",
        severity: "high",
        tag: "审核预警"
      },
      {
        title: "披萨角 (-28.6%) 与追逐大亨 (-20.0%) 环比回落",
        detail: "《厨师请——披萨角》本周新增 10.0 万（上周 14.0 万），《物理球》续跌 -33.3%，《突袭战》《阁楼主》本周零新增。",
        severity: "medium",
        tag: "老游衰减"
      },
      {
        title: "「榜外真金」激增至 64 款（合计 1.15 亿）",
        detail: "较上周 44 款（6,636 万）大幅扩容，ASMR清洁大师已冲至 607 万（×202 倍），快去厕所 556 万（日均 25 万/天），头部竞品起量速度极快。",
        severity: "medium",
        tag: "竞争加速"
      },
      {
        title: "头部集中度仍在 61.9%（牛排馆单款占比）",
        detail: "牛排馆 v2 广告修复版预计今天 (12/14) 过审，需确保更新平稳承接流量，同时加快 3 款刚上线新游的第二波爬坡。",
        severity: "medium",
        tag: "结构集中"
      }
    ]
  },

  // 下周跨团队待办动作 (W50 P0-P2)
  actionItems: [
    { id: "w50-a1", priority: "P0", owner: "发行/QA", title: "盯防 Drop 100 Floors（已等 12 天越过预计日），做好 14 天慢线兜底", source: "上架看板 12-14", status: "todo" },
    { id: "w50-a2", priority: "P0", owner: "研发/运营", title: "承接今日 (12/14) 预计过审的牛排馆 v2（广告修复）与 +1 肌肉 v2（Bug修复）", source: "上架看板 12-14", status: "todo" },
    { id: "w50-a3", priority: "P0", owner: "选品/研发", title: "立刻评估本期 P0 标的 Idle Lava King (CG ★9.4, 161票, 纯 HTML5 +1增量)", source: "新热游选品 12-14", status: "todo" },
    { id: "w50-a4", priority: "P1", owner: "选品", title: "跟进 3 款 P1 纯 HTML5 标的：Wall Puncher / Airport Tycoon / Rollworks", source: "新热游选品 12-14", status: "todo" },
    { id: "w50-a5", priority: "P1", owner: "数据/发行", title: "追踪本周 3 款新游（Copperline Rally / Power Slap / Puffy Keycaps）D9–D14 窗口", source: "Playables 周报", status: "todo" },
    { id: "w50-a6", priority: "P1", owner: "发行", title: "跟进 12/11 提审的 3 个 Chef 系列版本（Coffee Bar 重提 / Pizza v2 / Turkish v2）", source: "上架看板 12-14", status: "todo" },
    { id: "w50-a7", priority: "P2", owner: "数据", title: "补充核查本期全站 TOP 10 跨平台同款（目前 10 款均为「待核」）", source: "新游追踪 12-14", status: "todo" },
    { id: "w50-a8", priority: "P2", owner: "产品", title: "复盘《+1 肌肉》(+236%) 与《城市要塞》(+192%) 起量因子，复制到后续立项", source: "Playables 周报", status: "todo" }
  ],

  // 2. 我方业务周报 (W50 完整 7 天后台 12-07 ~ 12-13 + 3 款新游 12-16 实时后台补抓)
  portfolio: {
    dailyDau: [
      { date: "12-07", label: "周一", dau: 119575 },
      { date: "12-08", label: "周二", dau: 106081 },
      { date: "12-09", label: "周三", dau: 122621 },
      { date: "12-10", label: "周四", dau: 85284 },
      { date: "12-11", label: "周五 (峰值)", dau: 137759 },
      { date: "12-12", label: "周六", dau: 135274 },
      { date: "12-13", label: "周日", dau: 107531 }
    ],
    games: [
      { name: "主厨请——牛排馆", en: "Chef Please - Steak House", launch: "11-16", totalPlays: 1871955, weeklyNew: 587255, wowPct: -17.2, sharePct: 61.2, avgDau: 74637, peakDau: 87015, peakDate: "12-12", hours: 30916, avgMin: 4.99, sessions: 1.12, crashRate: 1.63, tag: "核心主力" },
      { name: "厨师请——披萨角", en: "Chef Please - Pizza Corner", launch: "11-18", totalPlays: 390653, weeklyNew: 99654, wowPct: -55.6, sharePct: 10.4, avgDau: 12576, peakDau: 17694, peakDate: "12-09", hours: 4625, avgMin: 4.57, sessions: 1.13, crashRate: 1.28, tag: "回落关注" },
      { name: "请主厨——土耳其厨房", en: "Chef Please - Turkish Kitchen", launch: "11-27", totalPlays: 118029, weeklyNew: 75337, wowPct: 129.4, sharePct: 7.9, avgDau: 9524, peakDau: 17963, peakDate: "12-12", hours: 2824, avgMin: 4.54, sessions: 1.13, crashRate: 1.79, tag: "爆发增长" },
      { name: "+1 肌肉，可碾碎墙壁", en: "+1 Muscle to Crush Walls", launch: "12-01", totalPlays: 59843, weeklyNew: 42052, wowPct: 136.4, sharePct: 4.4, avgDau: 5181, peakDau: 7518, peakDate: "12-13", hours: 3366, avgMin: 8.53, sessions: 1.16, crashRate: 2.14, tag: "爆发/高时长" },
      { name: "城市要塞", en: "City Fortress", launch: "11-24", totalPlays: 68176, weeklyNew: 37975, wowPct: 84.6, sharePct: 4.0, avgDau: 4267, peakDau: 12641, peakDate: "12-08", hours: 2831, avgMin: 6.39, sessions: 1.27, crashRate: 6.04, tag: "爆发/高崩溃" },
      { name: "追逐大亨", en: "Chase Tycoon", launch: "09-16", totalPlays: 532193, weeklyNew: 32193, wowPct: -63.9, sharePct: 3.4, avgDau: 4211, peakDau: 6487, peakDate: "12-12", hours: 892, avgMin: 2.75, sessions: 1.09, crashRate: 1.11, tag: "回落关注" },
      { name: "弹跳推动器", en: "Bounce Pusher", launch: "10-15", totalPlays: 527997, weeklyNew: 27997, wowPct: -10.0, sharePct: 2.9, avgDau: 3513, peakDau: 5086, peakDate: "12-09", hours: 1575, avgMin: 5.32, sessions: 1.14, crashRate: 1.25, tag: "稳态" },
      { name: "Copperline Rally", en: "Copperline Rally", launch: "12-08", totalPlays: 20041, weeklyNew: 15470, wowPct: null, sharePct: 1.6, avgDau: 1940, peakDau: 5826, peakDate: "12-08", hours: 694, avgMin: 4.30, sessions: 1.14, crashRate: 1.22, tag: "本周新游" },
      { name: "物理球", en: "Physics Ball", launch: "08-22", totalPlays: 974194, weeklyNew: 14194, wowPct: -63.7, sharePct: 1.5, avgDau: 1702, peakDau: 4546, peakDate: "12-11", hours: 884, avgMin: 4.84, sessions: 1.19, crashRate: 1.16, tag: "下滑预警" },
      { name: "+1 Muscle Power Slap", en: "+1 Muscle Power Slap", launch: "12-10", totalPlays: 13568, weeklyNew: 11397, wowPct: null, sharePct: 1.2, avgDau: 2353, peakDau: 3353, peakDate: "12-10", hours: 1037, avgMin: 10.33, sessions: 1.21, crashRate: 0.86, tag: "本周新游" },
      { name: "Obby: Puffy Keycaps", en: "Obby: Puffy Keycaps", launch: "12-09", totalPlays: 11872, weeklyNew: 10201, wowPct: null, sharePct: 1.1, avgDau: 1500, peakDau: 4626, peakDate: "12-09", hours: 472, avgMin: 3.33, sessions: 1.13, crashRate: 1.34, tag: "本周新游" },
      { name: "阁楼主", en: "Loft Master", launch: "10-21", totalPlays: 162449, weeklyNew: 2449, wowPct: -30.7, sharePct: 0.3, avgDau: 309, peakDau: 389, peakDate: "12-11", hours: 113, avgMin: 4.48, sessions: 1.13, crashRate: 4.15, tag: "高崩溃" },
      { name: "突袭战", en: "Raid Battle", launch: "10-21", totalPlays: 111369, weeklyNew: 1369, wowPct: -90.2, sharePct: 0.1, avgDau: 161, peakDau: 228, peakDate: "12-07", hours: 86, avgMin: 6.01, sessions: 1.21, crashRate: 2.07, tag: "下滑预警" },
      { name: "我的鱼", en: "My Fish", launch: "11-10", totalPlays: 7849, weeklyNew: 556, wowPct: -23.3, sharePct: 0.1, avgDau: 68, peakDau: 86, peakDate: "12-12", hours: 32, avgMin: 5.92, sessions: 1.17, crashRate: 3.74, tag: "高崩溃" },
      { name: "黏糊糊大餐：黏液盛宴", en: "Goo Gobble: Slime Feast", launch: "12-04", totalPlays: 6139, weeklyNew: 543, wowPct: -90.3, sharePct: 0.1, avgDau: 69, peakDau: 113, peakDate: "12-07", hours: 24, avgMin: 3.77, sessions: 1.12, crashRate: 1.21, tag: "下滑预警" },
      { name: "喷气农场大亨", en: "Jet Farm Tycoon", launch: "11-26", totalPlays: 6427, weeklyNew: 345, wowPct: -45.8, sharePct: 0.0, avgDau: 46, peakDau: 69, peakDate: "12-07", hours: 6, avgMin: 1.36, sessions: 1.06, crashRate: 2.30, tag: "长尾" },
      { name: "泡泡链接：数字合并", en: "Bubble Link: Number Merge", launch: "12-03", totalPlays: 2155, weeklyNew: 256, wowPct: -86.5, sharePct: 0.0, avgDau: 22, peakDau: 31, peakDate: "12-09", hours: 16, avgMin: 7.94, sessions: 1.68, crashRate: 0.29, tag: "高时长/长尾" },
      { name: "电路工匠：拼图", en: "Circuit Craftsman: Puzzle", launch: "11-09", totalPlays: 3829, weeklyNew: 116, wowPct: -27.5, sharePct: 0.0, avgDau: 16, peakDau: 25, peakDate: "12-13", hours: 3, avgMin: 2.75, sessions: 1.02, crashRate: 1.30, tag: "长尾" }
    ],
    chefSeries: [
      { name: "牛排馆 (11-16)", d1: 3758, trough: 352, troughDay: "D3", peak: 223940, peakDay: "D12", multiplier: "25.6x", postWindowRetain: "46%", last3Avg: 93115 },
      { name: "披萨角 (11-18)", d1: 2339, trough: 115, troughDay: "D4", peak: 51289, peakDay: "D14", multiplier: "4.5x", postWindowRetain: "41%", last3Avg: 21034 },
      { name: "土耳其厨房 (11-27)", d1: 2791, trough: 299, troughDay: "D4", peak: 9595, peakDay: "D9", multiplier: "9.7x", postWindowRetain: "已破10万", last3Avg: 7023 }
    ],
    mechanismInsights: {
      verified: [
        "三段式起量持续验证：《+1 肌肉，可碾碎墙壁》(12-01上线) 在 W50 爆发 +235.7%，精准命中 D9–D14 第二波窗口。",
        "同 IP 系列化有效提前第二波：土耳其厨房 W50 再增 +96.7%，累计突破 10.0 万。",
        "决定长期量级的是窗口后留存：牛排馆站稳 185 万且本周再增 59 万 (+25.5%)。",
        "小基数公开快照按万位取整，W50 后台 DAU/崩溃率暂沿用 W49 参考口径。"
      ],
      refuted: [
        "「长窗口 = 平台持续加码」被推翻：《追逐大亨》此前高增长系外部导量驱动，本周回落 -20.0%。",
        "崩溃率/人均时长不决定平台是否给量，只决定拿到量后掉得多快。"
      ]
    }
  },

  // 3. 竞品追踪与大盘 (大盘已更新至 2026-12-14；竞品追踪暂沿用 W49)
  marketAndCompetitors: {
    marketSnapshot: {
      totalGames: 2882,
      newGamesSinceAug22: 1548,
      weeklyAdded: 77,
      weeklyRemoved: 5,
      allTimeTop: { name: "Build a Queen", plays: "1.10亿", genre: "竞速" },
      newTop: { name: "迷你放松游戏 - 弹出", plays: "6,132万", genre: "模拟" }
    },
    weeklyGenreDistribution: [
      { genre: "模拟", count: 30, pct: 39.0 },
      { genre: "街机", count: 17, pct: 22.1 },
      { genre: "动作", count: 15, pct: 19.5 },
      { genre: "竞速", count: 7, pct: 9.1 },
      { genre: "益智", count: 7, pct: 9.1 },
      { genre: "体育", count: 1, pct: 1.3 }
    ],
    summaryKpis: {
      activeChannels: 14,
      totalShorts: 90,
      totalShortsViews: "27.7万",
      poolLiveGames: 1085,
      poolWeeklyAdded: 37
    },
    publishers: [
      { name: "Playgama", isUs: false, shorts: 14, shortsLabel: "14", views: 187000, maxView: 40000, liveGames: 180, weeklyNew: 9, latestShort: "12-13 21:00", bestShortTitle: "W50 最高 4.0万" },
      { name: "FutureBright (我们)", isUs: true, shorts: 14, shortsLabel: "14", views: 44000, maxView: 39000, liveGames: 18, weeklyNew: 3, latestShort: "12-13 08:45", bestShortTitle: "W50 Shorts 4.4万 · 上架台账核实本周上新 3 款 (12/08–12/10)" },
      { name: "Mediacube", isUs: false, shorts: 12, shortsLabel: "12", views: 10000, maxView: 1637, liveGames: 127, weeklyNew: 21, latestShort: "12-13 22:00", bestShortTitle: "W50 狂上 +21 款新游" },
      { name: "MC Play", isUs: false, shorts: 12, shortsLabel: "12", views: 10000, maxView: 1364, liveGames: 123, weeklyNew: 0, latestShort: "12-13 22:00", bestShortTitle: "高频切片日更" },
      { name: "Supercent Inc.", isUs: false, shorts: 3, shortsLabel: "3", views: 9896, maxView: 4539, liveGames: 18, weeklyNew: 0, latestShort: "12-11 19:30", bestShortTitle: "单条最高 4,539" },
      { name: "SOFTGAMES", isUs: false, shorts: 10, shortsLabel: "10", views: 5889, maxView: 1729, liveGames: 24, weeklyNew: 0, latestShort: "12-12 22:00", bestShortTitle: "本周 10 条" },
      { name: "Uk4dee Games Ltd", isUs: false, shorts: 8, shortsLabel: "8", views: 4259, maxView: 1596, liveGames: 55, weeklyNew: 0, latestShort: "12-12 01:35", bestShortTitle: "本周 8 条" },
      { name: "Cloudz.fun", isUs: false, shorts: 6, shortsLabel: "6", views: 2260, maxView: 865, liveGames: 63, weeklyNew: 0, latestShort: "12-10 20:28", bestShortTitle: "本周 6 条" },
      { name: "CGDealers Ltd", isUs: false, shorts: 7, shortsLabel: "7", views: 1769, maxView: 569, liveGames: 82, weeklyNew: 0, latestShort: "12-13 00:00", bestShortTitle: "本周 7 条" },
      { name: "Oops Arcade", isUs: false, shorts: 3, shortsLabel: "3", views: 1039, maxView: 507, liveGames: 13, weeklyNew: 0, latestShort: "12-13", bestShortTitle: "公共库 0 · 货架另有 3 款带新徽章未进公共库(日期待核)" },
      { name: "Yes2Games", isUs: false, shorts: 1, shortsLabel: "1", views: 401, maxView: 401, liveGames: 0, weeklyNew: 1, latestShort: "12-13", bestShortTitle: "新游 +1 (重型火车模拟器 60万)" },
      { name: "Bazooka Limited", isUs: false, shorts: 0, shortsLabel: "0 (纯Playables)", views: 0, maxView: 0, liveGames: 72, weeklyNew: 1, latestShort: "—", bestShortTitle: "无 Shorts 频道 · 公共库 +1 (我是囚徒) · 货架另有 3 款日期待核" },
      { name: "TapFire", isUs: false, shorts: 0, shortsLabel: "0 (无频道)", views: 0, maxView: 0, liveGames: 3, weeklyNew: 1, latestShort: "—", bestShortTitle: "无 Shorts 频道" },
      { name: "Voodoo", isUs: false, shorts: 0, shortsLabel: "0", views: 0, maxView: 0, liveGames: 0, weeklyNew: 1, latestShort: "—", bestShortTitle: "新游 +1" }
    ],
    newWatchlistPool: [
      { name: "Supercent Inc.", inLib: 19, live: 18, topGame: "Snake Clash! (1.10亿)", style: "街机15 + 模拟3 · 超级爆款型" },
      { name: "Bravestars Games", inLib: 9, live: 6, topGame: "Hair Salon: Beauty Salon (1,663万)", style: "美容模拟垂直深耕" },
      { name: "TapFire", inLib: 3, live: 3, topGame: "Chameleon Hide and Seek (138万)", style: "小而精 100% 在架" },
      { name: "CozyGames", inLib: 9, live: 2, topGame: "Bubble Pop... (130万)", style: "高淘汰率（7款已下架）" },
      { name: "Triz", inLib: 8, live: 3, topGame: "空岛生存 (115万)", style: "快铺快筛型" }
    ],
    weeklyNewGamesHighlight: [
      { name: "真难吃", publisher: "Mediacube", plays: "81万", isUs: false },
      { name: "Obby：攀爬和滑行", publisher: "Mediacube", plays: "74万", isUs: false },
      { name: "Zoo Dentist", publisher: "Playgama", plays: "63万", isUs: false },
      { name: "重型：火车模拟器 Nusantara", publisher: "Yes2 Games", plays: "60万", isUs: false },
      { name: "Copperline Rally", publisher: "FutureBright (我们)", plays: "1.4万", isUs: true }
    ]
  },

  // 4. 每周 TOP10 后效与榜外真金 (截至 2026-12-14)
  top10Tracker: {
    kpis: {
      totalEntered: 60,
      stillLive: 53,
      removalRate: "12%",
      maxGrowthGame: "ASMR清洁大师 (+604万)",
      maxDailySpeedGame: "快去厕所！ (25.0万/天 · x79)",
      hiddenGemsCount: 64,
      hiddenGemsTotalPlays: "1.15亿",
      top10CoveragePct: 31,
      top10CoveredOver500k: 28,
      totalOver500k: 92
    },
    longWindowTop: [
      { rank: 1, name: "快去厕所！", publisher: "BAZOOKA LIMITED", genre: "益智", week: "11-22", initial: 7.0, current: 556, delta: 549, mult: 79.4, days: 22, dailyAvg: 25.0, siteRank: "#229", status: "在架", isUs: false },
      { rank: 2, name: "Hatch & Rush", publisher: "Store Rider", genre: "动作", week: "11-22", initial: 38.0, current: 542, delta: 504, mult: 14.3, days: 22, dailyAvg: 22.9, siteRank: "#233", status: "在架", isUs: false },
      { rank: 3, name: "ASMR清洁大师", publisher: "BAZOOKA LIMITED", genre: "模拟", week: "11-15", initial: 3.0, current: 607, delta: 604, mult: 202.3, days: 29, dailyAvg: 20.8, siteRank: "#219", status: "在架", isUs: false },
      { rank: 4, name: "美发化妆师沙龙", publisher: "Mediacube", genre: "模拟", week: "11-15", initial: 3.0, current: 498, delta: 495, mult: 166.0, days: 29, dailyAvg: 17.1, siteRank: "#247", status: "在架", isUs: false },
      { rank: 5, name: "阳光湾英雄", publisher: "Playgama", genre: "动作", week: "11-22", initial: 10.0, current: 336, delta: 326, mult: 33.6, days: 22, dailyAvg: 14.8, siteRank: "#316", status: "在架", isUs: false },
      { rank: 6, name: "扭臀舞比赛", publisher: "Mediacube", genre: "动作", week: "11-22", initial: 9.0, current: 309, delta: 300, mult: 34.3, days: 22, dailyAvg: 13.6, siteRank: "#330", status: "在架", isUs: false },
      { rank: 7, name: "TNT 沙盒", publisher: "Mediacube", genre: "街机", week: "11-01", initial: 3.0, current: 498, delta: 495, mult: 166.0, days: 43, dailyAvg: 11.5, siteRank: "#246", status: "在架", isUs: false }
    ],
    observations: [
      "截至 12-14，榜外真金已从 44 款激增至 64 款（合计 1.15 亿游玩），说明单靠周 TOP10 会漏掉近 7 成真正跑出来的爆款。",
      "ASMR清洁大师累计增量突破 604 万（×202.3 倍），美发化妆师沙龙与 TNT 沙盒双双逼近 500 万（×166 倍），全部是从榜尾 3 万起步。",
      "进榜 60 款中仍在架 53 款（下架率降至 12%，部分此前下架款如扭臀舞比赛已恢复在架并冲至 309 万）。",
      "模拟与动作/街机仍是绝对主战场，BAZOOKA LIMITED、Mediacube、Playgama 持续领跑长尾增速。"
    ]
  },

  // 5. 上架(Listing)看板 (2026/12/14)
  listing: {
    asOf: "2026/12/14",
    totalGames: 22,
    totalVersions: 41,
    liveCount: 18,
    inReviewCount: 8,
    inReviewGames: 8,
    rejectedPendingCount: 0,
    medianFirstReview: 11,
    medianUpdateReview: 10,
    slowLineDays: 14,
    queue: [
      { game: "Drop 100 Floors", version: "v1 首版", purpose: "变现", submitted: "12/02", waited: 12, eta: "12/13 已过预计日", status: "已达中位", bucket: "本周重点盯防" },
      { game: "+1 Muscle to Crush Walls", version: "v2 更新", purpose: "Bug修复", submitted: "12/04", waited: 10, eta: "12/14 今天", status: "已达中位", bucket: "本周 (12/14–12/20)" },
      { game: "Chef Please — Steak House", version: "v2 更新", purpose: "广告修复", submitted: "12/04", waited: 10, eta: "12/14 今天", status: "已达中位", bucket: "本周 (12/14–12/20)" },
      { game: "Mow the Isles", version: "v1 首版", purpose: "游戏跳转+变现", submitted: "12/04", waited: 10, eta: "12/15", status: "即将过审", bucket: "本周 (12/14–12/20)" },
      { game: "Skyline Siege: Zombie Horde", version: "v1 首版", purpose: "游戏跳转test1+变现", submitted: "12/10", waited: 4, eta: "12/21", status: "正常排队", bucket: "下周 (12/21–12/27)" },
      { game: "Chef Please — Coffee Bar", version: "v1 首版 (重提)", purpose: "test3 YouTube+广告图", submitted: "10/17→12/11", waited: 3, eta: "12/22", status: "正常排队", bucket: "下周 (12/21–12/27)" },
      { game: "Chef Please — Pizza Corner", version: "v2 更新", purpose: "test6 icon+广告图", submitted: "12/11", waited: 3, eta: "12/21", status: "正常排队", bucket: "下周 (12/21–12/27)" },
      { game: "Chef Please — Turkish Kitchen", version: "v2 更新", purpose: "test7 gif+广告图", submitted: "12/11", waited: 3, eta: "12/21", status: "正常排队", bucket: "下周 (12/21–12/27)" }
    ],
    recentLaunches: [
      { game: "Copperline Rally", date: "12/08", netDays: 11 },
      { game: "Obby: Puffy Keycaps", date: "12/09", netDays: 10 },
      { game: "+1 Muscle Power Slap", date: "12/10", netDays: 10 }
    ],
    keyTakeaways: [
      "零新增驳回已连续 12 天！11/21 后提审的 5 款新游（Muscle、Bubble、Copperline、Power Slap、Obby）全部一次过审。",
      "在审队列结构转为「4 首版 + 4 更新」，12/11 单日提交 3 个 Chef Please 版本（含 Coffee Bar 整改重提）。",
      "Drop 100 Floors 12/02 提审已等 12 天越过预计日 12/13，距 14 天慢线仅剩 2 天，为本期唯一超期项。"
    ]
  },

  // 6. 平台新热游选品 (2026-12-14 · 按「起量快 & 榜外真金」Playables 适配度重排)
  sourcing: {
    scanDate: "2026-12-14",
    totalScanned: 199,
    cgCount: 70,
    pokiCount: 129,
    alreadyInPlayables: 2,
    untapped: 197,
    deepDived: 26,
    tracks: [
      { num: "01", title: "模拟经营 · 清洁/美容/修车/诊所", ref: "榜外真金 32 款占 50%｜对标：梦幻蛋糕 823万(24.2万/天)、水疗沙龙 778万、犯罪现场ASMR(29.7万/天)、光亮车库 375万(20.8万/天)", color: "blue" },
      { num: "02", title: "+1 增量 / 点击器 / Obby 爬高", ref: "全站日均增速第一｜对标：障碍赛+1速度 909万(35.0万/天)、+1翅膀逃脱 279万、我方+1肌肉碾墙(+105%, 人均8.4m)", color: "violet" },
      { num: "03", title: "物理破坏 / 汽车碰撞 / 解压切割", ref: "长尾倍数王 ×166~202倍｜对标：ASMR清洁 607万(×202)、TNT沙盒 498万(×166)、汽车碰撞 727万、快去厕所 556万(25万/天)", color: "amber" },
      { num: "04", title: "轻度益智 / 脑洞解压（黑马）", ref: "零语言门槛高留存｜对标：疯狂大脑 344万(18.1万/天)、Dig to Dog 286万、小游戏清洁ASMR 227万", color: "green" }
    ],
    avoidList: [
      { type: "多人 / .io 联机类", example: "Gelly.io / kingsclash.io / Windlings / Ramp Car Chase", reason: "Playables 缺乏强联机社交场景，且冷启动留存差，直接排除" },
      { type: "Unity 6 重资产 / 3D 射击", example: "CQB: Engagement Warfare / Final Barricade", reason: "包体大、加载慢、移植成本高，不符合 Playables 秒开体验" },
      { type: "中重度肉鸽 / 长局策略", example: "Runebound Depths / Kingdom War: TD", reason: "违背 3–8 分钟短会话心智，次留与完播率低" }
    ],
    featuredPicks: [
      { priority: "P0", fitScore: 95, name: "obby but you shrink every stage", platform: "Roblox", rating: "1.9万在线", votes: "1,773万访", engine: "Roblox原型(自研)", fit: "自研改编 · 竖/横屏", track: "Obby / 强视觉钩子", benchmark: "Playables 全站 1,349 款中「0 款」缩小题材！对标 Obby 攀爬滑行 (165万, 日均27万)", reason: "Roblox 当前 18,993 人实时在线、累计 1,773 万访问（今日刚更新）！「每过一关角色越变越小」自带极强 Shorts 前 3 秒反差钩子与 Obby 闯关爽感，Playables 尚属空白，强烈建议作为 P0 自研原型立项抢位。" },
      { priority: "P0", fitScore: 97, name: "Airport Tycoon", platform: "CrazyGames", rating: "★ 9.0", votes: 498, engine: "HTML5", fit: "横竖屏双适配", track: "模拟经营/大亨", benchmark: "对标榜外真金 32 款模拟大盘 (梦幻蛋糕 823万 / 我方牛排馆 185万)", reason: "9.0 分 / 498 票高口碑验证，模拟经营+放置循环正中「榜外真金」占比 50% 的第一大品类；纯 HTML5 双屏全适配，抢跑优先级最高。" },
      { priority: "P0", fitScore: 96, name: "Idle Lava King", platform: "CrazyGames", rating: "★ 9.4", votes: 161, engine: "HTML5", fit: "横竖屏双适配", track: "+1增量/点击", benchmark: "对标全站最快赛道：障碍赛+1速度 (日均 35.0万/天)", reason: "9.4 分本批最高口碑，Clicker + Incremental + Idle 数值爽感极强；纯 HTML5 横竖屏全适配，4–8 周内极易被 Playgama/Mediacube 搬走。" },
      { priority: "P0", fitScore: 93, name: "Slicely Done!", platform: "CrazyGames", rating: "★ 8.6", votes: 347, engine: "HTML5", fit: "原生竖屏 Portrait", track: "物理切割/ASMR解压", benchmark: "对标 ASMR清洁大师 (607万, ×202倍) / 犯罪现场ASMR (29.7万/天)", reason: "原报告漏掉的宝藏！原生竖屏 HTML5 + 物理切割解压（Relaxing·Physics·Puzzle），347 票验证，零语言门槛，天然契合 Playables 竖屏单指与 Shorts 前 3 秒钩子。" },
      { priority: "P1", fitScore: 91, name: "Deadly Drive", platform: "CrazyGames", rating: "★ 9.2", votes: 316, engine: "HTML5", fit: "横屏 Landscape", track: "物理汽车破坏", benchmark: "对标汽车碰撞沙盒 (727万) / TNT沙盒 (498万, ×166倍)", reason: "9.2 超高分 / 316 票，纯 HTML5 物理驾驶破坏题材；碰撞/飞车反馈在 Playables 与 Shorts 上极易起量。" },
      { priority: "P1", fitScore: 90, name: "Junk To Jackpot: Car Dealer Sim", platform: "CrazyGames", rating: "★ 9.0", votes: 252, engine: "HTML5", fit: "横屏 Landscape", track: "修车/车商模拟", benchmark: "对标光亮车库-汽车ASMR (375万, 20.8万/天) / 重型建筑模拟 (346万)", reason: "原报告漏掉的高分模拟！9.0 分 / 252 票纯 HTML5，“废车翻新→交易暴富”自带强爽感与视觉反差，精准命中汽车模拟榜外真金赛道。" },
      { priority: "P1", fitScore: 90, name: "Rollworks : Dice Clicker", platform: "CrazyGames", rating: "★ 8.7", votes: 130, engine: "HTML5", fit: "横竖屏双适配", track: "+1增量/骰子点击", benchmark: "对标 +1 增量点击赛道 (日均 11万~35万/天)", reason: "纯 HTML5 横竖屏双适配，Clicker + Incremental + Collect 叠加骰子随机爽感，差异化强、移植成本极低。" },
      { priority: "P1", fitScore: 87, name: "Wall Puncher", platform: "CrazyGames", rating: "★ 8.8", votes: 111, engine: "HTML5", fit: "横屏 Landscape", track: "破坏×+1增量", benchmark: "直接对标我方《+1 肌肉，可碾碎墙壁》(本周 +105%, 人均 8.4m)", reason: "破坏沙盒 × +1 增量双赛道交集，玩法与我方已验证起量的《+1 肌肉碾墙》高度同源，团队复用经验最快。" },
      { priority: "P2", fitScore: 84, name: "Doctor Clinic Emergency", platform: "CrazyGames", rating: "★ 8.4", votes: 244, engine: "HTML5", fit: "横屏 Landscape", track: "诊所/医疗模拟", benchmark: "对标 Foot Doctor (W49 #1, 87万) / Zoo Dentist (W50 #3, 63万)", reason: "医疗/诊所模拟连续两周杀入 Playables 周榜 TOP 3（足疗/牙医），纯 HTML5 244 票验证，适合作为快铺测试款。" },
      { priority: "P2", fitScore: 82, name: "Happy Catch", platform: "CrazyGames", rating: "★ 8.8", votes: 90, engine: "HTML5", fit: "横竖屏双适配", track: "解压收集/放置", benchmark: "对标时尚贴纸 (227万) / 解压收集轻街机", reason: "8.8 分纯 HTML5 双屏全适配，猫咪+解压收集画风讨喜，适合补充轻度休闲梯队。" }
    ]
  }
};
