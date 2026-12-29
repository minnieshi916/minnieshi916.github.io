(function () {
  const STORAGE_DATA_KEY = "playables_weekly_custom_data_v1";
  const STORAGE_ACTIONS_KEY = "playables_weekly_actions_done_v1";

  let DATA = loadData();
  let FULL = window.FULL_DETAILS || {};
  const IMG_MAP = window.GAME_IMAGES || { games: {}, shorts: {} };
  const GAME_LINKS = window.GAME_LINKS || {};
  const GAME_LINKS_CI = new Map();
  Object.entries(GAME_LINKS).forEach(([k, v]) => {
    if (k && v) {
      GAME_LINKS_CI.set(k.trim().toLowerCase(), v);
      GAME_LINKS_CI.set(k.trim().toLowerCase().replace(/[—–-]+/g, "-").replace(/\s+/g, ""), v);
    }
  });

  function getPlayablesUrl(name, altName, explicitId) {
    if (explicitId && String(explicitId).startsWith("Ugkx")) {
      return `https://www.youtube.com/playables/${explicitId}`;
    }
    const tryNames = [];
    if (name) {
      const s = String(name).trim();
      tryNames.push(s);
      // Strip trailing " (English Title)" or "（...）"
      const stripped = s.replace(/\s*\([^)]*\)\s*$/, "").trim();
      if (stripped && stripped !== s) tryNames.push(stripped);
      const paren = s.match(/\(([^)]+)\)\s*$/);
      if (paren && paren[1]) tryNames.push(paren[1].trim());
    }
    if (altName) tryNames.push(String(altName).trim());
    for (const cand of tryNames) {
      if (GAME_LINKS[cand]) return `https://www.youtube.com/playables/${GAME_LINKS[cand]}`;
      const low = cand.toLowerCase();
      if (GAME_LINKS_CI.has(low)) return `https://www.youtube.com/playables/${GAME_LINKS_CI.get(low)}`;
      const norm = low.replace(/[—–-]+/g, "-").replace(/\s+/g, "");
      if (GAME_LINKS_CI.has(norm)) return `https://www.youtube.com/playables/${GAME_LINKS_CI.get(norm)}`;
    }
    return "";
  }

  function renderPlayLink(label, altName, explicitId) {
    const url = getPlayablesUrl(label, altName, explicitId);
    const safeLabel = escHtml(label);
    if (!url) return safeLabel;
    return `<a class="play-link" href="${escHtml(url)}" target="_blank" rel="noopener" title="在 YouTube Playables 打开试玩">${safeLabel}</a>`;
  }
  const ARCHIVE_INDEX = window.WEEKLY_ARCHIVE_INDEX || [];
  let currentWeekId = ARCHIVE_INDEX.length ? ARCHIVE_INDEX[0].id : "latest";
  let charts = {};

  function getGameImg(name, altName) {
    const games = IMG_MAP.games || {};
    if (!name && !altName) return "";
    if (name && games[name]) return games[name];
    if (altName && games[altName]) return games[altName];
    const clean = (s) => String(s || "").trim().toLowerCase();
    const n1 = clean(name);
    const n2 = clean(altName);
    for (const [k, v] of Object.entries(games)) {
      const ck = clean(k);
      if (n1 && (ck === n1 || ck.includes(n1) || n1.includes(ck))) return v;
      if (n2 && (ck === n2 || ck.includes(n2) || n2.includes(ck))) return v;
    }
    return "";
  }

  function getShortImg(publisherText) {
    const shorts = IMG_MAP.shorts || {};
    const t = String(publisherText || "").toLowerCase();
    for (const [k, v] of Object.entries(shorts)) {
      if (t.includes(k.toLowerCase())) return v;
    }
    return "";
  }

  function renderThumbHtml(src, caption, cls = "game-thumb") {
    if (!src) return "";
    return `<img class="${cls}" src="${escHtml(src)}" alt="${escHtml(caption)}" loading="lazy" data-zoom-src="${escHtml(src)}" data-zoom-cap="${escHtml(caption)}" />`;
  }

  function parseWanNum(str) {
    if (typeof str === "number") return str;
    const s = String(str || "").replace(/[,+]/g, "").trim();
    const m = s.match(/([\d.]+)\s*(亿|万)?/);
    if (!m) return 0;
    let v = parseFloat(m[1]);
    if (m[2] === "亿") v *= 100000000;
    else if (m[2] === "万") v *= 10000;
    return v;
  }

  function renderDataBarCell(displayHtml, val, maxVal, color = "rgba(37,99,235,0.13)") {
    const pct = maxVal > 0 && val > 0 ? Math.min(92, Math.max(4, Math.round((val / maxVal) * 90))) : 0;
    return `<td class="data-bar-cell">${pct > 0 ? `<div class="data-bar-bg" style="width:${pct}%;background:${color};"></div>` : ""}${displayHtml}</td>`;
  }

  function downloadCsv(filename, headers, rows) {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
    const csv = "\uFEFF" + [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`⬇️ 已导出 ${filename} (${rows.length} 行)`);
  }

  let portfolioState = { search: "", filter: "all", sortKey: "weeklyNew", sortDir: "desc" };
  let compSubtab = "pubs";
  let compSearch = "";
  let top10Subtab = "long";
  let top10Search = "";
  let top10SelectedWeek = "2026-12-06";
  let listingSubtab = "rejections";
  let pickPriority = "all";
  let candidateFilter = "all";
  let candidateSearch = "";
  let newGamesSearch = "";
  let newGamesGenre = "all";
  let newGamesScope = "weekOnly"; // 默认严格筛选：上一周(12/07-12/13)上线 + 带「新」徽章

  function isLaunchedInPeriod(launchStr) {
    // Parse "2026年12月9日" or "2026-12-09" against DATA.meta.period ("2026-12-07（周一）— 2026-12-13（周日）")
    const pDates = String((DATA.meta && DATA.meta.period) || "").match(/\d{4}-\d{2}-\d{2}/g);
    if (!pDates || pDates.length < 2) return true;
    const [startStr, endStr] = pDates;
    let iso = "";
    const mCn = String(launchStr || "").match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
    if (mCn) {
      iso = `${mCn[1]}-${mCn[2].padStart(2, "0")}-${mCn[3].padStart(2, "0")}`;
    } else {
      const mIso = String(launchStr || "").match(/(\d{4}-\d{2}-\d{2})/);
      if (mIso) iso = mIso[1];
    }
    if (!iso) return false;
    return iso >= startStr && iso <= endStr;
  }

  function getShortRange() {
    const p = (DATA.meta && DATA.meta.period) || "";
    const m = p.match(/(\d{4})-(\d{2})-(\d{2}).*?(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[2]}/${m[3]}–${m[5]}/${m[6]}`;
    return "本周";
  }

  function getViewTitle(viewId) {
    const wk = (DATA.meta && DATA.meta.weekLabel) || "";
    const gen = (DATA.meta && DATA.meta.generatedAt) || "";
    const liveN = (DATA.portfolio && DATA.portfolio.games ? DATA.portfolio.games.length : 0);
    const newN = (FULL.landing && FULL.landing.weeklyNew81 ? FULL.landing.weeklyNew81.length : 0);
    const poolN = (FULL.competitor && FULL.competitor.poolGames38 ? FULL.competitor.poolGames38.length : 0);
    const shortsN = (FULL.competitor && FULL.competitor.bestShorts12 ? FULL.competitor.bestShorts12.length : 0);
    const gemsN = (DATA.top10Tracker && DATA.top10Tracker.kpis ? DATA.top10Tracker.kpis.hiddenGemsCount : 0);
    const gemsPlays = (DATA.top10Tracker && DATA.top10Tracker.kpis ? DATA.top10Tracker.kpis.hiddenGemsTotalPlays : "");
    const inRev = (DATA.listing ? DATA.listing.inReviewCount : 0);
    const totG = (DATA.listing ? DATA.listing.totalGames : 0);
    const map = {
      overview: `本周总览 · ${wk}`,
      growthlab: `起量走势与榜外真金 · 全站起量曲线 / ${gemsN} 款榜外真金 (${gemsPlays})`,
      hotref: "官方热门与起量规律 · 首页 12 席追踪 + 962 款新游实证",
      newgames: `本周上线新游 · YouTube Playables · ${gen}`,
      portfolio: `我方游戏数据 · ${liveN} 款在架全量明细与增长复盘`,
      competitors: `竞品发行账号 · ${newN} 款全站新游 / ${poolN} 款池内新游 / ${shortsN} 条最佳 Shorts`,
      top10: `起量走势与榜外真金 · ${gemsN} 款榜外真金 (${gemsPlays})`,
      listing: `上架审核进度 · ${inRev} 在审 / ${totG} 款轨迹`,
      sourcing: `外站新游移植推荐 (CG + Poki + Roblox) · 优先标的与全表`,
      classics: `历史爆款移植库 · Roblox 亿级经典 & H5 历史顶流（Playables 零原版）`
    };
    return map[viewId] || "周报看板";
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_DATA_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to parse saved data:", e);
    }
    return window.WEEKLY_REPORT_DATA;
  }

  function loadActionDoneMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_ACTIONS_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveActionDoneMap(map) {
    try {
      localStorage.setItem(STORAGE_ACTIONS_KEY, JSON.stringify(map));
    } catch {}
  }

  function fmtNum(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    return Number(n).toLocaleString("zh-CN");
  }

  function fmtWan(n) {
    if (n === null || n === undefined) return "—";
    if (n >= 10000) return (n / 10000).toFixed(1) + "万";
    return fmtNum(n);
  }

  function parseNumericStr(s) {
    if (!s) return 0;
    const cleaned = String(s).replace(/[^\d.]/g, "");
    return cleaned ? parseFloat(cleaned) : 0;
  }

  function escHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function switchView(viewId) {
    const scrollToTop10 = viewId === "top10";
    const targetId = scrollToTop10 ? "growthlab" : viewId;
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === "view-" + targetId);
    });
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === targetId);
    });
    document.getElementById("viewTitle").textContent = getViewTitle(targetId);
    if (scrollToTop10) {
      const anchor = document.getElementById("mergedTop10Anchor");
      if (anchor) {
        setTimeout(() => anchor.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function destroyCharts() {
    Object.values(charts).forEach((c) => c && typeof c.destroy === "function" && c.destroy());
    charts = {};
  }

  // ---- Meta ----
  function renderMeta() {
    const wl = document.getElementById("weekLabelText");
    if (wl) wl.textContent = DATA.meta.weekLabel;
    document.getElementById("dataNotesText").textContent = `${DATA.meta.period} · ${DATA.meta.dataNotes}`;
    const link = document.getElementById("sourceUrlLink");
    if (DATA.meta.sourceUrl) link.href = DATA.meta.sourceUrl;

    // Dynamically refresh sidebar badges so counts never go stale
    const setBadge = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    const liveN = (DATA.portfolio && DATA.portfolio.games ? DATA.portfolio.games.length : 0);
    const inRev = (DATA.listing ? DATA.listing.inReviewCount : 0);
    const totG = (DATA.listing ? DATA.listing.totalGames : 0);
    const newN = (FULL.landing && FULL.landing.weeklyNew81 ? FULL.landing.weeklyNew81.length : 0);
    const poolN = (FULL.competitor && FULL.competitor.poolGames38 ? FULL.competitor.poolGames38.length : 0);
    const pubsN = (FULL.competitor && FULL.competitor.activePubs15 ? FULL.competitor.activePubs15.length : 0);
    const gemsN = (FULL.top10 && FULL.top10.hiddenGems44 ? FULL.top10.hiddenGems44.length : 0);
    const candN = (FULL.sourcing && FULL.sourcing.candidates26 ? FULL.sourcing.candidates26.length : 0);
    setBadge("navBadgePortfolio", `${liveN}款`);
    setBadge("navBadgeListing", `${inRev}在审`);
    setBadge("navBadgeGrowth", `${gemsN}真金`);
    setBadge("navBadgeNewGames", `${newN}款`);
    setBadge("navBadgeCompetitors", `${pubsN}家`);
    setBadge("navBadgeSourcing", `${candN}款`);
  }

  function loadArchiveScript(fileUrl) {
    if (typeof window.DECRYPT_ARCHIVE_SCRIPT === "function") {
      return window.DECRYPT_ARCHIVE_SCRIPT(fileUrl);
    }
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = fileUrl + "?t=" + Date.now();
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("无法加载历史归档：" + fileUrl));
      document.head.appendChild(s);
    });
  }

  async function switchWeek(weekId) {
    const entry = ARCHIVE_INDEX.find((w) => w.id === weekId);
    if (!entry) return;
    currentWeekId = weekId;
    const banner = document.getElementById("archiveBanner");
    const bannerText = document.getElementById("archiveBannerText");

    if (entry.isLatest) {
      DATA = loadData();
      FULL = window.FULL_DETAILS || {};
      if (banner) banner.style.display = "none";
      renderAll();
      showToast(`📅 已切回最新一期：${DATA.meta.weekLabel}`);
      return;
    }

    try {
      window.WEEKLY_ARCHIVES = window.WEEKLY_ARCHIVES || {};
      if (!window.WEEKLY_ARCHIVES[weekId]) {
        await loadArchiveScript(entry.file);
      }
      const snap = window.WEEKLY_ARCHIVES[weekId];
      if (!snap || !snap.weeklyData) throw new Error("归档内容为空");
      DATA = snap.weeklyData;
      FULL = snap.fullDetails || {};
      if (banner && bannerText) {
        bannerText.textContent = `🕰️ 当前正在查看历史归档：${DATA.meta.weekLabel}（${DATA.meta.period}）`;
        banner.style.display = "flex";
      }
      renderAll();
      showToast(`📅 已切换至历史归档：${DATA.meta.weekLabel}`);
    } catch (err) {
      showToast("⚠️ " + err.message);
    }
  }

  function initWeekSelector() {
    const sel = document.getElementById("weekSelector");
    if (!sel) return;
    if (!ARCHIVE_INDEX.length) {
      sel.innerHTML = `<option value="latest">${escHtml(DATA.meta.weekLabel)}</option>`;
      return;
    }
    sel.innerHTML = ARCHIVE_INDEX.map((w) => `<option value="${escHtml(w.id)}">${escHtml(w.label)}</option>`).join("");
    sel.value = currentWeekId;
    sel.addEventListener("change", () => switchWeek(sel.value));
    const backBtn = document.getElementById("backToLatestBtn");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        const latest = ARCHIVE_INDEX.find((w) => w.isLatest) || ARCHIVE_INDEX[0];
        if (latest) {
          sel.value = latest.id;
          switchWeek(latest.id);
        }
      });
    }
  }

  // ---- VIEW 1: Overview ----
  function renderOverview() {
    const grid = document.getElementById("execKpiGrid");
    grid.innerHTML = DATA.executiveKpis
      .map(
        (k) => `
      <div class="kpi-card" data-jump="${k.tab || k.targetView || "overview"}">
        <div class="kpi-top">
          <span class="kpi-label">${k.label}</span>
          <span class="kpi-source">${k.source || "W52 周报"}</span>
        </div>
        <div class="kpi-value">${k.value}</div>
        <div class="kpi-bottom">
          <span class="delta-pill delta-${k.deltaType}">${k.delta}</span>
          <span>${k.sub}</span>
        </div>
      </div>`
      )
      .join("");

    grid.querySelectorAll(".kpi-card").forEach((card) => {
      card.addEventListener("click", () => switchView(card.dataset.jump));
    });

    document.getElementById("winsList").innerHTML = DATA.executiveHighlights.wins
      .map(
        (w) => `
      <div class="insight-item win">
        <div class="insight-head">
          <span class="insight-title">${w.title}</span>
          <span class="tag tag-green">${w.tag}</span>
        </div>
        <div class="insight-body">${w.detail}</div>
      </div>`
      )
      .join("");

    document.getElementById("risksList").innerHTML = DATA.executiveHighlights.risks
      .map(
        (r) => `
      <div class="insight-item risk-${r.severity}">
        <div class="insight-head">
          <span class="insight-title">${r.title}</span>
          <span class="tag ${r.severity === "high" ? "tag-red" : "tag-amber"}">${r.tag}</span>
        </div>
        <div class="insight-body">${r.detail}</div>
      </div>`
      )
      .join("");

    renderActionItems();

    if (typeof Chart !== "undefined") {
      const dauData = DATA.portfolio.dailyDau;
      const maxDau = Math.max(...dauData.map((d) => d.dau));
      const peakItem = dauData.find((d) => d.dau === maxDau) || dauData[0];
      const avgDauCalc = Math.round(dauData.reduce((a, b) => a + b.dau, 0) / Math.max(1, dauData.length));
      const dauSub = document.getElementById("dauTrendSub");
      const dauBadge = document.getElementById("dauTrendBadge");
      if (dauSub && dauData.length) {
        dauSub.textContent = `${DATA.meta.weekLabel} (${dauData[0].date} ~ ${dauData[dauData.length - 1].date}) 已出数 ${dauData.length} 天 · ${peakItem.date} 峰值 ${fmtNum(maxDau)}`;
      }
      if (dauBadge) dauBadge.textContent = `日均 ${fmtNum(avgDauCalc)}`;

      charts.dailyDau = new Chart(document.getElementById("chartDailyDau"), {
        type: "bar",
        data: {
          labels: dauData.map((d) => `${d.date} (${d.label.replace(" (峰值)", "")})`),
          datasets: [
            {
              label: "每日 DAU 合计",
              data: dauData.map((d) => d.dau),
              backgroundColor: dauData.map((d) => (d.dau === maxDau ? "#2563eb" : "#93c5fd")),
              borderRadius: 6,
              maxBarThickness: 46
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (ctx) => ` DAU: ${fmtNum(ctx.raw)}` } }
          },
          scales: {
            y: { beginAtZero: true, grid: { color: "#f1f5f9" }, ticks: { callback: (v) => (v / 10000).toFixed(0) + "万" } },
            x: { grid: { display: false } }
          }
        }
      });

      const gamesSorted = [...DATA.portfolio.games].sort((a, b) => b.weeklyNew - a.weeklyNew);
      const totalNewCalc = gamesSorted.reduce((acc, g) => acc + (g.weeklyNew || 0), 0);
      const top1Share = totalNewCalc > 0 && gamesSorted[0] ? ((gamesSorted[0].weeklyNew / totalNewCalc) * 100).toFixed(1) : "0";
      const contribSub = document.getElementById("contribSub");
      if (contribSub && gamesSorted[0]) {
        contribSub.textContent = `合计 ${fmtWan(totalNewCalc)} 次 · ${gamesSorted[0].name} 占 ${top1Share}%`;
      }
      const top5 = gamesSorted.slice(0, 5);
      const othersSum = gamesSorted.slice(5).reduce((acc, g) => acc + g.weeklyNew, 0);
      charts.contribution = new Chart(document.getElementById("chartContribution"), {
        type: "doughnut",
        data: {
          labels: [...top5.map((g) => g.name), `其余 ${Math.max(0, gamesSorted.length - 5)} 款合计`],
          datasets: [
            {
              data: [...top5.map((g) => g.weeklyNew), othersSum],
              backgroundColor: ["#2563eb", "#7c3aed", "#059669", "#f59e0b", "#0ea5e9", "#cbd5e1"],
              borderWidth: 2,
              borderColor: "#ffffff"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: { position: "right", labels: { boxWidth: 11, font: { size: 11.5 } } },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                  return ` ${fmtNum(ctx.raw)} (${((ctx.raw / total) * 100).toFixed(1)}%)`;
                }
              }
            }
          }
        }
      });

      // Cross-Week Comparison (Dynamic: W50 vs W51, or W49 vs W50 when viewing W50)
      const isW51 = ((DATA.meta && DATA.meta.weekLabel) || "").includes("W51");
      const cwTitle = document.getElementById("crossWeekTitle");
      const cwSub = document.getElementById("crossWeekSub");
      if (cwTitle) cwTitle.textContent = isW51 ? "🔄 跨周核心大盘对比（W50 vs W51）" : "🔄 跨周核心大盘对比（W49 vs W50）";
      if (cwSub) cwSub.textContent = isW51
        ? "同屏对比上周 W50 (12-07~12-13) 与本周 W51 (12-14~12-20，后台已出数5天) 经营与市场变化"
        : "同屏对比上周 W49 (11-30~12-06) 与本周 W50 (12-07~12-13) 经营与市场变化";

      const cmpItems = isW51 ? [
        { label: "账户日均 DAU", old: "11.30万(5d)", cur: "13.52万(5d)", delta: "+19.7%", type: "up" },
        { label: "5天新增游玩", old: "67.6万(5d)", cur: "80.7万(5d)", delta: "+19.5%", type: "up" },
        { label: "我方在架数", old: "18款", cur: `${DATA.listing.liveCount}款`, delta: `+${DATA.listing.liveCount - 18}款`, type: "up" },
        { label: "全站本周新游", old: "77款", cur: `${DATA.marketAndCompetitors.marketSnapshot.weeklyAdded}款`, delta: `+${DATA.marketAndCompetitors.marketSnapshot.weeklyAdded - 77}款`, type: "up" },
        { label: "榜外真金数", old: "64款", cur: `${DATA.top10Tracker.kpis.hiddenGemsCount}款`, delta: `+${DATA.top10Tracker.kpis.hiddenGemsCount - 64}款`, type: "warn" },
        { label: "竞品 Shorts", old: "27.7万", cur: DATA.marketAndCompetitors.summaryKpis.totalShortsViews, delta: "103+条", type: "neutral" }
      ] : [
        { label: "账户日均 DAU", old: "15.59万", cur: "11.63万", delta: "-25.4%", type: "down" },
        { label: "周新增游玩", old: "105.6万", cur: "95.9万", delta: "-9.2%", type: "warn" },
        { label: "周播放时长", old: "4.93万h", cur: "5.04万h", delta: "+2.3%", type: "up" },
        { label: "我方在架数", old: "15款", cur: "18款", delta: "+3款", type: "up" },
        { label: "榜外真金数", old: "44款", cur: "64款", delta: "+45.5%", type: "warn" },
        { label: "竞品 Shorts", old: "23.3万", cur: "27.7万", delta: "+18.9%", type: "up" }
      ];
      const stripEl = document.getElementById("crossWeekStrip");
      if (stripEl) {
        stripEl.innerHTML = cmpItems
          .map(
            (c) => `
          <div class="compare-mini">
            <div class="compare-mini-label">${c.label}</div>
            <div class="compare-mini-vals">
              <span class="compare-old">${c.old}</span>
              <span class="compare-new">${c.cur}</span>
              <span class="delta-pill delta-${c.type}">${c.delta}</span>
            </div>
          </div>`
          )
          .join("");
      }

      const cwCanvas = document.getElementById("chartCrossWeek");
      if (cwCanvas) {
        charts.crossWeek = new Chart(cwCanvas, {
          type: "bar",
          data: isW51 ? {
            labels: ["日均DAU(万)", "5天新增(十万)", "在架游戏(款)", "全站新游(十款)", "榜外真金(十款)", "竞品Shorts(万)"],
            datasets: [
              { label: "W50 (同5天/12-14)", data: [11.30, 6.76, 18, 7.7, 6.4, 27.7], backgroundColor: "#cbd5e1", borderRadius: 4 },
              { label: "W51 (同5天/12-20)", data: [13.52, 8.07, DATA.listing.liveCount, 8.5, 8.9, 25.6], backgroundColor: "#2563eb", borderRadius: 4 }
            ]
          } : {
            labels: ["日均DAU(万)", "周新增(十万)", "周时长(万h)", "在架游戏(款)", "榜外真金(款)", "竞品Shorts(万)"],
            datasets: [
              { label: "W49 (11-30~12-06)", data: [15.59, 10.56, 4.93, 15, 44, 23.3], backgroundColor: "#cbd5e1", borderRadius: 4 },
              { label: "W50 (12-07~12-13)", data: [11.63, 9.59, 5.04, 18, 64, 27.7], backgroundColor: "#2563eb", borderRadius: 4 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "top", labels: { boxWidth: 11, font: { size: 11.5 } } } },
            scales: { y: { beginAtZero: true, grid: { color: "#f1f5f9" } }, x: { grid: { display: false } } }
          }
        });
      }

      // Diverging WoW Movers Bar Chart
      const movers = DATA.portfolio.games
        .filter((g) => g.wowPct !== null && g.wowPct !== undefined)
        .sort((a, b) => b.wowPct - a.wowPct);
      const moversCanvas = document.getElementById("chartWowMovers");
      if (moversCanvas && movers.length) {
        charts.wowMovers = new Chart(moversCanvas, {
          type: "bar",
          data: {
            labels: movers.map((g) => g.name),
            datasets: [
              {
                label: "周新增环比 (%)",
                data: movers.map((g) => g.wowPct),
                backgroundColor: movers.map((g) => (g.wowPct >= 0 ? "#10b981" : "#f43f5e")),
                borderRadius: 4
              }
            ]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { callbacks: { label: (ctx) => ` 环比: ${ctx.raw >= 0 ? "+" : ""}${ctx.raw}%` } }
            },
            scales: {
              x: { grid: { color: "#f1f5f9" }, ticks: { callback: (v) => (v > 0 ? "+" : "") + v + "%" } },
              y: { grid: { display: false }, ticks: { font: { size: 11 } } }
            }
          }
        });
      }
    }
  }

  function renderActionItems() {
    const doneMap = loadActionDoneMap();
    const list = document.getElementById("actionList");
    const items = DATA.actionItems;
    const doneCount = items.filter((i) => doneMap[i.id]).length;
    document.getElementById("actionProgressTag").textContent = `${doneCount} / ${items.length} 已完成`;

    list.innerHTML = items
      .map((item) => {
        const isDone = !!doneMap[item.id];
        const pClass = item.priority === "P0" ? "tag-red" : item.priority === "P1" ? "tag-amber" : "tag-blue";
        return `
        <div class="action-row ${isDone ? "done" : ""}">
          <input type="checkbox" class="action-check" data-aid="${item.id}" ${isDone ? "checked" : ""} />
          <span class="tag ${pClass}">${item.priority}</span>
          <span class="tag tag-slate">${item.owner}</span>
          <span class="action-text">${item.title}</span>
          <span class="kpi-source">${item.source}</span>
        </div>`;
      })
      .join("");

    list.querySelectorAll(".action-check").forEach((cb) => {
      cb.addEventListener("change", () => {
        const map = loadActionDoneMap();
        map[cb.dataset.aid] = cb.checked;
        saveActionDoneMap(map);
        renderActionItems();
      });
    });
  }

  // ---- VIEW 1.3: Dedicated Playables-Native Hot Reference & Hit-Rate Study ----
  const POPULAR_12_LIVE = [
    { rank: 1, id: "Ugkx5I6Xq62vLyZH3MFMhMRsJIeMn2ArdodQ", name: "迷你放松游戏 - 弹出", camp: "rising", pub: "Game District LLC", launch: "2026-09-30", plays: 63140000, v4: 455000, v12: 484000, cat: "ASMR 解压", note: "近1月增 +1,641万（全站增速第1）· 承接 ASMR 超级母体" },
    { rank: 2, id: "UgkxQwX6Fp5lAYVDu0mgVXkaGnOROoN66TJS", name: "光亮车库 - 汽车ASMR", camp: "rising", pub: "Playgama", launch: "2026-11-26", plays: 4480000, v4: 180000, v12: 260000, cat: "ASMR 清洁", note: "11-29:2万 → 12-02:4万 → 12-06:136万 (4天爆+132万) · 22天冲热门" },
    { rank: 3, id: "UgkxynW6rRvZNh_fIQZZQvsSl92aCsjjtOjH", name: "冰淇淋机", camp: "rising", pub: "Mediacube", launch: "2026-10-21", plays: 8250000, v4: 178000, v12: 175000, cat: "美食 DIY", note: "11-16:244万 → 12-18:825万 (+581万) · 承接 Dessert DIY (1亿)" },
    { rank: 4, id: "UgkxaCNp_zDRlLm3MoOcY5I3g-V2lzNNxt9W", name: "梦幻蛋糕烘焙游戏", camp: "rising", pub: "Mediacube", launch: "2026-11-10", plays: 8890000, v4: 165000, v12: 178000, cat: "美食 DIY", note: "11-16:3万 → 11-19:5万 → 11-22:114万 (3天爆+109万) · 承接 Dessert DIY" },
    { rank: 5, id: "Ugkx_Rku1jAIQ1bU78F2zGRykF8Lrs6jholO", name: "美发沙龙玩乐时光", camp: "rising", pub: "Mediacube", launch: "2026-10-15", plays: 22440000, v4: 122000, v12: 142000, cat: "美容沙龙", note: "11-16:1455万 → 12-18:2244万 (+789万) · 承接 Phone Case/Queen" },
    { rank: 6, id: "UgkxKekt8Y4BBXerLUM5cdnytaAS26CPcbzo", name: "人群大师", camp: "rising", pub: "Mediacube", launch: "2026-09-21", plays: 15830000, v4: 112000, v12: 121000, cat: "跑酷 / 人群", note: "11-16:1163万 → 12-18:1583万 (+420万) · 承接 Tall Man Run (1.1亿)" },
    { rank: 7, id: "UgkxQ-N_EoDel6nf1kv88iwStYkdw2fqekH1", name: "Hole.io", camp: "evergreen", pub: "Voodoo", launch: "2026-08前", plays: 82750000, v4: 232000, v12: 241000, cat: "吞噬 .io", note: "亿级老常青母体 · 稳居首页，但同类新游跟风百万率 0%" },
    { rank: 8, id: "UgkxTls1MPPPa7ODjUGvnFvPuid7AcanM1Oe", name: "Phone Case DIY", camp: "evergreen", pub: "CrazyLabs", launch: "2026-08前", plays: 90500000, v4: 140000, v12: 143000, cat: "DIY 装扮", note: "DIY 超级流量母体 · 侧边栏持续给 DIY/美容新游导流" },
    { rank: 9, id: "UgkxF2j4WnOR1kzNBZ1mbhjKyEGLxfAWiOw8", name: "Thief Puzzle", camp: "evergreen", pub: "TapNation", launch: "2026-08前", plays: 97900000, v4: 62000, v12: 54000, cat: "整蛊益智", note: "脑洞整蛊常青母体 · 带动《疯狂大脑》等脑洞款起量" },
    { rank: 10, id: "Ugkx5iFcTcmiJFaj-5nMnXmpDh0cqrH3lTxi", name: "Dessert DIY", camp: "evergreen", pub: "CrazyLabs", launch: "2026-08前", plays: 100000000, v4: null, v12: null, cat: "美食 DIY", note: "1亿级美食母体（前端满亿取整）· 直接溢出带动蛋糕/冰淇淋机" },
    { rank: 11, id: "UgkxWYxG29y8GASEQHhWfPBFlUdwNwfCQEUK", name: "Tall Man Run", camp: "evergreen", pub: "Supersonic", launch: "2026-08前", plays: 110000000, v4: null, v12: null, cat: "跑酷", note: "1.1亿级跑酷母体（前端满亿取整）· 经典超休大盘压舱石" },
    { rank: 12, id: "UgkxyKs3Ve_RG1PMcTKDbdNtSTCmpKj2kDKj", name: "Build a Queen", camp: "evergreen", pub: "Supersonic", launch: "2026-08前", plays: 110000000, v4: null, v12: null, cat: "装扮跑酷", note: "1.1亿级女性向装扮母体（前端满亿取整）· 溢出美容/穿搭新游" }
  ];
  let popular12Filter = "all";

  function renderPopular12Table() {
    const tbody = document.getElementById("popular12TableBody");
    if (!tbody) return;
    const rows = POPULAR_12_LIVE.filter((g) => popular12Filter === "all" || g.camp === popular12Filter);
    tbody.innerHTML = rows
      .map((g, idx) => {
        const img = getGameImg(g.name);
        const campTag = g.camp === "rising" ? `<span class="tag tag-green">🚀 新晋黑马</span>` : `<span class="tag tag-slate">👑 亿级老游</span>`;
        const v4Html = g.v4 !== null ? `<strong style="color:var(--emerald);">+${(g.v4 / 10000).toFixed(1)}万/天</strong>` : `<span style="color:var(--text-muted);">— (过亿)</span>`;
        const v12Html = g.v12 !== null ? `+${(g.v12 / 10000).toFixed(1)}万/天` : `<span style="color:var(--text-muted);">— (过亿)</span>`;
        return `
        <tr>
          <td><strong>#${idx + 1}</strong></td>
          <td><div class="game-cell-flex">${renderThumbHtml(img, g.name)}<div><div class="game-name">${renderPlayLink(g.name, "", g.id)}</div></div></div></td>
          <td>${campTag}</td>
          <td style="font-size:12px;">${escHtml(g.pub)}</td>
          <td style="font-size:12px;color:var(--text-muted);">${escHtml(g.launch)}</td>
          <td class="num"><strong>${fmtWan(g.plays)}</strong></td>
          <td class="num">${v4Html}</td>
          <td class="num">${v12Html}</td>
          <td><span class="tag tag-blue">${escHtml(g.cat)}</span></td>
          <td style="font-size:12px;color:var(--text-secondary);max-width:290px;">${escHtml(g.note)}</td>
        </tr>`;
      })
      .join("");
  }

  const HOT_REF_CLUSTERS = [
    { name: "ASMR / 清洁 / 解压", n: 32, r1m: 40.6, r500k: 46.9, rLow: 18.8, median: 300000, winners: "ASMR清洁大师(671万)、犯罪现场ASMR清理(605万)、房屋改造ASMR(553万)", losers: "着色(2.4万)、护肤ASMR化妆(1.9万)、Slime Dungeon(0.98万)", tier: "🥇 首选闭眼做", tierCls: "tag-green" },
    { name: "DIY / 美容 / 烘焙 / 诊所", n: 32, r1m: 34.4, r500k: 43.8, rLow: 31.2, median: 275000, winners: "美发沙龙玩乐时光(2231万)、梦幻蛋糕烘焙(871万)、冰淇淋机(805万)", losers: "DIY: Shop Designer(2.7万)、Idle Physio Clinic(1.9万)", tier: "🥈 强关联稳做", tierCls: "tag-green" },
    { name: "Obby / +1增量 / 脑腐", n: 86, r1m: 20.9, r500k: 33.7, rLow: 27.9, median: 180000, winners: "障碍赛+1速度(969万)、+1激光破墙(556万)、你的障碍赛逃脱(393万)", losers: "障碍赛:鸡蛋农场(2.7万)、Steal Christmas Eggs(2.6万)", tier: "🥉 高CTR主推", tierCls: "tag-blue" },
    { name: "物理破坏 / 车祸沙盒", n: 36, r1m: 19.4, r500k: 25.0, rLow: 36.1, median: 180000, winners: "游乐场布娃娃秀(1147万)、TNT沙盒(523万)、坦克城市碰撞(234万)", losers: "Ragdoll Step(2.7万)、大师级汽车破坏(1.6万)", tier: "🟢 看封面冲击", tierCls: "tag-blue" },
    { name: "模拟经营 / 餐饮 / 载具", n: 85, r1m: 12.9, r500k: 25.9, rLow: 27.1, median: 140000, winners: "教师生活模拟器(1290万)、珍珠奶茶DIY(617万)、牛排馆(187万)", losers: "Toy Store Rush(2.8万)、喷气农场大亨(0.6万)", tier: "🟢 同IP矩阵做", tierCls: "tag-blue" },
    { name: "动作射击 / 生存 / 肉鸽", n: 77, r1m: 10.4, r500k: 18.2, rLow: 40.3, median: 61000, winners: "阳光湾英雄(363万)、空岛生存(164万)", losers: "小队突袭(2.8万)、棍棒军队之战(2.1万)", tier: "🟡 慎做重度", tierCls: "tag-amber" },
    { name: "传统益智 / 消除 / 棋牌", n: 104, r1m: 5.8, r500k: 9.6, rLow: 66.3, median: 7584, winners: "仅脑洞款：疯狂大脑(402万)、Dig to Dog(308万)", losers: "Little Trails(2.0万)、隐藏物品冒险(1.7万)", tier: "🔴 2/3沉底避坑", tierCls: "tag-red" },
    { name: ".io / 吞噬 / 人群跑酷", n: 25, r1m: 0.0, r500k: 4.0, rLow: 52.0, median: 19000, winners: "最高仅 Moonch.io(52万)、Spinner.io(35万)", losers: "人群泰坦(1.9万)、人群猎手(1.8万)、人群冲突(0.9万)", tier: "☠️ 0%百万率", tierCls: "tag-red" }
  ];

  function renderHotRef() {
    renderPopular12Table();
    const tbody = document.getElementById("hotRefTableBody");
    if (tbody) {
      tbody.innerHTML = HOT_REF_CLUSTERS.map(
        (c) => `
        <tr>
          <td><strong>${escHtml(c.name)}</strong></td>
          <td class="num">${c.n}</td>
          ${renderDataBarCell(`<strong>${c.r1m.toFixed(1)}%</strong>`, c.r1m, 45, "rgba(5,150,105,0.18)")}
          ${renderDataBarCell(`${c.r500k.toFixed(1)}%`, c.r500k, 50, "rgba(37,99,235,0.14)")}
          ${renderDataBarCell(`${c.rLow.toFixed(1)}%`, c.rLow, 70, "rgba(225,29,72,0.14)")}
          <td class="num"><strong>${fmtWan(c.median)}</strong></td>
          <td style="font-size:12px;color:#065f46;max-width:240px;">${escHtml(c.winners)}</td>
          <td style="font-size:12px;color:var(--text-muted);max-width:210px;">${escHtml(c.losers)}</td>
          <td><span class="tag ${c.tierCls}">${c.tier}</span></td>
        </tr>`
      ).join("");
    }

    if (typeof Chart !== "undefined") {
      const rCanvas = document.getElementById("chartHotRefRates");
      if (rCanvas) {
        charts.hotRefRates = new Chart(rCanvas, {
          type: "bar",
          data: {
            labels: HOT_REF_CLUSTERS.map((c) => c.name),
            datasets: [
              { label: "≥100万爆款率 (%)", data: HOT_REF_CLUSTERS.map((c) => c.r1m), backgroundColor: "#10b981", borderRadius: 4 },
              { label: "≥50万起量率 (%)", data: HOT_REF_CLUSTERS.map((c) => c.r500k), backgroundColor: "#3b82f6", borderRadius: 4 },
              { label: "<3万沉底率 (%)", data: HOT_REF_CLUSTERS.map((c) => c.rLow), backgroundColor: "#fda4af", borderRadius: 4 }
            ]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "top", labels: { boxWidth: 11, font: { size: 11.5 } } } },
            scales: { x: { grid: { color: "#f1f5f9" }, ticks: { callback: (v) => v + "%" } }, y: { grid: { display: false } } }
          }
        });
      }

      const mCanvas = document.getElementById("chartHotRefMedian");
      if (mCanvas) {
        charts.hotRefMedian = new Chart(mCanvas, {
          type: "bar",
          data: {
            labels: HOT_REF_CLUSTERS.map((c) => c.name),
            datasets: [
              {
                label: "中位游玩量",
                data: HOT_REF_CLUSTERS.map((c) => c.median),
                backgroundColor: HOT_REF_CLUSTERS.map((c) => (c.median >= 180000 ? "#2563eb" : c.median >= 60000 ? "#93c5fd" : "#fda4af")),
                borderRadius: 5
              }
            ]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` 中位游玩量: ${fmtWan(ctx.raw)}` } } },
            scales: { x: { grid: { color: "#f1f5f9" }, ticks: { callback: (v) => fmtWan(v) } }, y: { grid: { display: false } } }
          }
        });
      }
    }
  }

  // ---- VIEW 1.5: Dedicated New Games Tracking Dashboard (2026-12-06) ----
  function renderNewGames() {
    const m = DATA.marketAndCompetitors.marketSnapshot;
    const all81 = (FULL.landing && FULL.landing.weeklyNew81) || [];
    const cross10 = (FULL.landing && FULL.landing.crossPlatform10) || [];

    // 6 KPI cards matching original 新游追踪看板
    const netDelta = m.weeklyAdded - m.weeklyRemoved;
    const netLabel = m.weeklyRemovedIsShelfRotate
      ? `首页流轮出(非全库下架) · 净${netDelta >= 0 ? "+" : ""}${netDelta}`
      : `净变化 ${netDelta >= 0 ? "+" : ""}${netDelta} 款`;
    document.getElementById("newGamesKpiGrid").innerHTML = [
      { label: "全量游戏数", val: fmtNum(m.totalGames), badge: m.liveShelfCount ? `Playables 全库 · 首页流 ${fmtNum(m.liveShelfCount)}` : "Playables 全量", type: "neutral" },
      { label: "新游累计 (8/22后·带新徽章)", val: fmtNum(m.newGamesSinceAug22) + " 款", badge: "持续追踪池", type: "neutral" },
      { label: "本周新增", val: "+" + m.weeklyAdded, badge: `${DATA.meta.generatedAt} 快照`, type: "up" },
      { label: m.weeklyRemovedIsShelfRotate ? "首页流轮出" : "本周下架", val: "-" + m.weeklyRemoved, badge: netLabel, type: netDelta >= 0 ? "up" : "down" },
      { label: "全榜最高", val: m.allTimeTop.plays, badge: `${m.allTimeTop.name} · ${m.allTimeTop.genre}`, type: "warn" },
      { label: "新上线最高", val: m.newTop.plays, badge: `${m.newTop.name} · ${m.newTop.genre}`, type: "up" }
    ]
      .map(
        (x) => `
      <div class="kpi-card" style="cursor:default;">
        <div class="kpi-label">${x.label}</div>
        <div class="kpi-value">${x.val}</div>
        <div class="kpi-bottom"><span class="delta-pill delta-${x.type}">${x.badge}</span></div>
      </div>`
      )
      .join("");

    // TOP 10 Visual Cover Cards (respects weekOnly vs allAdded scope)
    const shortRange = getShortRange();
    const weekOnlyList = all81.filter((g) => isLaunchedInPeriod(g.launch));
    const scopedGames = newGamesScope === "weekOnly" ? weekOnlyList : all81;
    const btnWeekOnly = document.querySelector('#newGamesScopeToggle button[data-scope="weekOnly"]');
    const btnAllAdded = document.querySelector('#newGamesScopeToggle button[data-scope="allAdded"]');
    if (btnWeekOnly) btnWeekOnly.textContent = `本周上线 ${shortRange} (${weekOnlyList.length})`;
    if (btnAllAdded) btnAllAdded.textContent = `全部入库新增 (${all81.length})`;
    const crossTitleEl = document.getElementById("newGamesCrossTitle");
    if (crossTitleEl) crossTitleEl.textContent = `🌐 本周新游 TOP 10 · 跨平台同款与流量 (${shortRange} 核实版)`;
    const genreTitleEl = document.getElementById("newGamesGenreTitle");
    if (genreTitleEl) genreTitleEl.textContent = `🍩 本周新游类型分布 (${all81.length} 款)`;
    const genreSubEl = document.getElementById("newGamesGenreSub");
    if (genreSubEl && DATA.marketAndCompetitors.weeklyGenreDistribution) {
      genreSubEl.textContent = DATA.marketAndCompetitors.weeklyGenreDistribution
        .slice(0, 4)
        .map((x) => `${x.genre} ${x.pct}%`)
        .join(" / ");
    }
    const scopeSub = document.getElementById("top10ScopeSub");
    if (scopeSub) {
      scopeSub.textContent =
        newGamesScope === "weekOnly"
          ? `严格口径：${shortRange} 真实上线 + 左上角带「新」徽章（共 ${scopedGames.length} 款）· 按游玩流量排 TOP 10`
          : `入库新增口径：${(DATA.meta && DATA.meta.generatedAt) || "本期"} 快照首次入名单 + 带「新」徽章（共 ${all81.length} 款，含延迟浮现老游）· TOP 10`;
    }
    const top10 = scopedGames.slice(0, 10);
    document.getElementById("newGamesTop10Cards").innerHTML = top10
      .map((g, i) => {
        const img = getGameImg(g.game);
        return `
        <div class="top10-card">
          <div class="top10-thumb-wrap">
            ${img ? `<img src="${escHtml(img)}" alt="${escHtml(g.game)}" loading="lazy" data-zoom-src="${escHtml(img)}" data-zoom-cap="#${i + 1} ${escHtml(g.game)} (${escHtml(g.plays)})" />` : ""}
            <span class="rank-badge ${i < 3 ? "top3" : ""}">#${i + 1}</span>
            <span class="plays-badge">${escHtml(g.plays)}</span>
          </div>
          <div class="top10-card-body">
            <div class="top10-card-title">${renderPlayLink(g.game)}</div>
            <div class="top10-card-meta">
              <span class="tag tag-slate">${escHtml(g.genre)}</span>
              <span>${escHtml(g.publisher || "—")}</span>
            </div>
            <div style="font-size:11px;color:var(--text-muted);">上线：${escHtml(g.launch)}</div>
          </div>
        </div>`;
      })
      .join("");

    // Cross-platform 10 table + dynamic summary subtitle
    const cSame = cross10.filter((g) => (g.matchStatus || "").includes("✓")).length;
    const cFirst = cross10.filter((g) => (g.matchStatus || "").includes("★")).length;
    const cNone = cross10.filter((g) => (g.matchStatus || "").includes("✗")).length;
    const cUnv = cross10.length - cSame - cFirst - cNone;
    const cExist = cSame + cFirst;
    const cPct = cross10.length ? Math.round((cExist / cross10.length) * 100) : 0;
    const crossSubEl = document.getElementById("newGamesCrossSub");
    if (crossSubEl) {
      crossSubEl.textContent = `✓有跨平台同款 ${cSame} 款 · ★自研自发 ${cFirst} 款 · ✗未见同款 ${cNone} 款 · ?疑似待核 ${cUnv} 款`;
    }
    const crossBadgeEl = document.getElementById("newGamesCrossBadge");
    if (crossBadgeEl) {
      crossBadgeEl.textContent = `已确认他平台 ${cExist}/${cross10.length} (${cPct}%)`;
    }
    document.getElementById("newGamesCrossWrap").innerHTML = `
      <table style="width:100%;table-layout:fixed;">
        <thead>
          <tr>
            <th style="width:36px;">#</th>
            <th style="width:24%;">游戏 / 发行商</th>
            <th class="num" style="width:82px;white-space:nowrap;">Playables</th>
            <th style="width:44%;">他平台同款与检索说明</th>
            <th style="width:22%;">他平台流量 / 热度</th>
          </tr>
        </thead>
        <tbody>
          ${cross10
            .map(
              (g, idx) => `
            <tr>
              <td><strong style="color:${idx < 3 ? "var(--primary)" : "var(--text-muted)"};">${escHtml(g.rank)}</strong></td>
              <td>
                <div class="game-cell-flex">
                  ${renderThumbHtml(getGameImg(g.game), g.game)}
                  <div style="min-width:0;">
                    <div class="game-name" style="word-break:break-word;">${renderPlayLink(g.game)}</div>
                    <div class="game-en" style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;">
                      <span>${escHtml(g.publisher)}</span>
                      <span class="tag tag-slate" style="padding:0 5px;font-size:10.5px;">${escHtml(g.genre)}</span>
                    </div>
                  </div>
                </div>
              </td>
              <td class="num" style="white-space:nowrap;"><strong>${escHtml(g.plays)}</strong></td>
              <td style="vertical-align:top;">
                <div style="margin-bottom:5px;">
                  <span class="tag ${g.matchStatus.includes("✓") ? "tag-green" : g.matchStatus.includes("★") ? "tag-violet" : "tag-slate"}" style="white-space:normal;line-height:1.35;">${escHtml(g.matchStatus)}</span>
                </div>
                <div style="font-size:12px;line-height:1.55;color:var(--text-secondary);word-break:break-word;">${escHtml(g.otherLaunch).replace(/\n/g, "<br/>")}</div>
              </td>
              <td style="font-size:12px;line-height:1.55;color:var(--text);font-weight:500;vertical-align:top;word-break:break-word;">${escHtml(g.otherTraffic)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    // Render balanced Genre horizontal bars beside the donut chart
    const genreBarsEl = document.getElementById("newGamesGenreBars");
    if (genreBarsEl && DATA.marketAndCompetitors.weeklyGenreDistribution) {
      const gColors = ["#2563eb", "#7c3aed", "#059669", "#d97706", "#0ea5e9", "#ec4899", "#64748b", "#94a3b8", "#3b82f6"];
      const dist = DATA.marketAndCompetitors.weeklyGenreDistribution;
      const maxPct = Math.max(...dist.map((x) => x.pct || 0), 1);
      genreBarsEl.innerHTML = dist
        .map((x, i) => {
          const w = Math.max(4, Math.round(((x.pct || 0) / maxPct) * 100));
          const col = gColors[i % gColors.length];
          return `
          <div style="display:flex;align-items:center;gap:10px;font-size:12.5px;">
            <span style="width:92px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:var(--text);">${escHtml(x.genre)}</span>
            <div style="flex:1;height:10px;background:#f1f5f9;border-radius:999px;overflow:hidden;">
              <div style="width:${w}%;height:100%;background:${col};border-radius:999px;"></div>
            </div>
            <span style="width:76px;text-align:right;font-variant-numeric:tabular-nums;color:var(--text-secondary);white-space:nowrap;"><strong>${x.count}款</strong> (${x.pct}%)</span>
          </div>`;
        })
        .join("");
    }

    // Genre Doughnut Chart
    if (typeof Chart !== "undefined") {
      const genres = DATA.marketAndCompetitors.weeklyGenreDistribution;
      charts.newGamesGenre = new Chart(document.getElementById("chartNewGamesGenre"), {
        type: "doughnut",
        data: {
          labels: genres.map((g) => `${g.genre} (${g.count}款 · ${g.pct}%)`),
          datasets: [
            {
              data: genres.map((g) => g.count),
              backgroundColor: ["#2563eb", "#7c3aed", "#059669", "#f59e0b", "#0ea5e9", "#ec4899", "#64748b", "#cbd5e1"],
              borderWidth: 2,
              borderColor: "#ffffff"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "56%",
          plugins: { legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11.5 } } } }
        }
      });
    }

    // Genre filter pills for scoped new games list
    const genreCounts = {};
    scopedGames.forEach((g) => {
      const k = g.genre || "其他";
      genreCounts[k] = (genreCounts[k] || 0) + 1;
    });
    const sortedGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]);
    const filterEl = document.getElementById("newGamesGenreFilter");
    filterEl.innerHTML =
      `<button class="pill-btn ${newGamesGenre === "all" ? "active" : ""}" data-ng="all">全部 (${scopedGames.length})</button>` +
      sortedGenres
        .map(([g, cnt]) => `<button class="pill-btn ${newGamesGenre === g ? "active" : ""}" data-ng="${escHtml(g)}">${escHtml(g)} (${cnt})</button>`)
        .join("");

    filterEl.querySelectorAll(".pill-btn").forEach((b) => {
      b.addEventListener("click", () => {
        newGamesGenre = b.dataset.ng;
        filterEl.querySelectorAll(".pill-btn").forEach((x) => x.classList.toggle("active", x.dataset.ng === newGamesGenre));
        renderNewGamesFullList();
      });
    });

    renderNewGamesFullList();
  }

  function renderNewGamesFullList() {
    const all81 = (FULL.landing && FULL.landing.weeklyNew81) || [];
    const baseList = newGamesScope === "weekOnly" ? all81.filter((g) => isLaunchedInPeriod(g.launch)) : all81;
    const q = newGamesSearch.trim().toLowerCase();
    const list = baseList.filter((g) => {
      if (newGamesGenre !== "all" && g.genre !== newGamesGenre) return false;
      if (q && !((g.game || "").toLowerCase().includes(q) || (g.publisher || "").toLowerCase().includes(q))) return false;
      return true;
    });
    document.getElementById("newGamesListCount").textContent = `显示 ${list.length} / ${baseList.length} 款`;
    const maxPlays = Math.max(...list.map((g) => parseWanNum(g.plays)), 1);
    document.getElementById("newGamesFullListWrap").innerHTML = `
      <table>
        <thead><tr><th>#</th><th>游戏名称 (含封面)</th><th>类型</th><th class="num">游玩次数</th><th>上线时间</th><th>入名单周次</th><th>发行 / 研发</th></tr></thead>
        <tbody>
          ${list
            .map((g) => {
              const isUs = (g.publisher || "").includes("FutureBright");
              return `
              <tr class="${isUs ? "highlight-us" : ""}">
                <td>${escHtml(g.rank)}</td>
                <td><div class="game-cell-flex">${renderThumbHtml(getGameImg(g.game), g.game)}<div><strong>${renderPlayLink(g.game)}</strong> ${isUs ? '<span class="tag tag-blue">我方</span>' : ""}</div></div></td>
                <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                ${renderDataBarCell(`<strong>${escHtml(g.plays)}</strong>`, parseWanNum(g.plays), maxPlays, "rgba(37,99,235,0.14)")}
                <td>${escHtml(g.launch)}</td>
                <td>${escHtml(g.week)}</td>
                <td>${escHtml(g.publisher)}</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;
  }

  // ---- VIEW 2: Portfolio ----
  function renderPortfolio() {
    if (typeof Chart !== "undefined") {
      const top8 = [...DATA.portfolio.games].sort((a, b) => b.avgDau - a.avgDau).slice(0, 8);
      charts.gameDau = new Chart(document.getElementById("chartGameDau"), {
        type: "bar",
        data: {
          labels: top8.map((g) => g.name),
          datasets: [
            {
              label: "日均 DAU",
              data: top8.map((g) => g.avgDau),
              backgroundColor: top8.map((g) => (g.crashRate > 2.5 ? "#e11d48" : "#2563eb")),
              borderRadius: 5
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (ctx) => ` 日均 DAU: ${fmtNum(ctx.raw)}` } }
          },
          scales: {
            x: { grid: { color: "#f1f5f9" }, ticks: { callback: (v) => (v / 10000).toFixed(0) + "万" } },
            y: { grid: { display: false } }
          }
        }
      });

      const chef = DATA.portfolio.chefSeries;
      charts.chefCurve = new Chart(document.getElementById("chartChefCurve"), {
        type: "bar",
        data: {
          labels: chef.map((c) => `${c.name} (峰值${c.peakDay})`),
          datasets: [
            { label: "D1 试量", data: chef.map((c) => c.d1), backgroundColor: "#93c5fd", borderRadius: 4 },
            { label: "第二波峰值", data: chef.map((c) => c.peak), backgroundColor: "#2563eb", borderRadius: 4 },
            { label: "末3日均留存", data: chef.map((c) => c.last3Avg), backgroundColor: "#10b981", borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: "top", labels: { boxWidth: 12, font: { size: 11.5 } } },
            tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${fmtNum(ctx.raw)}` } }
          },
          scales: {
            y: { type: "logarithmic", grid: { color: "#f1f5f9" }, ticks: { callback: (v) => (v >= 10000 ? v / 10000 + "万" : v) } },
            x: { grid: { display: false } }
          }
        }
      });

      // 4-Quadrant Portfolio Health Bubble Chart (Avg Min x Avg DAU x Crash Rate)
      const qCanvas = document.getElementById("chartHealthQuadrant");
      if (qCanvas) {
        const qGames = DATA.portfolio.games.filter((g) => g.avgMin !== null && g.avgDau !== null && g.avgDau > 0);
        const pts = qGames.map((g) => {
          const cr = g.crashRate ?? 0;
          const color = cr > 4 ? "rgba(225,29,72,0.78)" : cr >= 2 ? "rgba(217,119,6,0.78)" : "rgba(5,150,105,0.78)";
          const r = Math.max(7, Math.min(24, Math.sqrt((g.weeklyNew || 500) / 1000) * 1.4 + 6));
          let advice = "观察 / 长尾";
          if (cr > 4) advice = "🔧 崩溃率过高，研发优先热修";
          else if (g.avgMin >= 5 && g.avgDau < 5000) advice = "🚀 高粘性待爆，紧盯 D9–D14 窗口";
          else if (g.avgDau >= 5000) advice = "💎 核心主力，保稳定扩系列";
          return { x: g.avgMin, y: g.avgDau, r, name: g.name, weeklyNew: g.weeklyNew, crashRate: cr, advice, bg: color };
        });
        charts.healthQuad = new Chart(qCanvas, {
          type: "bubble",
          data: {
            datasets: [
              {
                label: "我方在架游戏",
                data: pts,
                backgroundColor: pts.map((p) => p.bg),
                borderColor: "#ffffff",
                borderWidth: 1.5
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    const p = ctx.raw;
                    return [
                      ` ${p.name}`,
                      ` 人均时长: ${p.x.toFixed(2)}m | 日均DAU: ${fmtNum(p.y)}`,
                      ` 本周新增: ${fmtNum(p.weeklyNew)} | 崩溃率: ${p.crashRate.toFixed(2)}%`,
                      ` 建议: ${p.advice}`
                    ];
                  }
                }
              }
            },
            scales: {
              x: { title: { display: true, text: "人均游玩时长（分钟 · 越右粘性越高）", font: { size: 12, weight: "600" } }, grid: { color: "#f1f5f9" }, min: 0 },
              y: { type: "logarithmic", title: { display: true, text: "日均 DAU（对数轴 · 越高量级越大）", font: { size: 12, weight: "600" } }, grid: { color: "#f1f5f9" }, ticks: { callback: (v) => (v >= 10000 ? v / 10000 + "万" : v) } }
            }
          }
        });
      }
    }

    renderPortfolioTable();
    renderDailyMatrix();
    renderChefDetails();

    document.getElementById("verifiedRules").innerHTML = DATA.portfolio.mechanismInsights.verified
      .map((t, i) => `<div class="insight-item win"><div class="insight-body"><strong>${i + 1}.</strong> ${t}</div></div>`)
      .join("");

    document.getElementById("refutedRules").innerHTML = DATA.portfolio.mechanismInsights.refuted
      .map((t, i) => `<div class="insight-item"><div class="insight-body"><strong>${i + 1}.</strong> ${t}</div></div>`)
      .join("");
  }

  function renderPortfolioTable() {
    const allGames = DATA.portfolio.games || [];
    const newCnt = allGames.filter((g) => g.isNew || g.wowPct === null).length;
    const pTitle = document.getElementById("portfolioTableTitle");
    if (pTitle) pTitle.textContent = `📋 ① 全部 ${allGames.length} 款在架游戏完整周报明细 (含数据条)`;
    const pAll = document.getElementById("portfolioAllPill");
    if (pAll) pAll.textContent = `全部 (${allGames.length})`;
    const pNew = document.getElementById("portfolioNewPill");
    if (pNew) pNew.textContent = `本周新游 (${newCnt})`;
    const tbody = document.getElementById("portfolioTableBody");
    const extraList = (FULL.weekly && FULL.weekly.gamesFull15) || [];
    const q = portfolioState.search.trim().toLowerCase();

    let list = DATA.portfolio.games.map((g) => {
      const match = extraList.find((e) => e.game && (e.game.includes(g.name) || e.game.includes(g.en)));
      return {
        ...g,
        weekGrowth: match ? match.weekGrowth : "—",
        lastWeekNew: match ? match.lastWeekNew : "—"
      };
    });

    list = list.filter((g) => {
      if (q && !(g.name.toLowerCase().includes(q) || g.en.toLowerCase().includes(q))) return false;
      if (portfolioState.filter === "new") return g.tag === "本周新游";
      if (portfolioState.filter === "crash") return g.crashRate > 2.5;
      if (portfolioState.filter === "drop") return g.wowPct !== null && g.wowPct < 0;
      return true;
    });

    const { sortKey, sortDir } = portfolioState;
    list.sort((a, b) => {
      const av = a[sortKey] ?? -999999;
      const bv = b[sortKey] ?? -999999;
      return sortDir === "asc" ? av - bv : bv - av;
    });

    const maxNew = Math.max(...list.map((g) => g.weeklyNew || 0), 1);
    const maxDauP = Math.max(...list.map((g) => g.avgDau || 0), 1);
    tbody.innerHTML = list
      .map((g) => {
        const wowHtml =
          g.wowPct === null
            ? `<span class="tag tag-violet">新游</span>`
            : `<span class="delta-pill ${g.wowPct >= 0 ? "delta-up" : "delta-down"}">${g.wowPct >= 0 ? "+" : ""}${g.wowPct.toFixed(1)}%</span>`;
        const crashClass = g.crashRate === null || g.crashRate === undefined ? "tag-slate" : g.crashRate >= 4 ? "tag-red" : g.crashRate >= 2.5 ? "tag-amber" : "tag-slate";
        const crashText = g.crashRate === null || g.crashRate === undefined ? "—" : g.crashRate.toFixed(2) + "%";
        const peakHtml = g.peakDau !== null && g.peakDau !== undefined ? `${fmtNum(g.peakDau)} ${g.peakDate ? `<span style="font-size:10.5px;color:var(--text-muted);font-weight:400;">(${g.peakDate})</span>` : ""}` : "—";
        const imgSrc = getGameImg(g.name, g.en);
        return `
        <tr>
          <td>
            <div class="game-cell-flex">
              ${renderThumbHtml(imgSrc, g.name)}
              <div>
                <div class="game-name">${renderPlayLink(g.name, g.en)}</div>
                <div class="game-en">${g.en}</div>
              </div>
            </div>
          </td>
          <td>${g.launch}</td>
          <td class="num">${fmtNum(g.totalPlays)}</td>
          ${renderDataBarCell(fmtNum(g.weeklyNew), g.weeklyNew || 0, maxNew, "rgba(37,99,235,0.14)")}
          <td class="num">${g.weekGrowth}</td>
          <td class="num">${g.sharePct.toFixed(1)}%</td>
          <td class="num">${g.lastWeekNew}</td>
          <td class="num">${wowHtml}</td>
          ${renderDataBarCell(fmtNum(g.avgDau), g.avgDau || 0, maxDauP, "rgba(16,185,129,0.16)")}
          <td class="num">${peakHtml}</td>
          <td class="num">${g.hours !== null ? fmtNum(g.hours) : "—"}</td>
          <td class="num">${g.avgMin !== null ? g.avgMin.toFixed(2) + "m" : "—"}</td>
          <td class="num">${g.sessions !== null && g.sessions !== undefined ? g.sessions.toFixed(2) : "—"}</td>
          <td class="num"><span class="tag ${crashClass}">${crashText}</span></td>
        </tr>`;
      })
      .join("");
  }

  function renderDailyMatrix() {
    const wrap = document.getElementById("dailyMatrixWrap");
    const headers = (FULL.weekly && FULL.weekly.dailyHeaders) || ["游戏", "11-30", "12-01", "12-02", "12-03", "12-04", "12-05"];
    const rows = (FULL.weekly && FULL.weekly.dailyMatrix15) || [];
    const dmTitle = document.getElementById("dailyMatrixTitle");
    if (dmTitle) {
      dmTitle.textContent = `🗓️ ③ 每日明细热力矩阵 (全部 ${rows.length} 款游戏 × ${getShortRange()})`;
    }
    if (!rows.length) {
      wrap.innerHTML = `<div style="padding:14px;color:var(--text-muted);">暂无每日矩阵数据</div>`;
      return;
    }

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            ${headers.map((h, idx) => `<th class="${idx > 0 ? "num" : ""}">${escHtml(h)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((r) => {
              const vals = r.days.map((d) => parseNumericStr(d.dau));
              const maxV = Math.max(...vals, 1);
              return `
              <tr>
                <td><strong>${escHtml(r.game)}</strong></td>
                ${r.days
                  .map((d, idx) => {
                    const ratio = vals[idx] / maxV;
                    const bg = vals[idx] > 0 ? `rgba(37, 99, 235, ${(0.04 + ratio * 0.22).toFixed(2)})` : "transparent";
                    return `
                    <td class="heat-cell" style="background:${bg};">
                      <div class="heat-dau">${escHtml(d.dau || "—")}</div>
                      <div class="heat-plays">${d.plays && d.plays !== "—" ? escHtml(d.plays) + " plays" : ""}</div>
                    </td>`;
                  })
                  .join("")}
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;
  }

  function renderChefDetails() {
    const wrap = document.getElementById("chefTableWrap");
    const rows = (FULL.weekly && FULL.weekly.chefTable) || [];
    if (!rows.length) return;
    const head = rows[0];
    const body = rows.slice(1);
    wrap.innerHTML = `
      <table>
        <thead><tr>${head.map((h, i) => `<th class="${i > 0 ? "num" : ""}">${escHtml(h)}</th>`).join("")}</tr></thead>
        <tbody>
          ${body.map((r) => `<tr>${r.map((c, i) => `<td class="${i > 0 ? "num" : ""}">${escHtml(c)}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>`;
  }

  // ---- VIEW 3: Competitors & Market ----
  function renderCompetitors() {
    const m = DATA.marketAndCompetitors.marketSnapshot;
    const c = DATA.marketAndCompetitors.summaryKpis;

    const mNet = m.weeklyAdded - m.weeklyRemoved;
    document.getElementById("marketKpiGrid").innerHTML = [
      { label: "Playables 全量游戏", val: fmtNum(m.totalGames), badge: `新游累计 ${fmtNum(m.newGamesSinceAug22)}`, type: "neutral" },
      { label: m.weeklyRemovedIsShelfRotate ? "本周新增 / 首页流轮出" : "本周全站新增 / 下架", val: `+${m.weeklyAdded} / -${m.weeklyRemoved}`, badge: `净变化 ${mNet >= 0 ? "+" : ""}${mNet} 款`, type: mNet >= 0 ? "up" : "warn" },
      { label: "34家追踪池在架合计", val: fmtNum(c.poolLiveGames), badge: `本周池内上新 +${c.poolWeeklyAdded}`, type: "up" },
      { label: "本周竞品 Shorts", val: `${c.totalShorts} 条`, badge: `总播放 ${c.totalShortsViews}`, type: "neutral" }
    ]
      .map(
        (x) => `
      <div class="kpi-card" style="cursor:default;">
        <div class="kpi-label">${x.label}</div>
        <div class="kpi-value">${x.val}</div>
        <div class="kpi-bottom"><span class="delta-pill delta-${x.type}">${x.badge}</span></div>
      </div>`
      )
      .join("");

    const pubs = DATA.marketAndCompetitors.publishers;
    if (typeof Chart !== "undefined") {
      const topPubs = pubs.filter((p) => p.liveGames > 0 || p.isUs).slice(0, 12);
      charts.competitors = new Chart(document.getElementById("chartCompetitors"), {
        type: "bar",
        data: {
          labels: topPubs.map((p) => p.name),
          datasets: [
            { label: "在架游戏数", data: topPubs.map((p) => p.liveGames), backgroundColor: topPubs.map((p) => (p.isUs ? "#2563eb" : "#94a3b8")), borderRadius: 4 },
            { label: "本周新上架", data: topPubs.map((p) => p.weeklyNew), backgroundColor: "#f59e0b", borderRadius: 4 }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "top" } },
          scales: { x: { grid: { color: "#f1f5f9" } }, y: { grid: { display: false } } }
        }
      });

      const genres = DATA.marketAndCompetitors.weeklyGenreDistribution;
      charts.genreDist = new Chart(document.getElementById("chartGenreDist"), {
        type: "doughnut",
        data: {
          labels: genres.map((g) => `${g.genre} (${g.count}款)`),
          datasets: [
            {
              data: genres.map((g) => g.count),
              backgroundColor: ["#2563eb", "#7c3aed", "#059669", "#f59e0b", "#0ea5e9", "#ec4899", "#64748b", "#cbd5e1"],
              borderWidth: 2,
              borderColor: "#ffffff"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "58%",
          plugins: { legend: { position: "right", labels: { boxWidth: 11, font: { size: 11.5 } } } }
        }
      });
    }

    renderCompSubtab();
  }

  function renderCompSubtab() {
    const box = document.getElementById("compSubtabContent");
    const searchBar = document.getElementById("compSearchBar");
    const countEl = document.getElementById("compTabCount");
    const hintEl = document.getElementById("compFilterHint");
    const q = compSearch.trim().toLowerCase();

    if (compSubtab === "pubs") {
      searchBar.style.display = "none";
      const pubs = DATA.marketAndCompetitors.publishers;
      const og = (FULL.competitor && FULL.competitor.otherGroups) || {};
      countEl.textContent = `${pubs.length} 家活跃 + 5 家新增池`;
      box.innerHTML = `
        <div class="table-wrap" style="margin-bottom:16px;">
          <table>
            <thead>
              <tr>
                <th>发行商</th><th class="num">在架游戏</th><th class="num">本周新增</th>
                <th class="num">本周 Shorts</th><th class="num">Shorts 总播放</th><th class="num">单条最高</th><th>最近发布 / 备注</th>
              </tr>
            </thead>
            <tbody>
              ${pubs
                .map(
                  (p) => `
                <tr class="${p.isUs ? "highlight-us" : ""}">
                  <td><strong>${p.name}</strong> ${p.isUs ? '<span class="tag tag-blue">我方</span>' : ""}</td>
                  <td class="num">${p.liveGames ? fmtNum(p.liveGames) : "—"}</td>
                  <td class="num">${p.weeklyNew > 0 ? `<span class="tag tag-green">+${p.weeklyNew}</span>` : "0"}</td>
                  <td class="num">${p.shortsLabel}</td>
                  <td class="num">${p.views ? fmtWan(p.views) : "—"}</td>
                  <td class="num">${p.maxView ? fmtWan(p.maxView) : "—"}</td>
                  <td style="font-size:12px;color:var(--text-secondary);">${p.latestShort} · ${p.bestShortTitle}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <div class="muted-box" style="margin-bottom:16px;">
          ${og.unverifiedChannels ? `<div>${escHtml(og.unverifiedChannels)}</div>` : ""}
          ${og.noUpdatesThisWeek ? `<div>${escHtml(og.noUpdatesThisWeek)}</div>` : ""}
          ${og.rssEmpty ? `<div>${escHtml(og.rssEmpty)}</div>` : ""}
        </div>
        <div style="font-size:13.5px;font-weight:700;margin-bottom:8px;">🆕 01b 新增追踪池 (由榜外真金反查补入 5 家)</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>发行商</th><th class="num">库内 / 在架</th><th>最高爆款</th><th>发行风格</th></tr></thead>
            <tbody>
              ${DATA.marketAndCompetitors.newWatchlistPool
                .map(
                  (w) => `
                <tr>
                  <td><strong>${w.name}</strong></td>
                  <td class="num">${w.inLib} / ${w.live}</td>
                  <td>${w.topGame}</td>
                  <td style="font-size:12px;color:var(--text-secondary);">${w.style}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else if (compSubtab === "shorts") {
      searchBar.style.display = "none";
      const shorts = (FULL.competitor && FULL.competitor.bestShorts12) || [];
      countEl.textContent = `共 ${shorts.length} 家最佳 Shorts`;
      box.innerHTML = `
        <div class="shorts-grid">
          ${shorts
            .map((s) => {
              const sImg = getShortImg(s.publisher);
              return `
            <div class="short-card">
              ${renderThumbHtml(sImg, s.publisher + " · " + s.title, "short-thumb")}
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong style="font-size:13px;">${escHtml(s.publisher)}</strong>
                <span class="tag tag-blue">${escHtml(s.views)}</span>
              </div>
              <div class="short-title">${escHtml(s.title)}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:4px;">
                <span style="font-size:11.5px;color:var(--text-muted);">${escHtml(s.meta)}</span>
                ${s.url ? `<a class="ext-link" href="${escHtml(s.url)}" target="_blank" rel="noopener">观看 ↗</a>` : ""}
              </div>
            </div>`;
            })
            .join("")}
        </div>`;
    } else if (compSubtab === "pool38") {
      searchBar.style.display = "flex";
      const all = (FULL.competitor && FULL.competitor.poolGames38) || [];
      const list = all.filter(
        (g) => !q || g.game.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.stat.toLowerCase().includes(q)
      );
      countEl.textContent = `显示 ${list.length} / ${all.length} 款`;
      hintEl.textContent = "按游玩数排序 · 34家追踪池本周新上架";
      box.innerHTML = `
        <div class="table-wrap table-scroll-tall">
          <table>
            <thead><tr><th>#</th><th>游戏名称</th><th>类型</th><th class="num">游玩量</th><th>发行商</th><th>上架日期</th></tr></thead>
            <tbody>
              ${list
                .map((g, idx) => {
                  const isUs = g.publisher.includes("FutureBright");
                  const gImg = getGameImg(g.game);
                  const m = String(g.stat || "").match(/^([^\d<—]+?)\s*([<\d.,]+万?.*?)?(?:游玩)?$/);
                  const genre = m && m[1] ? m[1].trim() : "—";
                  const plays = m && m[2] ? m[2].replace(/游玩$/, "").trim() : String(g.stat || "—");
                  return `
                  <tr class="${isUs ? "highlight-us" : ""}">
                    <td>${idx + 1}</td>
                    <td><div class="game-cell-flex">${renderThumbHtml(gImg, g.game)}<div><strong>${renderPlayLink(g.game)}</strong> ${isUs ? '<span class="tag tag-blue">我方</span>' : ""}</div></div></td>
                    <td><span class="tag tag-slate">${escHtml(genre)}</span></td>
                    <td class="num"><strong>${escHtml(plays)}</strong></td>
                    <td>${escHtml(g.publisher)}</td>
                    <td>${escHtml(g.date)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else if (compSubtab === "market81") {
      searchBar.style.display = "flex";
      const all = (FULL.landing && FULL.landing.weeklyNew81) || [];
      const list = all.filter(
        (g) => !q || g.game.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q)
      );
      countEl.textContent = `显示 ${list.length} / ${all.length} 款`;
      hintEl.textContent = "Playables 全站 2026-12-06 快照本周全部新游清单";
      box.innerHTML = `
        <div class="table-wrap table-scroll-tall">
          <table>
            <thead><tr><th>#</th><th>游戏名称</th><th>类型</th><th class="num">游玩次数</th><th>上线时间</th><th>入名单周次</th><th>发行/研发</th></tr></thead>
            <tbody>
              ${list
                .map((g) => {
                  const isUs = (g.publisher || "").includes("FutureBright");
                  const gImg = getGameImg(g.game);
                  return `
                  <tr class="${isUs ? "highlight-us" : ""}">
                    <td>${escHtml(g.rank)}</td>
                    <td><div class="game-cell-flex">${renderThumbHtml(gImg, g.game)}<div><strong>${renderPlayLink(g.game)}</strong> ${isUs ? '<span class="tag tag-blue">我方</span>' : ""}</div></div></td>
                    <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                    <td class="num">${escHtml(g.plays)}</td>
                    <td>${escHtml(g.launch)}</td>
                    <td>${escHtml(g.week)}</td>
                    <td>${escHtml(g.publisher)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else if (compSubtab === "cross10") {
      searchBar.style.display = "none";
      const list = (FULL.landing && FULL.landing.crossPlatform10) || [];
      countEl.textContent = `共 ${list.length} 款跨平台核查`;
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>#</th><th>游戏 / 发行商</th><th>类型</th><th class="num">Playables游玩</th><th>其他平台同款</th><th>他平台上线与检索说明</th><th>平台流量/热度</th></tr></thead>
            <tbody>
              ${list
                .map(
                  (g) => `
                <tr>
                  <td>${escHtml(g.rank)}</td>
                  <td><div class="game-cell-flex">${renderThumbHtml(getGameImg(g.game), g.game)}<div><div class="game-name">${renderPlayLink(g.game)}</div><div class="game-en">${escHtml(g.publisher)}</div></div></div></td>
                  <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                  <td class="num">${escHtml(g.plays)}</td>
                  <td><span class="tag ${g.matchStatus.includes("✓") ? "tag-green" : g.matchStatus.includes("★") ? "tag-violet" : "tag-slate"}">${escHtml(g.matchStatus)}</span></td>
                  <td style="font-size:12px;max-width:340px;">${escHtml(g.otherLaunch).replace(/\n/g, "<br/>")}</td>
                  <td style="font-size:12px;">${escHtml(g.otherTraffic)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    }
  }

  // ---- VIEW 4: TOP10 Tracker ----
  function renderTop10() {
    const t = DATA.top10Tracker;
    document.getElementById("top10KpiGrid").innerHTML = [
      { label: "近6期进榜去重款数", val: t.kpis.totalEntered, badge: `仍在架 ${t.kpis.stillLive} (下架率 ${t.kpis.removalRate})`, type: "neutral" },
      { label: "累计增量王", val: "413万", badge: "ASMR清洁大师 (×138.7)", type: "up" },
      { label: "日均增速王", val: "27.5万/天", badge: "快去厕所！ (×56.0)", type: "up" },
      { label: "榜外真金 (漏网 50万+)", val: `${t.kpis.hiddenGemsCount} 款`, badge: `合计 ${t.kpis.hiddenGemsTotalPlays} · 占爆款61%`, type: "warn" }
    ]
      .map(
        (x) => `
      <div class="kpi-card" style="cursor:default;">
        <div class="kpi-label">${x.label}</div>
        <div class="kpi-value">${x.val}</div>
        <div class="kpi-bottom"><span class="delta-pill delta-${x.type}">${x.badge}</span></div>
      </div>`
      )
      .join("");

    if (typeof Chart !== "undefined") {
      charts.top10Speed = new Chart(document.getElementById("chartTop10Speed"), {
        type: "bar",
        data: {
          labels: t.longWindowTop.map((g) => g.name),
          datasets: [
            {
              label: "日均增量 (万/天)",
              data: t.longWindowTop.map((g) => g.dailyAvg),
              backgroundColor: t.longWindowTop.map((g) => (g.isUs ? "#2563eb" : g.status.includes("下架") ? "#e11d48" : "#10b981")),
              borderRadius: 5
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` 日均增量: ${ctx.raw} 万/天` } } },
          scales: { x: { grid: { color: "#f1f5f9" }, ticks: { callback: (v) => v + "万" } }, y: { grid: { display: false } } }
        }
      });

      charts.blindspot = new Chart(document.getElementById("chartBlindspot"), {
        type: "doughnut",
        data: {
          labels: ["进入周 TOP10 (28款 · 39%)", "榜外真金漏网 (44款 · 61%)"],
          datasets: [{ data: [t.kpis.top10CoveredOver500k, t.kpis.hiddenGemsCount], backgroundColor: ["#2563eb", "#f59e0b"], borderWidth: 2, borderColor: "#ffffff" }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: "60%", plugins: { legend: { position: "bottom" } } }
      });
    }

    // Build Week Picker buttons for history subtab
    const histObj = (FULL.top10 && FULL.top10.weeklyHistory6) || {};
    const weeks = Object.keys(histObj).sort().reverse();
    if (weeks.length && !histObj[top10SelectedWeek]) top10SelectedWeek = weeks[0];
    const picker = document.getElementById("top10WeekPicker");
    picker.innerHTML = weeks
      .map((w) => `<button class="pill-btn ${w === top10SelectedWeek ? "active" : ""}" data-wk="${w}">${w}</button>`)
      .join("");
    picker.querySelectorAll(".pill-btn").forEach((b) => {
      b.addEventListener("click", () => {
        top10SelectedWeek = b.dataset.wk;
        picker.querySelectorAll(".pill-btn").forEach((x) => x.classList.toggle("active", x.dataset.wk === top10SelectedWeek));
        renderTop10Subtab();
      });
    });

    renderTop10Subtab();

    document.getElementById("top10Observations").innerHTML = t.observations
      .map((obs, i) => `<div class="insight-item"><div class="insight-body"><strong>观察 ${i + 1}：</strong>${obs}</div></div>`)
      .join("");
  }

  function renderTop10Subtab() {
    const container = document.getElementById("top10TableContainer");
    const countEl = document.getElementById("top10RowCount");
    const picker = document.getElementById("top10WeekPicker");
    const q = top10Search.trim().toLowerCase();

    picker.style.display = top10Subtab === "history" ? "flex" : "none";

    if (top10Subtab === "long") {
      const all = (FULL.top10 && FULL.top10.longWindow50) || [];
      const list = all.filter(
        (g) => !q || g.game.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q)
      );
      countEl.textContent = `显示 ${list.length} / ${all.length} 款`;
      const maxDaily = Math.max(...list.map((g) => parseWanNum(g.dailyAvg)), 1);
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>#</th><th>期次</th><th>游戏 / 发行商</th><th>类型</th>
              <th class="num">当时</th><th class="num">现在</th><th class="num">增量</th><th class="num">倍数</th>
              <th>窗口</th><th class="num">日均增量</th><th>全站排名 / 状态</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((g, idx) => {
                const isUs = (g.publisher || "").includes("FutureBright");
                return `
                <tr class="${isUs ? "highlight-us" : ""}">
                  <td>${idx + 1}</td>
                  <td>${escHtml(g.week)}</td>
                  <td><div class="game-name">${renderPlayLink(g.game)} ${isUs ? '<span class="tag tag-blue">我方</span>' : ""}</div><div class="game-en">${escHtml(g.publisher)}</div></td>
                  <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                  <td class="num">${escHtml(g.initial)}</td>
                  <td class="num">${escHtml(g.current)}</td>
                  <td class="num">${escHtml(g.delta)}</td>
                  <td class="num"><span class="tag tag-green">${escHtml(g.mult)}</span></td>
                  <td>${escHtml(g.window)}</td>
                  ${renderDataBarCell(`<strong>${escHtml(g.dailyAvg)}</strong>`, parseWanNum(g.dailyAvg), maxDaily, "rgba(16,185,129,0.18)")}
                  <td><span class="tag ${g.status === "在架" ? "tag-green" : "tag-red"}">${escHtml(g.siteRank)} · ${escHtml(g.status)}</span></td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>`;
    } else if (top10Subtab === "gems") {
      const all = (FULL.top10 && FULL.top10.hiddenGems44) || [];
      const list = all.filter(
        (g) => !q || g.game.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q)
      );
      countEl.textContent = `显示 ${list.length} / ${all.length} 款`;
      const maxGemPlays = Math.max(...list.map((g) => parseWanNum(g.plays)), 1);
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>#</th><th>榜外真金游戏 (从未进周TOP10)</th><th class="num">累计游玩</th><th class="num">日均起量</th><th>类型</th><th>上线</th><th>在架天数</th><th>发行方</th></tr>
          </thead>
          <tbody>
            ${list
              .map((g) => {
                const isUs = (g.publisher || "").includes("FutureBright");
                return `
                <tr class="${isUs ? "highlight-us" : ""}">
                  <td>${escHtml(g.rank)}</td>
                  <td><strong>${renderPlayLink(g.game)}</strong> ${isUs ? '<span class="tag tag-blue">我方</span>' : ""}</td>
                  ${renderDataBarCell(`<strong>${escHtml(g.plays)}</strong>`, parseWanNum(g.plays), maxGemPlays, "rgba(245,158,11,0.20)")}
                  <td class="num"><span class="tag tag-amber">${escHtml(g.dailyAvg)}</span></td>
                  <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                  <td>${escHtml(g.launch)}</td>
                  <td>${escHtml(g.liveDays)}</td>
                  <td>${escHtml(g.publisher)}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>`;
    } else if (top10Subtab === "history") {
      const histObj = (FULL.top10 && FULL.top10.weeklyHistory6) || {};
      const all = histObj[top10SelectedWeek] || [];
      const list = all.filter(
        (g) => !q || g.game.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q)
      );
      countEl.textContent = `${top10SelectedWeek} 期 · ${list.length} 款`;
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>#</th><th>游戏 / 发行商</th><th>类型</th><th class="num">当时</th><th class="num">现在(12-06)</th><th class="num">增量</th><th class="num">倍数</th><th>窗口</th><th class="num">日均增量</th><th>排名 / 状态</th></tr>
          </thead>
          <tbody>
            ${list
              .map((g) => {
                const isUs = (g.publisher || "").includes("FutureBright");
                return `
                <tr class="${isUs ? "highlight-us" : ""}">
                  <td>${escHtml(g.rank)}</td>
                  <td><div class="game-name">${renderPlayLink(g.game)} ${isUs ? '<span class="tag tag-blue">我方</span>' : ""}</div><div class="game-en">${escHtml(g.publisher)}</div></td>
                  <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                  <td class="num">${escHtml(g.initial)}</td>
                  <td class="num">${escHtml(g.current)}</td>
                  <td class="num">${escHtml(g.delta)}</td>
                  <td class="num"><span class="tag tag-green">${escHtml(g.mult)}</span></td>
                  <td>${escHtml(g.window)}</td>
                  <td class="num">${escHtml(g.dailyAvg)}</td>
                  <td><span class="tag ${g.status === "在架" ? "tag-green" : "tag-red"}">${escHtml(g.siteRank)} · ${escHtml(g.status)}</span></td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>`;
    } else {
      const all = (FULL.top10 && FULL.top10.baseline10) || [];
      const list = all.filter(
        (g) => !q || g.game.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q)
      );
      countEl.textContent = `本期基线 ${list.length} 款`;
      container.innerHTML = `
        <table>
          <thead><tr><th>#</th><th>本期新游 (12-06 基线)</th><th>发行商</th><th>类型</th><th class="num">当前游玩</th><th>全站排名 / 状态</th></tr></thead>
          <tbody>
            ${list
              .map(
                (g, i) => `
              <tr>
                <td>#${i + 1}</td>
                <td><div class="game-cell-flex">${renderThumbHtml(getGameImg(g.game), g.game)}<strong>${renderPlayLink(g.game)}</strong></div></td>
                <td>${escHtml(g.publisher)}</td>
                <td><span class="tag tag-slate">${escHtml(g.genre)}</span></td>
                <td class="num">${escHtml(g.current)}</td>
                <td><span class="tag tag-green">${escHtml(g.siteRank)} · ${escHtml(g.status)}</span></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`;
    }
  }

  // ---- VIEW 5: Listing Pipeline ----
  function renderListing() {
    const l = DATA.listing;
    const qTitle = document.getElementById("listingQueueTitle");
    if (qTitle) qTitle.textContent = `⏳ ① 当前审核队列 (全部 ${l.inReviewCount} 个版本 · ${l.inReviewGames} 款游戏)`;
    const qSub = document.getElementById("listingQueueSub");
    if (qSub) qSub.textContent = `进度条基准：首版/更新慢线统一 ${l.slowLineDays} 天 · 数据截至 ${l.asOf}`;
    const qBadge = document.getElementById("listingQueueBadge");
    if (qBadge) {
      const overCnt = (l.queue || []).filter((x) => x.waited >= l.slowLineDays).length;
      qBadge.textContent = `${overCnt} 款超慢线 · ${l.rejectedPendingCount} 款待整改驳回`;
    }
    const firstCnt = (l.queue || []).filter((q) => String(q.version || "").includes("首版")).length;
    const updCnt = (l.queue || []).length - firstCnt;
    document.getElementById("listingKpiGrid").innerHTML = [
      { label: "已上线游戏", val: `${l.liveCount} 款`, badge: `总追踪 ${l.totalGames} 款 / ${l.totalVersions} 版本`, type: "up" },
      { label: "审核中版本", val: `${l.inReviewCount} 个`, badge: `${l.inReviewGames} 款游戏等待中 (${firstCnt}首版+${updCnt}更新)`, type: "neutral" },
      { label: "已驳回待重提", val: `${l.rejectedPendingCount} 款`, badge: "连续 12 天零驳回 · Coffee Bar 已重提", type: "up" },
      { label: "净审核中位时长", val: `首${l.medianFirstReview}天 / 更${l.medianUpdateReview}天`, badge: `慢线统一按 ${l.slowLineDays} 天排期`, type: "warn" }
    ]
      .map(
        (x) => `
      <div class="kpi-card" style="cursor:default;">
        <div class="kpi-label">${x.label}</div>
        <div class="kpi-value">${x.val}</div>
        <div class="kpi-bottom"><span class="delta-pill delta-${x.type}">${x.badge}</span></div>
      </div>`
      )
      .join("");

    document.getElementById("listingQueueList").innerHTML = l.queue
      .map((item) => {
        const pct = Math.min(100, Math.round((item.waited / l.slowLineDays) * 100));
        const isSoon = item.status === "即将过审";
        const barColor = isSoon ? "#10b981" : "#2563eb";
        return `
        <div style="border:1px solid var(--border);border-radius:10px;padding:11px 14px;background:#fcfdff;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <div>
              <strong>${item.game}</strong>
              <span class="tag ${item.version.includes("首版") ? "tag-violet" : "tag-blue"}" style="margin-left:6px;">${item.version}</span>
              <span class="tag tag-slate" style="margin-left:4px;">${item.purpose}</span>
            </div>
            <span class="tag ${isSoon ? "tag-green" : "tag-slate"}">${item.status} · 预计 ${item.eta}</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${barColor};"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-muted);margin-top:5px;">
            <span>提审：${item.submitted} · 已等 ${item.waited} 天 / 慢线 ${l.slowLineDays} 天</span>
            <span>${item.bucket}</span>
          </div>
        </div>`;
      })
      .join("");

    document.getElementById("recentLaunchesList").innerHTML = l.recentLaunches
      .map(
        (g) => `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.8px;padding:7px 10px;background:var(--emerald-soft);border-radius:8px;">
        <strong>${g.game}</strong>
        <span style="color:var(--emerald);font-weight:600;">${g.date} 上线 · 净审 ${g.netDays} 天</span>
      </div>`
      )
      .join("");

    document.getElementById("listingTakeaways").innerHTML = l.keyTakeaways
      .map((t, i) => `<div class="insight-item"><div class="insight-body"><strong>${i + 1}.</strong> ${t}</div></div>`)
      .join("");

    renderListingSubtab();
  }

  function renderListingSubtab() {
    const box = document.getElementById("listingSubtabContent");
    const countEl = document.getElementById("listingTabCount");
    const fl = FULL.listing || {};

    if (listingSubtab === "rejections") {
      const list = fl.rejections12 || [];
      countEl.textContent = `全部 ${list.length} 条历史驳回与重提记录`;
      box.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>游戏 / 版本</th><th>驳回日</th><th>重提日</th><th class="num">原始→净(天)</th><th>结果</th></tr></thead>
            <tbody>
              ${list
                .map((r) => {
                  const isBad = (r.result || "").includes("驳") || (r.result || "").includes("待");
                  return `
                  <tr class="${isBad ? "highlight-us" : ""}">
                    <td><strong>${escHtml(r.game).replace(/\n/g, " · ")}</strong></td>
                    <td>${escHtml(r.rejectDate)}</td>
                    <td>${escHtml(r.resubmitDate)}</td>
                    <td class="num">${escHtml(r.daysCompare)}</td>
                    <td><span class="tag ${isBad ? "tag-red" : "tag-green"}">${escHtml(r.result)}</span></td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else if (listingSubtab === "status21") {
      const list = fl.status21 || [];
      countEl.textContent = `全部 ${list.length} 款游戏版本轨迹`;
      box.innerHTML = `
        <div class="table-wrap table-scroll-tall">
          <table>
            <thead><tr><th>#</th><th>游戏</th><th>当前状态</th><th>最近上线</th><th>完整版本轨迹</th></tr></thead>
            <tbody>
              ${list
                .map(
                  (g, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td><strong>${escHtml(g.game).replace(/\n/g, " · ")}</strong></td>
                  <td>${escHtml(g.status)}</td>
                  <td>${escHtml(g.latestLaunch)}</td>
                  <td style="font-size:12px;color:var(--text-secondary);">${escHtml(g.trajectory)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
    } else {
      const list = fl.netDurations29 || [];
      countEl.textContent = `全部 ${list.length} 个过审版本 (紫=新游首版 / 蓝=版本更新)`;
      box.innerHTML = `
        <div style="max-height:520px;overflow-y:auto;padding-right:6px;">
          ${list
            .map((d) => {
              const isFirst = (d.versionType || "").includes("首版");
              const color = isFirst ? "#7c3aed" : "#2563eb";
              return `
              <div class="dur-row">
                <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escHtml(d.label)}">
                  ${escHtml(d.label)}
                </div>
                <div class="dur-bar-bg">
                  <div class="dur-bar-fill" style="${escHtml(d.widthStyle || "width:50%")};background:${color};"></div>
                </div>
                <div style="text-align:right;font-variant-numeric:tabular-nums;">
                  <span class="tag ${isFirst ? "tag-violet" : "tag-blue"}" style="margin-right:4px;">${isFirst ? "首版" : "更新"}</span>
                  <strong>${escHtml(d.valText)}</strong>
                </div>
              </div>`;
            })
            .join("")}
        </div>`;
    }
  }

  // ---- VIEW 6: Sourcing ----
  function renderSourcing() {
    const s = DATA.sourcing;
    document.getElementById("tracksGrid").innerHTML = s.tracks
      .map(
        (tr) => `
      <div class="card">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="tag tag-${tr.color}">赛道 ${tr.num}</span>
          <strong style="font-size:14px;">${tr.title}</strong>
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);">${tr.ref}</div>
      </div>`
      )
      .join("");

    renderFeaturedPicks();
    renderCandidatesTable();

    // Supply vs Hidden Gems Genre Comparison Chart
    if (typeof Chart !== "undefined") {
      const sdCanvas = document.getElementById("chartSupplyDemand");
      if (sdCanvas) {
        const genresList = ["模拟", "街机", "动作", "益智", "竞速", "RPG/策略"];
        const supplyDist = DATA.marketAndCompetitors.weeklyGenreDistribution || [];
        const gemsAll = (FULL.top10 && FULL.top10.hiddenGems44) || [];
        const gemsTotal = Math.max(1, gemsAll.length);
        const supplyPcts = genresList.map((gn) => {
          const hit = supplyDist.find((x) => x.genre === gn || (gn === "RPG/策略" && x.genre.includes("策略")));
          return hit ? hit.pct : 0;
        });
        const gemPcts = genresList.map((gn) => {
          const cnt = gemsAll.filter((x) => x.genre === gn || (gn === "RPG/策略" && (x.genre || "").includes("策略"))).length;
          return Number(((cnt / gemsTotal) * 100).toFixed(1));
        });
        charts.supplyDemand = new Chart(sdCanvas, {
          type: "bar",
          data: {
            labels: genresList,
            datasets: [
              { label: "全站新游供给占比 (%)", data: supplyPcts, backgroundColor: "#93c5fd", borderRadius: 5 },
              { label: `榜外真金起量占比 (${gemsAll.length}款 %)`, data: gemPcts, backgroundColor: "#f59e0b", borderRadius: 5 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "top" },
              tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}%` } }
            },
            scales: {
              y: { beginAtZero: true, grid: { color: "#f1f5f9" }, ticks: { callback: (v) => v + "%" } },
              x: { grid: { display: false } }
            }
          }
        });
      }
    }

    document.getElementById("avoidListContainer").innerHTML = s.avoidList
      .map(
        (a) => `
      <div class="insight-item risk-high">
        <div class="insight-head">
          <span class="insight-title">${a.type}</span>
          <span class="tag tag-red">避开</span>
        </div>
        <div class="insight-body">代表：${a.example}<br/>原因：${a.reason}</div>
      </div>`
      )
      .join("");
  }

  function renderFeaturedPicks() {
    const rawFeatured = (FULL.sourcing && FULL.sourcing.featured8) || [];
    const list = DATA.sourcing.featuredPicks.filter((p) => {
      if (pickPriority === "all") return true;
      if (pickPriority === "NEW") return !!p.isNewThisWeek;
      return p.priority === pickPriority;
    });
    document.getElementById("featuredPicksGrid").innerHTML = list
      .map((p) => {
        const pTag = p.priority === "P0" ? "tag-red" : p.priority === "P1" ? "tag-blue" : "tag-slate";
        const match = rawFeatured.find((rf) => rf.text && rf.text.toLowerCase().includes(p.name.toLowerCase()));
        const url = p.url || (match ? match.url : "");
        const cover = getGameImg(p.name);
        const newBadge = p.isNewThisWeek ? `<span class="tag tag-violet" style="font-weight:700;">🆕 本周新推荐</span>` : "";
        const scoreHtml = p.fitScore ? `<span class="tag tag-green">适配 ${p.fitScore}分</span>` : "";
        return `
        <div class="pick-card ${p.priority === "P0" ? "p0" : ""}">
          ${renderThumbHtml(cover, p.name + " (" + p.track + ")", "pick-cover")}
          <div class="pick-head">
            <strong style="font-size:14.5px;">${p.name}</strong>
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">${newBadge}${scoreHtml}<span class="tag ${pTag}">${p.priority}</span></div>
          </div>
          <div class="pick-meta">
            <span>${p.platform}</span><span>·</span><strong>${p.rating}</strong><span>(${p.votes} 票)</span>
            <span class="tag ${p.engine === "HTML5" ? "tag-green" : "tag-amber"}">${p.engine}</span>
            <span class="tag ${p.fit.includes("竖屏") || p.fit.includes("双适配") ? "tag-violet" : "tag-slate"}">${p.fit}</span>
          </div>
          <div style="font-size:12px;color:var(--primary);font-weight:600;">命中赛道：${p.track}</div>
          ${p.benchmark ? `<div style="font-size:11.5px;color:var(--emerald);background:var(--emerald-soft);padding:5px 8px;border-radius:6px;">📈 ${escHtml(p.benchmark)}</div>` : ""}
          <div class="pick-reason">${p.reason}</div>
          ${(url || p.ytUrl) ? `<div style="margin-top:auto;padding-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;">${url ? `<a class="ext-link" href="${escHtml(url)}" target="_blank" rel="noopener">打开原游戏试玩 ↗</a>` : "<span></span>"}${p.ytUrl ? `<a class="ext-link" href="${escHtml(p.ytUrl)}" target="_blank" rel="noopener" title="${escHtml(p.ytTitle || "")}" style="color:#dc2626;font-weight:600;background:#fef2f2;padding:3px 9px;border-radius:999px;font-size:12px;">▶ 最高播玩法${p.ytViews ? ` (${escHtml(p.ytViews)})` : ""} ↗</a>` : ""}</div>` : ""}
        </div>`;
      })
      .join("");
  }

  function renderCandidatesTable() {
    const all = (FULL.sourcing && FULL.sourcing.candidates26) || [];
    const q = candidateSearch.trim().toLowerCase();
    const list = all.filter((c) => {
      if (q && !((c.game || "").toLowerCase().includes(q) || (c.engine || "").toLowerCase().includes(q) || (c.track || "").toLowerCase().includes(q))) return false;
      if (candidateFilter === "all") return true;
      if (candidateFilter === "FIT80") return Number(c.fitScore || 0) >= 80;
      if (candidateFilter === "HTML5") return (c.engine || "").toUpperCase().includes("HTML5");
      return c.source === candidateFilter;
    });
    document.getElementById("candidatesTableBody").innerHTML = list
      .map((c) => {
        const score = Number(c.fitScore || 0);
        const sTag = score >= 90 ? "tag-green" : score >= 80 ? "tag-blue" : score >= 60 ? "tag-amber" : "tag-red";
        const isAvoid = String(c.track || "").includes("🚫");
        const ori = c.orientation && c.orientation !== "—" ? c.orientation.replace("Landscape / Portrait", "双屏").replace("Portrait", "竖屏").replace("Landscape", "横屏") : "—";
        const nameHtml = c.url ? `<a class="ext-link" href="${escHtml(c.url)}" target="_blank" rel="noopener">${escHtml(c.game)} ↗</a>` : `<strong>${escHtml(c.game)}</strong>`;
        return `
      <tr>
        <td>${escHtml(c.rank)}</td>
        <td>${nameHtml}</td>
        <td class="num"><span class="tag ${sTag}">${score}分</span></td>
        <td><span class="tag ${isAvoid ? "tag-red" : "tag-slate"}">${escHtml(c.track || "—")}</span></td>
        <td class="num"><strong>★${escHtml(c.rating)}</strong> <span style="font-size:11px;color:var(--text-muted);">(${escHtml(c.votes)})</span></td>
        <td><span class="tag ${(c.engine || "").includes("HTML5") ? "tag-green" : "tag-slate"}">${escHtml(c.engine)}</span> <span style="font-size:11px;color:var(--text-muted);">${escHtml(ori)}</span></td>
        <td><span class="tag ${c.source === "Roblox" ? "tag-red" : c.source === "CG" ? "tag-violet" : "tag-blue"}">${escHtml(c.source)}</span></td>
      </tr>`;
      })
      .join("");
  }

  // ---- Markdown Weekly Summary Export ----
  function generateWeeklyMarkdown() {
    const m = DATA.meta;
    const kpis = DATA.executiveKpis.map((k) => `- **${k.label}**：${k.value}（${k.delta}｜${k.sub}）`).join("\n");
    const wins = DATA.executiveHighlights.wins.map((w) => `- **${w.title}**：${w.detail}`).join("\n");
    const risks = DATA.executiveHighlights.risks.map((r) => `- **${r.title}**：${r.detail}`).join("\n");
    const actions = DATA.actionItems.map((a) => `- [${a.priority}] (${a.owner}) ${a.title}`).join("\n");
    return `# YouTube Playables 周报汇总 (${m.weekLabel})

> 统计周期：${m.period}
> 口径说明：${m.dataNotes}

## 一、核心经营指标
${kpis}

## 二、本周核心亮点
${wins}

## 三、风险与阻断预警
${risks}

## 四、下周重点待办 (Action Items)
${actions}
`;
  }

  function renderAll() {
    destroyCharts();
    renderMeta();
    renderOverview();
    renderHotRef();
    renderNewGames();
    renderPortfolio();
    renderCompetitors();
    renderTop10();
    renderListing();
    renderSourcing();
    renderClassics();
  }

  let classicsFilter = "all";
  let classicsYear = "all";
  let classicsSearch = "";

  function renderClassics() {
    const data = window.CLASSIC_HITS_DATA;
    if (!data || !data.items) return;
    const sum = data.summary || {};
    const navB = document.getElementById("navBadgeClassics");
    if (navB) navB.textContent = `${data.items.length}款`;

    const kpiGrid = document.getElementById("classicsKpiGrid");
    if (kpiGrid) {
      kpiGrid.innerHTML = [
        { label: "历史顶流标的", val: `${sum.total || data.items.length} 款`, badge: `Roblox ${sum.robloxCount} 款 + H5 ${sum.h5Count} 款`, type: "neutral" },
        { label: "P0 立刻立项", val: `${sum.p0Count} 款`, badge: "适配分 ≥ 95 · 短局低联网", type: "up" },
        { label: "契合我方/当季基因", val: `${sum.dnaMatchCount} 款`, badge: "Chef / +1肌肉 / 布娃娃风口", type: "warn" },
        { label: "Playables 站内核查", val: "0 原版", badge: `已比对 ${fmtNum(data.verifiedAgainstPlayables || 3503)} 款全库`, type: "up" }
      ].map((k) => `
        <div class="kpi-card" style="cursor:default;">
          <div class="kpi-label">${k.label}</div>
          <div class="kpi-value" style="font-size:22px;">${k.val}</div>
          <div class="kpi-bottom"><span class="delta-pill delta-${k.type}">${k.badge}</span></div>
        </div>`).join("");
    }

    const yearMatched = data.items.filter((it) => {
      const y = String(it.year || "");
      if (classicsYear === "all") return true;
      if (classicsYear === "pre2020") return y < "2020";
      return y === classicsYear;
    });

    // Dynamically update filter pill counts for the selected year
    const pillLabels = {
      all: `全部 (${yearMatched.length})`,
      Roblox: `🎮 Roblox (${yearMatched.filter((x) => x.platform === "Roblox").length})`,
      H5: `🌐 H5 (${yearMatched.filter((x) => x.platform.startsWith("H5")).length})`,
      P0: `🔥 P0 立项 (${yearMatched.filter((x) => x.priority === "P0").length})`,
      DNA: `🎯 契合我方/风口 (${yearMatched.filter((x) => x.dnaTag.includes("我方") || x.dnaTag.includes("风口")).length})`
    };
    document.querySelectorAll("#classicsFilter .pill-btn").forEach((b) => {
      if (pillLabels[b.dataset.cf]) b.textContent = pillLabels[b.dataset.cf];
    });

    const q = classicsSearch.trim().toLowerCase();
    const list = yearMatched.filter((it) => {
      if (classicsFilter === "Roblox" && it.platform !== "Roblox") return false;
      if (classicsFilter === "H5" && !it.platform.startsWith("H5")) return false;
      if (classicsFilter === "P0" && it.priority !== "P0") return false;
      if (classicsFilter === "DNA" && !(it.dnaTag.includes("我方") || it.dnaTag.includes("风口"))) return false;
      if (q) {
        const hay = `${it.name} ${it.cnName} ${it.year} ${it.genre} ${it.dnaTag} ${it.whyClassic} ${it.whyPlayables} ${it.adaptPlan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grid = document.getElementById("classicsGrid");
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-muted);">未匹配到符合条件的历史爆款</div>`;
      return;
    }
    grid.innerHTML = list.map((it) => {
      const pTag = it.priority === "P0" ? "tag-red" : it.priority === "P1" ? "tag-blue" : "tag-slate";
      const platTag = it.platform === "Roblox" ? "tag-violet" : "tag-blue";
      return `
      <div class="pick-card ${it.priority === "P0" ? "p0" : ""}">
        ${renderThumbHtml(it.cover, `${it.name} · ${it.cnName}`, "pick-cover")}
        <div class="pick-head">
          <div>
            <strong style="font-size:14.5px;">${escHtml(it.name)}</strong>
            <div style="font-size:11.5px;color:var(--text-muted);">${escHtml(it.cnName)} · ${escHtml(it.year)}年上线</div>
          </div>
          <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
            <span class="tag tag-green">适配 ${it.fitScore}分</span>
            <span class="tag ${pTag}">${it.priority}</span>
          </div>
        </div>
        <div class="pick-meta">
          <span class="tag ${platTag}">${escHtml(it.platform)}</span>
          <span class="tag tag-amber" style="font-weight:700;">🏆 ${escHtml(it.scaleLabel)}</span>
          <span class="tag tag-slate">${escHtml(it.genre)}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;margin:2px 0;">
          <span class="tag tag-green">✅ Playables 0 原版</span>
          <span class="tag tag-violet">🎯 ${escHtml(it.dnaTag)}</span>
          <span style="color:var(--text-muted);">⏱ ${escHtml(it.session)} · 🕹 ${escHtml(it.control)}</span>
        </div>
        <div style="font-size:12px;color:var(--text-secondary);line-height:1.55;background:#f8fafc;padding:7px 9px;border-radius:6px;">
          <div><strong>🔥 历史成绩：</strong>${escHtml(it.whyClassic)}</div>
          <div style="margin-top:4px;"><strong>📈 为何适配 Playables：</strong>${escHtml(it.whyPlayables)}</div>
          <div style="margin-top:4px;color:var(--primary);"><strong>🛠 移植改造要点：</strong>${escHtml(it.adaptPlan)}</div>
        </div>
        <div style="margin-top:auto;padding-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #f1f5f9;">
          <a class="ext-link" href="${escHtml(it.url)}" target="_blank" rel="noopener">打开原游戏体验 ↗</a>
          ${it.ytUrl ? `<a class="ext-link" href="${escHtml(it.ytUrl)}" target="_blank" rel="noopener" title="${escHtml(it.ytTitle || "")}" style="color:#dc2626;font-weight:600;background:#fef2f2;padding:3px 9px;border-radius:999px;font-size:12px;">▶ 最高播玩法${it.ytViews ? ` (${escHtml(it.ytViews)})` : ""} ↗</a>` : ""}
        </div>
      </div>`;
    }).join("");
  }

  document.querySelectorAll("#classicsFilter .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#classicsFilter .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      classicsFilter = btn.dataset.cf;
      renderClassics();
    });
  });
  const classicsYearEl = document.getElementById("classicsYearFilter");
  if (classicsYearEl) {
    classicsYearEl.addEventListener("change", (e) => {
      classicsYear = e.target.value;
      renderClassics();
    });
  }
  const classicsSearchEl = document.getElementById("classicsSearch");
  if (classicsSearchEl) {
    classicsSearchEl.addEventListener("input", (e) => {
      classicsSearch = e.target.value;
      renderClassics();
    });
  }

  // ---- Wire Events ----
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("#newGamesScopeToggle .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#newGamesScopeToggle .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      newGamesScope = btn.dataset.scope;
      newGamesGenre = "all";
      if (charts.newGamesGenre) {
        charts.newGamesGenre.destroy();
        charts.newGamesGenre = null;
      }
      renderNewGames();
    });
  });

  document.getElementById("newGamesSearch").addEventListener("input", (e) => {
    newGamesSearch = e.target.value;
    renderNewGamesFullList();
  });

  document.getElementById("portfolioSearch").addEventListener("input", (e) => {
    portfolioState.search = e.target.value;
    renderPortfolioTable();
  });

  document.querySelectorAll("#portfolioFilters .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#portfolioFilters .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      portfolioState.filter = btn.dataset.filter;
      renderPortfolioTable();
    });
  });

  document.querySelectorAll("thead th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      if (portfolioState.sortKey === key) {
        portfolioState.sortDir = portfolioState.sortDir === "desc" ? "asc" : "desc";
      } else {
        portfolioState.sortKey = key;
        portfolioState.sortDir = "desc";
      }
      renderPortfolioTable();
    });
  });

  document.querySelectorAll("#compSubtabPills .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#compSubtabPills .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      compSubtab = btn.dataset.ctab;
      compSearch = "";
      document.getElementById("compDetailSearch").value = "";
      renderCompSubtab();
    });
  });

  document.getElementById("compDetailSearch").addEventListener("input", (e) => {
    compSearch = e.target.value;
    renderCompSubtab();
  });

  document.querySelectorAll("#top10TabPills .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#top10TabPills .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      top10Subtab = btn.dataset.subtab;
      renderTop10Subtab();
    });
  });

  document.getElementById("top10Search").addEventListener("input", (e) => {
    top10Search = e.target.value;
    renderTop10Subtab();
  });

  document.querySelectorAll("#listingSubtabPills .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#listingSubtabPills .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      listingSubtab = btn.dataset.ltab;
      renderListingSubtab();
    });
  });

  document.querySelectorAll("#pickPriorityFilter .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#pickPriorityFilter .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pickPriority = btn.dataset.p;
      renderFeaturedPicks();
    });
  });

  document.querySelectorAll("#candidatePlatformFilter .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#candidatePlatformFilter .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      candidateFilter = btn.dataset.plat;
      renderCandidatesTable();
    });
  });

  document.getElementById("candidateSearch").addEventListener("input", (e) => {
    candidateSearch = e.target.value;
    renderCandidatesTable();
  });

  document.getElementById("copySummaryBtn").addEventListener("click", async () => {
    const md = generateWeeklyMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      showToast("✅ 已复制周报 Markdown 纪要到剪贴板");
    } catch {
      const modal = document.getElementById("importModal");
      document.getElementById("jsonInputArea").value = md;
      modal.classList.add("open");
      showToast("请从文本框手动复制周报纪要");
    }
  });

  const modal = document.getElementById("importModal");
  document.getElementById("openImportBtn").addEventListener("click", () => {
    document.getElementById("jsonInputArea").value = "";
    modal.classList.add("open");
  });
  document.getElementById("closeModalBtn").addEventListener("click", () => modal.classList.remove("open"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });

  document.getElementById("downloadTemplateBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(DATA, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `playables-weekly-data-${DATA.meta.generatedAt || "template"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("⬇️ 已下载当前周报 JSON 模板");
  });

  document.getElementById("resetDefaultBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_DATA_KEY);
    DATA = window.WEEKLY_REPORT_DATA;
    // Image click-to-zoom lightbox
  const lightbox = document.getElementById("imgLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCap = document.getElementById("lightboxCaption");
  document.addEventListener("click", (e) => {
    const img = e.target.closest("img[data-zoom-src]");
    if (img) {
      lightboxImg.src = img.dataset.zoomSrc;
      lightboxCap.textContent = img.dataset.zoomCap || "";
      lightbox.classList.add("open");
    }
  });
  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));

  renderAll();
    modal.classList.remove("open");
    showToast("↺ 已恢复内置 W49 数据");
  });

  document.getElementById("applyJsonBtn").addEventListener("click", () => {
    try {
      const parsed = JSON.parse(document.getElementById("jsonInputArea").value);
      if (!parsed.meta || !parsed.executiveKpis) throw new Error("缺少 meta 或 executiveKpis 字段");
      localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(parsed));
      DATA = parsed;
      // Image click-to-zoom lightbox
  const lightbox = document.getElementById("imgLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCap = document.getElementById("lightboxCaption");
  document.addEventListener("click", (e) => {
    const img = e.target.closest("img[data-zoom-src]");
    if (img) {
      lightboxImg.src = img.dataset.zoomSrc;
      lightboxCap.textContent = img.dataset.zoomCap || "";
      lightbox.classList.add("open");
    }
  });
  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));

  renderAll();
      modal.classList.remove("open");
      showToast("✅ 已成功更新周报看板数据");
    } catch (err) {
      alert("JSON 格式有误：" + err.message);
    }
  });

  // Image click-to-zoom lightbox
  const lightbox = document.getElementById("imgLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCap = document.getElementById("lightboxCaption");
  document.addEventListener("click", (e) => {
    const img = e.target.closest("img[data-zoom-src]");
    if (img) {
      lightboxImg.src = img.dataset.zoomSrc;
      lightboxCap.textContent = img.dataset.zoomCap || "";
      lightbox.classList.add("open");
    }
  });
  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));

  // CSV Export Buttons
  const expPort = document.getElementById("exportPortfolioCsv");
  if (expPort) {
    expPort.addEventListener("click", () => {
      const headers = ["游戏", "英文名", "上线", "累计游玩", "本周新增", "新增环比(%)", "日均DAU", "峰值DAU", "周时长(h)", "人均时长(m)", "人均次数", "崩溃率(%)"];
      const rows = DATA.portfolio.games.map((g) => [g.name, g.en, g.launch, g.totalPlays, g.weeklyNew, g.wowPct ?? "新游", g.avgDau ?? "—", g.peakDau ?? "—", g.hours ?? "—", g.avgMin ?? "—", g.sessions ?? "—", g.crashRate ?? "—"]);
      downloadCsv(`playables-portfolio-${currentWeekId}.csv`, headers, rows);
    });
  }
  const expNg = document.getElementById("exportNewGamesCsv");
  if (expNg) {
    expNg.addEventListener("click", () => {
      const all81 = (FULL.landing && FULL.landing.weeklyNew81) || [];
      const base = newGamesScope === "weekOnly" ? all81.filter((g) => isLaunchedInPeriod(g.launch)) : all81;
      downloadCsv(`playables-new-games-${currentWeekId}.csv`, ["#", "游戏", "类型", "游玩次数", "上线时间", "入名单周次", "发行/研发"], base.map((g) => [g.rank, g.game, g.genre, g.plays, g.launch, g.week, g.publisher]));
    });
  }
  const expT10 = document.getElementById("exportTop10Csv");
  if (expT10) {
    expT10.addEventListener("click", () => {
      if (top10Subtab === "gems") {
        const all = (FULL.top10 && FULL.top10.hiddenGems44) || [];
        downloadCsv(`playables-hidden-gems-${currentWeekId}.csv`, ["#", "游戏", "累计游玩", "日均起量", "类型", "上线", "在架天数", "发行方"], all.map((g) => [g.rank, g.game, g.plays, g.dailyAvg, g.genre, g.launch, g.liveDays, g.publisher]));
      } else {
        const all = (FULL.top10 && FULL.top10.longWindow50) || [];
        downloadCsv(`playables-top10-long-${currentWeekId}.csv`, ["期次", "游戏", "发行商", "类型", "当时", "现在", "增量", "倍数", "窗口", "日均增量", "全站排名", "状态"], all.map((g) => [g.week, g.game, g.publisher, g.genre, g.initial, g.current, g.delta, g.mult, g.window, g.dailyAvg, g.siteRank, g.status]));
      }
    });
  }
  const expCand = document.getElementById("exportCandidatesCsv");
  if (expCand) {
    expCand.addEventListener("click", () => {
      const all = (FULL.sourcing && FULL.sourcing.candidates26) || [];
      downloadCsv(`playables-sourcing-${currentWeekId}.csv`, ["#", "游戏", "适配分", "赛道/避坑", "评分", "票数", "引擎", "屏幕", "来源", "链接"], all.map((c) => [c.rank, c.game, c.fitScore, c.track, c.rating, c.votes, c.engine, c.orientation, c.source, c.url || ""]));
    });
  }

  const expHotRef = document.getElementById("exportHotRefCsv");
  if (expHotRef) {
    expHotRef.addEventListener("click", () => {
      downloadCsv(
        `playables-hot-ref-hitrate-962.csv`,
        ["站内题材簇", "样本数", ">=100万爆款率(%)", ">=50万起量率(%)", "<3万沉底率(%)", "中位游玩量", "蹭到量起来TOP3", "同题材没起来样本", "立项评级"],
        HOT_REF_CLUSTERS.map((c) => [c.name, c.n, c.r1m, c.r500k, c.rLow, c.median, c.winners, c.losers, c.tier])
      );
    });
  }

  document.querySelectorAll("#popular12Filter .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#popular12Filter .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      popular12Filter = btn.dataset.p12;
      renderPopular12Table();
    });
  });

  const expPop12 = document.getElementById("exportPopular12Csv");
  if (expPop12) {
    expPop12.addEventListener("click", () => {
      downloadCsv(
        `playables-homepage-popular-12-20261218.csv`,
        ["序号", "游戏名", "阵营", "发行商", "上线时间", "当前累计游玩", "近4天日均", "近12天日均", "品类", "起量轨迹与承接母体"],
        POPULAR_12_LIVE.map((g) => [g.rank, g.name, g.camp === "rising" ? "新晋黑马" : "亿级老游", g.pub, g.launch, g.plays, g.v4 ?? "—", g.v12 ?? "—", g.cat, g.note])
      );
    });
  }

  const jumpPop6 = document.getElementById("jumpPopular6Btn");
  if (jumpPop6) {
    jumpPop6.addEventListener("click", () => {
      switchView("growthlab");
      if (typeof window.loadGrowthPreset === "function") {
        window.loadGrowthPreset("popularRising6");
      }
      showToast("🚀 已在「全站起量对比」载入首页热门 6 款新黑马");
    });
  }

  initWeekSelector();
  renderAll();
})();
