(function () {
  const GL = window.GROWTH_LAB_DATA;
  if (!GL || !GL.games || !GL.games.length) return;

  const IMG_MAP = (window.GAME_IMAGES && window.GAME_IMAGES.games) || {};
  const DATES = GL.dates || [];
  const LATEST_DATE = DATES[DATES.length - 1] || "2026-12-17";
  const PALETTE = ["#7c3aed", "#2563eb", "#059669", "#ea580c", "#e11d48", "#0891b2", "#ca8a04", "#4f46e5"];
  const SHAPES = ["triangle", "circle", "rect", "rectRot", "star", "crossRot", "circle", "triangle"];

  let state = {
    selectedIds: [],
    axis: "lifecycle", // 'lifecycle' | 'calendar'
    metric: "daily",   // 'daily' | 'cum' | 'index'
    win: "30",         // '7' | '14' | '30' | 'all'
    quickFilter: "new30",
    sortBy: "vel",
    search: ""
  };

  let glChart = null;
  const gameById = new Map(GL.games.map((g) => [g.id, g]));

  function daysBetween(d1, d2) {
    const t1 = Date.parse(d1);
    const t2 = Date.parse(d2);
    if (Number.isNaN(t1) || Number.isNaN(t2)) return 0;
    return Math.round((t2 - t1) / 86400000);
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtWan(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    if (n >= 100000000) return (n / 100000000).toFixed(2) + "亿";
    if (n >= 10000) return (n / 10000).toFixed(1) + "万";
    return Number(n).toLocaleString("zh-CN");
  }

  function getImg(name) {
    if (!name) return "";
    if (IMG_MAP[name]) return IMG_MAP[name];
    const clean = name.trim().toLowerCase();
    for (const [k, v] of Object.entries(IMG_MAP)) {
      if (k.trim().toLowerCase() === clean) return v;
    }
    return "";
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  // Compute daily velocity series & cumulative series for a single game
  function computeSeries(g) {
    const pts = g.pts || [];
    const launch = g.l || DATES[pts[0]?.[0]] || LATEST_DATE;
    const records = [];
    for (let i = 0; i < pts.length; i++) {
      const [si, val] = pts[i];
      const dt = DATES[si];
      const dayN = Math.max(1, daysBetween(launch, dt) + 1);
      let daily = 0;
      if (i > 0) {
        const [psi, pval] = pts[i - 1];
        const dd = Math.max(1, daysBetween(DATES[psi], dt));
        daily = Math.max(0, Math.round((val - pval) / dd));
      } else {
        daily = dayN <= 14 ? Math.round(val / Math.max(1, dayN)) : 0;
      }
      records.push({ si, dt, dayN, cum: val, daily });
    }
    return records;
  }

  function applyPreset(preset) {
    if (preset === "clear") {
      state.selectedIds = [];
    } else if (preset === "popularRising6") {
      const pop6Ids = [
        "Ugkx5I6Xq62vLyZH3MFMhMRsJIeMn2ArdodQ", // 迷你放松游戏 - 弹出
        "UgkxQwX6Fp5lAYVDu0mgVXkaGnOROoN66TJS", // 光亮车库 - 汽车ASMR
        "UgkxynW6rRvZNh_fIQZZQvsSl92aCsjjtOjH", // 冰淇淋机
        "UgkxaCNp_zDRlLm3MoOcY5I3g-V2lzNNxt9W", // 梦幻蛋糕烘焙游戏
        "Ugkx_Rku1jAIQ1bU78F2zGRykF8Lrs6jholO", // 美发沙龙玩乐时光
        "UgkxKekt8Y4BBXerLUM5cdnytaAS26CPcbzo"  // 人群大师
      ];
      state.selectedIds = pop6Ids.filter((id) => gameById.has(id));
      state.axis = "calendar";
      state.metric = "daily";
      state.win = "all";
      document.querySelectorAll("#glAxisToggle .gl-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.axis === state.axis));
      document.querySelectorAll("#glMetricToggle .gl-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.metric === state.metric));
      document.querySelectorAll("#glWindowToggle .gl-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.win === state.win));
    } else if (preset === "hotNew") {
      state.selectedIds = GL.games
        .filter((g) => g.live && daysBetween(g.l, LATEST_DATE) <= 30 && g.vel > 0)
        .sort((a, b) => b.vel - a.vel)
        .slice(0, 5)
        .map((g) => g.id);
    } else if (preset === "fastestAll") {
      state.selectedIds = GL.games
        .filter((g) => g.live && g.vel > 0)
        .sort((a, b) => b.vel - a.vel)
        .slice(0, 5)
        .map((g) => g.id);
    } else if (preset === "usVsMarket") {
      const us = GL.games
        .filter((g) => (g.p || "").toLowerCase().includes("futurebright"))
        .sort((a, b) => b.vel - a.vel)
        .slice(0, 3);
      const topMkt = GL.games
        .filter((g) => g.live && !(g.p || "").toLowerCase().includes("futurebright") && daysBetween(g.l, LATEST_DATE) <= 25)
        .sort((a, b) => b.vel - a.vel)
        .slice(0, 2);
      state.selectedIds = [...us, ...topMkt].map((g) => g.id);
    }
    renderAllGL();
  }

  function toggleGame(id) {
    const idx = state.selectedIds.indexOf(id);
    if (idx >= 0) {
      state.selectedIds.splice(idx, 1);
    } else {
      if (state.selectedIds.length >= 8) {
        toast("最多同时对比 8 款游戏，请先移除一款");
        return;
      }
      state.selectedIds.push(id);
    }
    renderAllGL();
  }

  function renderChips() {
    const bar = document.getElementById("glChipBar");
    if (!bar) return;
    if (!state.selectedIds.length) {
      bar.innerHTML = `<span style="font-size:12.5px;color:var(--text-muted);">暂未勾选对比游戏，请在下方雷达表中勾选任意游戏，或点击右上角快捷组合（最多 8 款）</span>`;
      return;
    }
    bar.innerHTML =
      state.selectedIds
        .map((id, idx) => {
          const g = gameById.get(id);
          if (!g) return "";
          const col = PALETTE[idx % PALETTE.length];
          return `
          <span class="gl-chip">
            <span class="gl-chip-dot" style="background:${col};"></span>
            <span>${esc(g.n)}</span>
            <button class="gl-chip-x" data-rm="${esc(id)}" title="移除">×</button>
          </span>`;
        })
        .join("") +
      `<span style="margin-left:auto;font-size:11.5px;color:var(--text-muted);">已选 ${state.selectedIds.length} / 8 款</span>`;

    bar.querySelectorAll(".gl-chip-x").forEach((btn) => {
      btn.addEventListener("click", () => toggleGame(btn.dataset.rm));
    });
  }

  function renderChart() {
    const canvas = document.getElementById("chartGrowthLab");
    if (!canvas || typeof Chart === "undefined") return;
    if (glChart) {
      glChart.destroy();
      glChart = null;
    }

    const selected = state.selectedIds.map((id) => gameById.get(id)).filter(Boolean);
    if (!selected.length) return;

    const maxDays = state.win === "all" ? 9999 : parseInt(state.win, 10);
    const seriesMap = selected.map((g) => ({ g, recs: computeSeries(g) }));

    let labels = [];
    let datasets = [];

    if (state.axis === "calendar") {
      // Filter calendar dates by window relative to LATEST_DATE
      const validDates = DATES.filter((dt) => daysBetween(dt, LATEST_DATE) <= maxDays);
      labels = validDates.map((d) => d.slice(5));
      datasets = seriesMap.map(({ g, recs }, idx) => {
        const byDt = new Map(recs.map((r) => [r.dt, r]));
        const rawVals = validDates.map((dt) => {
          const r = byDt.get(dt);
          if (!r) return null;
          return state.metric === "cum" ? r.cum : r.daily;
        });
        let dataVals = rawVals;
        if (state.metric === "index") {
          const mx = Math.max(...rawVals.filter((v) => v !== null), 1);
          dataVals = rawVals.map((v) => (v === null ? null : Math.round((v / mx) * 100)));
        }
        const col = PALETTE[idx % PALETTE.length];
        return {
          label: g.n,
          data: dataVals,
          borderColor: col,
          backgroundColor: col,
          pointStyle: SHAPES[idx % SHAPES.length],
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2.3,
          tension: 0.32,
          spanGaps: true
        };
      });
    } else {
      // Lifecycle alignment: Day N since launch
      const daySet = new Set();
      seriesMap.forEach(({ recs }) => {
        recs.forEach((r) => {
          if (r.dayN <= maxDays) daySet.add(r.dayN);
        });
      });
      const sortedDays = Array.from(daySet).sort((a, b) => a - b);
      labels = sortedDays.map((d) => "Day " + d);
      datasets = seriesMap.map(({ g, recs }, idx) => {
        const byDay = new Map();
        recs.forEach((r) => {
          if (r.dayN <= maxDays) byDay.set(r.dayN, r);
        });
        const rawVals = sortedDays.map((d) => {
          const r = byDay.get(d);
          if (!r) return null;
          return state.metric === "cum" ? r.cum : r.daily;
        });
        let dataVals = rawVals;
        if (state.metric === "index") {
          const mx = Math.max(...rawVals.filter((v) => v !== null), 1);
          dataVals = rawVals.map((v) => (v === null ? null : Math.round((v / mx) * 100)));
        }
        const col = PALETTE[idx % PALETTE.length];
        return {
          label: g.n,
          data: dataVals,
          borderColor: col,
          backgroundColor: col,
          pointStyle: SHAPES[idx % SHAPES.length],
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2.3,
          tension: 0.32,
          spanGaps: true
        };
      });
    }

    glChart = new Chart(canvas, {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "top", labels: { usePointStyle: true, boxWidth: 10, font: { size: 12 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                if (ctx.raw === null || ctx.raw === undefined) return null;
                if (state.metric === "index") return ` ${ctx.dataset.label}: ${ctx.raw} (指数)`;
                return ` ${ctx.dataset.label}: ${fmtWan(ctx.raw)}${state.metric === "daily" ? "/天" : ""}`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: "#f1f5f9" },
            ticks: {
              callback: (v) => (state.metric === "index" ? v : fmtWan(v))
            }
          },
          x: { grid: { display: false } }
        }
      }
    });
  }

  function renderCompareTable() {
    const wrap = document.getElementById("glCompareTableWrap");
    if (!wrap) return;
    const selected = state.selectedIds.map((id) => gameById.get(id)).filter(Boolean);
    if (!selected.length) {
      wrap.innerHTML = `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px;">勾选游戏后，这里会并排对比每款的上线日、起量爆发点、近期增量与日均增速</div>`;
      return;
    }

    const maxVel = Math.max(...selected.map((g) => g.vel || 0), 1);
    const maxD7 = Math.max(...selected.map((g) => g.d7 || 0), 1);
    const maxCur = Math.max(...selected.map((g) => g.cur || 0), 1);

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>已选对比游戏</th>
            <th>类型</th>
            <th>发行商</th>
            <th>上线日期</th>
            <th class="num">当前累计游玩</th>
            <th class="num">近期增量</th>
            <th class="num">日均增速/天</th>
            <th>峰值增速日 (起量点)</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${selected
            .map((g, idx) => {
              const col = PALETTE[idx % PALETTE.length];
              const recs = computeSeries(g);
              const peakRec = recs.reduce((best, r) => (r.daily > (best?.daily || -1) ? r : best), null);
              const peakInfo = peakRec && peakRec.daily > 0 ? `${peakRec.dt.slice(5)} (Day ${peakRec.dayN} · ${fmtWan(peakRec.daily)}/天)` : "—";
              const isFastest = g.vel === maxVel && maxVel > 0;
              const img = getImg(g.n);
              return `
              <tr class="${isFastest ? "gl-row-best" : ""}">
                <td>
                  <div class="game-cell-flex">
                    <span class="gl-chip-dot" style="background:${col};"></span>
                    ${img ? `<img class="game-thumb" src="${esc(img)}" alt="${esc(g.n)}" loading="lazy" data-zoom-src="${esc(img)}" data-zoom-cap="${esc(g.n)}" />` : ""}
                    <div>
                      <strong><a class="play-link" href="https://www.youtube.com/playables/${esc(g.id)}" target="_blank" rel="noopener" title="在 YouTube Playables 打开试玩">${esc(g.n)}</a></strong> ${isFastest ? '<span class="tag tag-green">增速最高</span>' : ""}
                    </div>
                  </div>
                </td>
                <td><span class="tag tag-slate">${esc(g.g)}</span></td>
                <td style="font-size:12px;">${esc(g.p)}</td>
                <td>${esc(g.l)}</td>
                <td class="num ${g.cur === maxCur ? "gl-best-val" : ""}">${fmtWan(g.cur)}</td>
                <td class="num ${g.d7 === maxD7 ? "gl-best-val" : ""}">+${fmtWan(g.d7)}</td>
                <td class="num ${isFastest ? "gl-best-val" : ""}">${fmtWan(g.vel)}/天</td>
                <td style="font-size:12px;color:var(--text-secondary);">${esc(peakInfo)}</td>
                <td><button class="btn btn-sm" data-rm-row="${esc(g.id)}">移除</button></td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;

    wrap.querySelectorAll("[data-rm-row]").forEach((b) => {
      b.addEventListener("click", () => toggleGame(b.dataset.rmRow));
    });
  }

  function getFilteredDiscovery() {
    const q = state.search.trim().toLowerCase();
    let list = GL.games.filter((g) => {
      if (q && !(g.n.toLowerCase().includes(q) || g.p.toLowerCase().includes(q) || g.g.toLowerCase().includes(q))) return false;
      if (state.quickFilter === "new30") return g.live && daysBetween(g.l, LATEST_DATE) <= 30;
      if (state.quickFilter === "new14") return g.live && daysBetween(g.l, LATEST_DATE) <= 14;
      if (state.quickFilter === "badge") return g.live && g.b === 1;
      if (state.quickFilter === "sim") return g.live && g.g === "模拟";
      if (state.quickFilter === "arcAct") return g.live && (g.g === "街机" || g.g === "动作");
      if (state.quickFilter === "us") return (g.p || "").toLowerCase().includes("futurebright");
      return true;
    });

    if (state.sortBy === "vel") list.sort((a, b) => b.vel - a.vel || b.cur - a.cur);
    else if (state.sortBy === "d7") list.sort((a, b) => b.d7 - a.d7 || b.cur - a.cur);
    else if (state.sortBy === "cur") list.sort((a, b) => b.cur - a.cur);
    else if (state.sortBy === "launch") list.sort((a, b) => (b.l || "").localeCompare(a.l || "") || b.vel - a.vel);
    return list;
  }

  function renderDiscoveryTable() {
    const wrap = document.getElementById("glDiscoveryTableWrap");
    const countEl = document.getElementById("glDiscoveryCount");
    if (!wrap) return;

    const list = getFilteredDiscovery();
    const shown = list.slice(0, 120);
    if (countEl) countEl.textContent = `匹配 ${list.length} 款（展示前 ${shown.length} 款 · 已选 ${state.selectedIds.length}/8）`;

    const maxVel = Math.max(...shown.map((g) => g.vel || 0), 1);
    const maxCur = Math.max(...shown.map((g) => g.cur || 0), 1);

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th style="width:42px;text-align:center;">对比</th>
            <th>#</th>
            <th>游戏名称</th>
            <th>类型</th>
            <th>发行商</th>
            <th>上线日期</th>
            <th class="num">日均增速/天</th>
            <th class="num">近期增量</th>
            <th class="num">当前累计游玩</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          ${shown
            .map((g, idx) => {
              const checked = state.selectedIds.includes(g.id);
              const isUs = (g.p || "").toLowerCase().includes("futurebright");
              const img = getImg(g.n);
              const velPct = maxVel > 0 && g.vel > 0 ? Math.min(92, Math.max(4, Math.round((g.vel / maxVel) * 90))) : 0;
              const curPct = maxCur > 0 && g.cur > 0 ? Math.min(92, Math.max(4, Math.round((g.cur / maxCur) * 90))) : 0;
              return `
              <tr class="${checked ? "gl-row-best" : isUs ? "highlight-us" : ""}">
                <td style="text-align:center;">
                  <input type="checkbox" class="action-check gl-row-cb" data-gid="${esc(g.id)}" ${checked ? "checked" : ""} />
                </td>
                <td>${idx + 1}</td>
                <td>
                  <div class="game-cell-flex">
                    ${img ? `<img class="game-thumb" src="${esc(img)}" alt="${esc(g.n)}" loading="lazy" data-zoom-src="${esc(img)}" data-zoom-cap="${esc(g.n)}" />` : ""}
                    <div>
                      <strong><a class="play-link" href="https://www.youtube.com/playables/${esc(g.id)}" target="_blank" rel="noopener" title="在 YouTube Playables 打开试玩">${esc(g.n)}</a></strong>
                      ${g.b ? '<span class="tag tag-violet" style="margin-left:4px;">新</span>' : ""}
                      ${isUs ? '<span class="tag tag-blue" style="margin-left:4px;">我方</span>' : ""}
                    </div>
                  </div>
                </td>
                <td><span class="tag tag-slate">${esc(g.g)}</span></td>
                <td style="font-size:12px;">${esc(g.p)}</td>
                <td>${esc(g.l)}</td>
                <td class="data-bar-cell">${velPct ? `<div class="data-bar-bg" style="width:${velPct}%;background:rgba(16,185,129,0.18);"></div>` : ""}<strong>${fmtWan(g.vel)}/天</strong></td>
                <td class="num">+${fmtWan(g.d7)}</td>
                <td class="data-bar-cell">${curPct ? `<div class="data-bar-bg" style="width:${curPct}%;background:rgba(37,99,235,0.12);"></div>` : ""}${fmtWan(g.cur)}</td>
                <td><span class="tag ${g.live ? "tag-green" : "tag-slate"}">${g.live ? "在架" : "历史"}</span></td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>`;

    wrap.querySelectorAll(".gl-row-cb").forEach((cb) => {
      cb.addEventListener("change", () => toggleGame(cb.dataset.gid));
    });
  }

  function renderAllGL() {
    renderChips();
    renderChart();
    renderCompareTable();
    renderDiscoveryTable();
  }

  // Wire controls
  document.querySelectorAll("#glPresetPills .pill-btn").forEach((b) => {
    b.addEventListener("click", () => applyPreset(b.dataset.preset));
  });

  document.querySelectorAll("#glAxisToggle .gl-seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#glAxisToggle .gl-seg-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.axis = b.dataset.axis;
      renderChart();
    });
  });

  document.querySelectorAll("#glMetricToggle .gl-seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#glMetricToggle .gl-seg-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.metric = b.dataset.metric;
      renderChart();
    });
  });

  document.querySelectorAll("#glWindowToggle .gl-seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#glWindowToggle .gl-seg-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.win = b.dataset.win;
      renderChart();
    });
  });

  document.querySelectorAll("#glQuickFilter .pill-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#glQuickFilter .pill-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.quickFilter = b.dataset.qf;
      renderDiscoveryTable();
    });
  });

  document.querySelectorAll("#glSortPills .pill-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#glSortPills .pill-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.sortBy = b.dataset.sort;
      renderDiscoveryTable();
    });
  });

  const searchEl = document.getElementById("glSearchInput");
  if (searchEl) {
    searchEl.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderDiscoveryTable();
    });
  }

  const expBtn = document.getElementById("exportGrowthLabCsv");
  if (expBtn) {
    expBtn.addEventListener("click", () => {
      const list = getFilteredDiscovery();
      const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const headers = ["游戏", "类型", "发行商", "上线日期", "日均增速", "近期增量", "当前累计游玩", "在架", "带新徽章"];
      const rows = list.map((g) => [g.n, g.g, g.p, g.l, g.vel, g.d7, g.cur, g.live ? "在架" : "历史", g.b ? "是" : "否"]);
      const csv = "\uFEFF" + [headers.map(escCsv).join(","), ...rows.map((r) => r.map(escCsv).join(","))].join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `playables-growth-radar-${LATEST_DATE}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`⬇️ 已导出 ${list.length} 款游戏起量数据 CSV`);
    });
  }

  // Re-render chart cleanly when switching into growthlab tab
  document.querySelectorAll(".nav-btn[data-view='growthlab']").forEach((btn) => {
    btn.addEventListener("click", () => setTimeout(() => renderChart(), 50));
  });

  // Expose preset loader for cross-view deep links (e.g., from Hot Reference)
  window.loadGrowthPreset = function (preset) {
    applyPreset(preset);
    setTimeout(() => renderChart(), 60);
  };

  // Dynamically update subtitle date span & game count
  const glSub = document.getElementById("glDataSpanSub");
  if (glSub && DATES.length) {
    const liveCnt = GL.games.filter((g) => g.live).length;
    glSub.textContent = `覆盖 ${DATES.length} 期全站快照（${DATES[0]} → ${LATEST_DATE}，共 ${GL.games.length.toLocaleString("zh-CN")} 款 · ${liveCnt.toLocaleString("zh-CN")} 款在架）· 支持按上线周期对齐看起量节奏`;
  }

  // Initial load: Top 5 hottest new games (last 30 days)
  applyPreset("hotNew");
})();
