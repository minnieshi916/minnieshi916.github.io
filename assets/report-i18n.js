/* Playables Radar - Shared EN / 中 Language Switcher for all Blog & Research articles.
   Syncs with main site localStorage['pr_lang'] (default: 'en').
   Auto-mounts a top-right EN / 中 button on every standalone report (.ed-topbar or floating)
   and translates headings, KPI labels, table headers, badges, and UI chrome cleanly. */
(function () {
  var KEY = 'pr_lang';
  var lang = 'en';
  try { lang = localStorage.getItem(KEY) || 'en'; } catch (e) {}
  if (lang !== 'zh') lang = 'en';

  // Bidirectional exact-phrase dictionary [EN, ZH]
  var DICT = [
    ['← Back to Research', '← 返回报告列表'],
    ['← Back to Blog', '← 返回博客'],
    ['Key Takeaways · TL;DR', '本期重点 · TL;DR'],
    ['Quick takeaways', '本期核心要点'],
    ['Methodology & data notes ▾', '查看数据口径与采集说明 ▾'],
    ['Weekly Shelf Notes', '每周货架简报'],
    ['Companion Report · Weekly Scan', '配套报告 · 新游周报'],
    ['Companion Report · Top 10 Follow-up', '配套报告 · TOP10 后效'],
    ['Companion Report · Sourcing Picks', '配套报告 · 选品推荐'],
    ['Companion Report · Publisher Watch', '配套报告 · 竞品发行'],
    ['Companion Report', '配套深度报告'],
    ['Open →', '查看报告 →'],
    // KPI labels
    ['Total tracked', '全库追踪'],
    ['New (7 days)', '近 7 天新游'],
    ['New (30 days)', '近 30 天新游'],
    ['Delisted (latest)', '近期下架'],
    ['New titles (7d)', '近 7 天新游'],
    ['New titles this week', '本周新游'],
    ['Dropped from shelf', '本周下架'],
    ['Off-chart 500K+ hits', '榜外 50万+ 黑马'],
    ['Unported web games', '未搬运网页新游'],
    ['Web games scanned', '扫描网页新游'],
    ['Already on Playables', '已进 Playables'],
    ['Unported window', '未搬运窗口'],
    ['P0 / P1 shortlist', 'P0 / P1 优先标的'],
    ['Active publishers', '活跃发行商'],
    ['YouTube uploads', 'YouTube 视频/Shorts'],
    ['Total views', '总播放量'],
    ['New Playables', '本周新上架游戏'],
    ['Pool live titles', '追踪池在架总数'],
    // Legacy Chinese KPI labels -> EN
    ['Charted in Top 10', '进过 TOP10'],
    ['Still live', '仍在架'],
    ['Top cumulative gain', '累计增量最大'],
    ['Fastest daily pace', '日均增速最快'],
    ['Off-chart breakouts', '没进榜的起量款'],
    ['Total catalog', '全量在架'],
    ['Cumulative new cohort', '累计新游'],
    ['Added this week', '本周新增'],
    ['Delisted this week', '本周下架'],
    ['Top overall title', '全榜最高'],
    ['Top new release', '新游最高'],
    // Table headers
    ['Game', '游戏'],
    ['Publisher', '发行商'],
    ['Genre', '类型'],
    ['Plays', '游玩数'],
    ['Total Plays', '累计游玩'],
    ['Daily Velocity', '日均增速'],
    ['Release Date', '上线日期'],
    ['Titles', '款数'],
    ['Share', '占比'],
    ['Distribution', '分布'],
    ['Platform', '平台'],
    ['Matched Playables Lane', '匹配赛道'],
    ['Playables Status', 'Playables 状态'],
    ['Uploads', '视频数'],
    ['Views', '播放量'],
    ['Live Playables', '在架游戏'],
    ['New', '新增'],
    ['Playables Velocity', 'Playables 日均增速'],
    ['Week', '周次'],
    ['Then', '当时'],
    ['Gain', '增量'],
    ['Multiple', '倍数'],
    ['Window', '窗口'],
    ['Daily Gain', '日均增量'],
    ['Overall Rank', '当前全站排名'],
    ['Status', '状态'],
    ['Live', '在架'],
    ['Unported', '未搬运'],
    ['Already live', '已上线'],
    ['Not on Playables', '尚未搬运'],
    // Common section titles & TOC
    ['01 Top 10 (7d)', '01 近 7 天 TOP10'],
    ['02 Fastest Growing (30d)', '02 近 30 天增速榜'],
    ['03 Genre Split', '03 品类分布'],
    ['04 Full 7d List', '04 近 7 天全量清单'],
    ['01 Publisher Scoreboard', '01 发行商总榜'],
    ['02 Top Videos & Shorts', '02 爆款视频/Shorts'],
    ['01 · New Releases', '01 · 本周新游'],
    ['02 · Top 10 Follow-up', '02 · TOP10 后效'],
    ['03 · Sourcing Picks', '03 · 选品推荐'],
    ['04 · Publisher Watch', '04 · 竞品发行'],
    ['01 · New & Removed', '01 · 上新与下架'],
    ['02 · Chart vs. Reality', '02 · 榜单与真相'],
    ['03 · What to Port Next', '03 · 选品窗口'],
    ['04 · Publisher Moves', '04 · 发行商动态'],
    ['Directory:', '全站导航：'],
    ['Latest research:', '最新报告：'],
  ];

  var en2zh = {}, zh2en = {};
  DICT.forEach(function (pair) {
    en2zh[pair[0]] = pair[1];
    zh2en[pair[1]] = pair[0];
  });

  function translateNodes() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    var sel = 'a, th, td, span, div.lab, div.l, div.k, div.ed-tldr-label, div.tldr-head, div.post-kicker, div.rcl-meta, summary, strong';
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.id === 'langToggle' || el.closest('#langToggle')) return;
      if (el.children.length > 0) return;
      var raw = (el.textContent || '').trim();
      if (!raw) return;
      if (!el.dataset.origTxt) el.dataset.origTxt = raw;
      var orig = el.dataset.origTxt;
      if (lang === 'zh') {
        if (en2zh[orig]) el.textContent = en2zh[orig];
        else if (en2zh[raw]) el.textContent = en2zh[raw];
        else el.textContent = orig;
      } else {
        if (zh2en[orig]) el.textContent = zh2en[orig];
        else if (zh2en[raw]) el.textContent = zh2en[raw];
        else el.textContent = orig;
      }
    });
    paintBtn();
  }

  function paintBtn() {
    var b = document.getElementById('reportLangToggle') || document.getElementById('langToggle');
    if (!b) return;
    b.innerHTML = lang === 'zh'
      ? '<span style="opacity:.55">EN</span><span style="opacity:.35;margin:0 4px">/</span><span style="color:#fff;font-weight:700">中</span>'
      : '<span style="color:#fff;font-weight:700">EN</span><span style="opacity:.35;margin:0 4px">/</span><span style="opacity:.55">中</span>';
    b.title = lang === 'zh' ? 'Switch to English' : '切换到中文';
  }

  function setLang(next) {
    lang = next === 'zh' ? 'zh' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    if (window.I18N && window.I18N.lang !== lang) {
      window.I18N.set(lang);
    }
    translateNodes();
  }

  function mountBtn() {
    // If main site i18n.js already mounted #langToggle inside .topbar, just hook into langchange
    if (document.getElementById('langToggle')) {
      window.addEventListener('langchange', function (e) {
        lang = e.detail === 'zh' ? 'zh' : 'en';
        translateNodes();
      });
      return;
    }
    if (document.getElementById('reportLangToggle')) return;
    var b = document.createElement('button');
    b.id = 'reportLangToggle';
    b.type = 'button';
    b.style.cssText = 'display:inline-flex;align-items:center;padding:5px 12px;border-radius:999px;border:1px solid #2b3140;background:#161922;color:#e5e9f2;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;transition:border-color .15s,background .15s;';
    b.addEventListener('mouseenter', function () { b.style.borderColor = '#4e5b78'; b.style.background = '#1e2330'; });
    b.addEventListener('mouseleave', function () { b.style.borderColor = '#2b3140'; b.style.background = '#161922'; });
    b.addEventListener('click', function () { setLang(lang === 'zh' ? 'en' : 'zh'); });

    var bar = document.querySelector('.ed-topbar');
    if (bar) {
      bar.appendChild(b);
    } else {
      // Fallback floating top-right button for older standalone reports without .ed-topbar
      b.style.position = 'fixed';
      b.style.top = '16px';
      b.style.right = '20px';
      b.style.zIndex = '99';
      b.style.boxShadow = '0 4px 16px rgba(0,0,0,.45)';
      document.body.appendChild(b);
    }
  }

  function boot() {
    mountBtn();
    translateNodes();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
