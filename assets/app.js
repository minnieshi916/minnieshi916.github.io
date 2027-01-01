(function () {
  const T = (en, zh) => (window.I18N ? window.I18N.t(en, zh) : en);

  /* YouTube 官方类型的中英对照（数据里存中文，显示层翻译） */
  const GENRE_EN = {
    '益智': 'Puzzle',
    '街机': 'Arcade',
    '模拟': 'Simulation',
    '动作': 'Action',
    '竞速': 'Racing',
    '棋牌': 'Board & Card',
    '体育': 'Sports',
    '角色扮演和策略': 'RPG & Strategy',
    '知识问答和文字': 'Trivia & Word',
    '音乐': 'Music',
    '多人游戏': 'Multiplayer',
    'Other': 'Other',
    '未知': 'Unknown',
  };
  const genreLabel = (g) => {
    if (!g) return T('Unknown', '未知');
    if (!window.I18N || window.I18N.lang !== 'zh') return GENRE_EN[g] || g;
    return g;
  };
  const isZh = () => (window.I18N ? window.I18N.lang === 'zh' : false);

  const fmtPlays = (n) => {
    if (!n && n !== 0) return '—';
    const sign = n < 0 ? '−' : '';
    const a = Math.abs(n);
    if (isZh()) {
      if (a >= 1e8) return sign + (a / 1e8).toFixed(a >= 1e9 ? 2 : 1).replace(/\.0$/, '') + '亿';
      if (a >= 1e4) return sign + Math.round(a / 1e4) + '万';
      return sign + String(a);
    }
    if (a >= 1e9) return sign + (a / 1e9).toFixed(a >= 1e10 ? 1 : 2).replace(/\.0+$/, '') + 'B';
    if (a >= 1e6) return sign + (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (a >= 1e3) return sign + Math.round(a / 1e3) + 'K';
    return sign + String(a);
  };
  const fmtNum = (n) => (n || 0).toLocaleString('en-US');
  const fmtPct = (p) => {
    if (p === null || p === undefined) return '';
    const a = Math.abs(p);
    if (a >= 1000) return (p > 0 ? '+' : '') + Math.round(p).toLocaleString('en-US') + '%';
    return (p > 0 ? '+' : '') + p.toFixed(1) + '%';
  };

  const spark = (series, up) => {
    if (!series || series.length < 2) return '';
    const vals = series.map((s) => s[1]);
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = max - min || 1;
    const W = 46, H = 14;
    const pts = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * W;
      const y = H - ((v - min) / span) * (H - 2) - 1;
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    const color = up ? 'var(--green)' : 'var(--red)';
    return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  };

  const ph = (name) => {
    const ch = (name || '?').trim().charAt(0).toUpperCase();
    return `<div class="ph">${ch}</div>`;
  };

  const rankBadge = (g, m, idx) => {
    const pos = typeof idx === 'number' ? idx + 1 : g.rank;
    const medal = pos === 1 ? ' gold' : pos === 2 ? ' silver' : pos === 3 ? ' bronze' : '';
    const crown = pos === 1 ? '👑 ' : '';
    const d = m ? m.rank_delta : 0;
    let deltaPill = '';
    if (d > 0) deltaPill = `<span class="badge-delta-pill up">↗ ${d.toLocaleString('en-US')}</span>`;
    else if (d < 0) deltaPill = `<span class="badge-delta-pill down">↘ ${Math.abs(d).toLocaleString('en-US')}</span>`;
    return `<div class="badge-row-top"><span class="badge-rk-pill${medal}">${crown}#${g.rank}</span>${deltaPill}</div>`;
  };

  const card = (g, key, idx) => {
    const m = g.movers && g.movers[key];
    const up = m && m.rank_delta >= 0;
    const img = g.image
      ? `<img src="${g.image}" alt="" loading="lazy" onerror="this.style.display='none';this.parentNode.insertAdjacentHTML('afterbegin',this.dataset.ph)" data-ph="${encodeURIComponent(ph(g.name))}">`
      : ph(g.name);
    let moveHtml = '';
    if (m) {
      const cls = m.rank_delta >= 0 ? 'up' : 'down';
      const arr = m.rank_delta >= 0 ? '↗' : '↘';
      const pct = m.pct !== null && g.plays >= 100000 && Math.abs(m.pct) >= 5 ? `<span class="pct">${fmtPct(m.pct)}</span>` : '';
      moveHtml = `<span class="mv-pill ${cls}">${arr} ${Math.abs(m.rank_delta).toLocaleString('en-US')}</span>${pct}${spark(g.series, up)}`;
    } else {
      moveHtml = `<span class="pct">${g.release_date || T('New', '新上架')}</span>`;
    }
    const hasYt = /^Ugkx/.test(g.id || '');
    const playBtn = hasYt
      ? `<span class="card-play-btn" role="button" tabindex="0" data-yt="https://www.youtube.com/playables/${g.id}" title="${T('Play on YouTube Playables', '前往 YouTube Playables 试玩')}">▶ ${T('Play', '试玩')} ↗</span>`
      : '';
    const detailHref = (window.GAME_SLUGS && window.GAME_SLUGS[g.id]) ? `/game/${window.GAME_SLUGS[g.id]}.html` : '#';
    return `<a class="card" href="${detailHref}" data-gid="${g.id}">
      <div class="thumb">${img}${rankBadge(g, m, idx)}<span class="badge-plays"><span class="play-tri">▶</span>${fmtPlays(g.plays)}</span>${playBtn}</div>
      <div class="cname">${g.name}</div>
      <div class="cpub">${g.publisher && g.publisher !== 'Unknown' ? g.publisher : genreLabel(g.genre)}</div>
      <div class="cmove">${moveHtml}</div>
    </a>`;
  };

  const renderGrid = (el, games, key) => {
    if (!games.length) {
      el.innerHTML = '<div class="empty">' + T('No games match your filters.', '没有匹配的游戏') + '</div>';
      return;
    }
    el.innerHTML = games.map((g, idx) => card(g, key, idx)).join('');
  };

  const setNav = () => {
    const path = location.pathname;
    const p = path.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-item').forEach((a) => {
      const href = (a.getAttribute('href') || '').replace(/^\//, '').split('?')[0];
      const isMatch = href === p
        || (p === '' && href === 'index.html')
        || (path.startsWith('/blog/') && href === 'blog.html')
        || (path.startsWith('/research/') && href === 'research.html');
      if (isMatch) a.classList.add('active');
    });
  };

  const NAV = () => [
    ['/', '⇅', T('Rank movers', '排名变化')],
    ['/?view=fastest', '↗', T('Fastest growing', '增速最快')],
    ['/best-youtube-playables-games', '🏆', T('Best Games', '最佳游戏榜')],
    ['/monthly', '◷', T('Monthly trends', '月度趋势')],
    ['/youtube-playables-new-games', '✦', T('New releases', '新游')],
    ['/youtube-playables-publishers', '▤', T('Publishers', '发行商')],
    ['/youtube-playables-genres', '◫', T('Genres', '类型')],
    ['/blog', '✎', T('Blog', '博客')],
    ['/research', '▦', T('Research', '报告')],
    ['/mcp-server', '⚡', T('MCP API', 'MCP 接口')],
    ['/faq', '?', T('FAQ & Guides', '常见问题')],
    ['/game-name-scorer', '★', T('Game Lab', '游戏实验室')],
  ];
  const buildSidebar = () => {
    const el = document.getElementById('sidebar');
    if (!el) return;
    const path = location.pathname.replace(/\.html$/, '') || '/';
    const view = new URLSearchParams(location.search).get('view') || '';
    const isHome = (path === '/' || path === '/index');
    const items = NAV().map(([href, ico, label]) => {
      const base = href.split('?')[0].replace(/\.html$/, '') || '/';
      const isFastestLink = href.includes('view=fastest');
      let isMatch = false;
      if (base === '/' && isHome) {
        isMatch = isFastestLink ? (view === 'fastest') : (view !== 'fastest');
      } else {
        isMatch = base === path
          || (path.startsWith('/blog/') && base === '/blog')
          || (path.startsWith('/research/') && base === '/research')
          || (path.startsWith('/faq/') && base === '/faq')
          || (path.startsWith('/monthly/') && base === '/monthly')
          || (path === '/mcp' && base === '/mcp-server')
          || (path.startsWith('/publisher/') && base === '/youtube-playables-publishers')
          || (path.startsWith('/game/') && base === '/' && !isFastestLink);
      }
      const active = isMatch ? ' active' : '';
      return `<a class="nav-item${active}" href="${href}"><span class="ico">${ico}</span>${label}</a>`;
    }).join('');
    el.innerHTML = `
      <a class="logo" href="/"><img class="brand-mark" src="/img/playables-radar-logo.svg" alt="Playables Radar" width="26" height="26">Playables Radar</a>
      <div class="nav-label">${T('Explore', '浏览')}</div>
      ${items}
      <div class="nav-label">${T('Company', '公司')}</div>
      <a class="nav-cta${path === '/contact' ? ' active' : ''}" href="/contact"><span class="ico">✉</span><span>${T('Contact us', '联系我们')}</span><span class="cta-arr">→</span></a>
      <div class="sidebar-foot">
        <div class="sf-links">
          <a href="/about">${T('About Us', '关于我们')}</a>
          <a href="/privacy">${T('Privacy', '隐私政策')}</a>
          <a href="/terms">${T('Terms', '服务条款')}</a>
          <a href="/dmca">${T('DMCA', '版权政策')}</a>
          <a href="/disclaimer">${T('Disclaimer', '免责声明')}</a>
          <a href="/contact">${T('Contact', '联系我们')}</a>
        </div>
        <div class="sf-note">${T('© 2026 Playables Radar · Independent tracker, not affiliated with YouTube or Google.', '© 2026 Playables Radar · 独立数据追踪，与 YouTube / Google 无关联。')}</div>
      </div>`;
  };
  document.addEventListener('DOMContentLoaded', buildSidebar);
  window.addEventListener('langchange', () => { buildSidebar(); initNavBadges(); });

  const initSearch = (onQuery) => {
    const input = document.querySelector('.search input');
    if (!input) return;
    input.addEventListener('input', () => onQuery(input.value.trim().toLowerCase()));
  };

  const WINS = () => [['1d', '1d'], ['5d', '5d'], ['8d', '8d'], ['15d', '15d'], ['21d', '21d']];

  const lineChart = (series) => {
    if (!series || series.length < 2) return '<div class="empty" style="padding:24px 0">' + T('Not enough snapshots yet to plot a trend.', '历史快照不足，暂无走势') + '</div>';
    const vals = series.map(s => s[1]);
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = max - min || 1;
    const W = 560, H = 96, P = 8;
    const pts = vals.map((v, i) => {
      const x = P + (i / (vals.length - 1)) * (W - P * 2);
      const y = H - P - ((v - min) / span) * (H - P * 2);
      return [x, y];
    });
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = path + ` L${pts[pts.length - 1][0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H} Z`;
    const dots = pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="var(--green)"/>`).join('');
    const labels = series.map((s, i) =>
      `<span style="flex:1;text-align:${i === 0 ? 'left' : i === series.length - 1 ? 'right' : 'center'}">${s[0]}</span>`).join('');
    return `<div style="position:relative">
      <div style="position:absolute;top:0;left:0;font-size:11px;color:var(--dim);font-variant-numeric:tabular-nums">${fmtPlays(max)}</div>
      <div style="position:absolute;bottom:14px;left:0;font-size:11px;color:var(--dim);font-variant-numeric:tabular-nums">${fmtPlays(min)}</div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">
        <path d="${area}" fill="rgba(43,166,64,.10)"/>
        <path d="${path}" fill="none" stroke="var(--green)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
        ${dots}
      </svg>
      <div style="display:flex;font-size:10.5px;color:var(--dim);margin-top:4px">${labels}</div>
    </div>`;
  };

  const openDetail = (g) => {
    const old = document.querySelector('.modal-mask');
    if (old) old.remove();
    const rows = WINS().map(([k, label]) => {
      const m = g.movers[k];
      label = m && m.days ? `${m.days}${T('d', '天')}` : label;
      if (!m) return `<tr><td>${label}</td><td class="num" colspan="4" style="color:var(--dim)">${T('No snapshot', '无快照')}</td></tr>`;
      const rd = m.rank_delta;
      const cls = rd > 0 ? 'up' : rd < 0 ? 'down' : '';
      const arrow = rd > 0 ? '↑' + rd : rd < 0 ? '↓' + Math.abs(rd) : '—';
      const pct = m.pct !== null ? UI.fmtPct(m.pct) : '—';
      return `<tr>
        <td>${label}</td>
        <td class="num ${cls}">${arrow}</td>
        <td class="num">${m.plays_delta >= 0 ? '+' : '−'}${UI.fmtPlays(Math.abs(m.plays_delta))}</td>
        <td class="num">${m.ppd >= 0 ? '+' : '−'}${UI.fmtPlays(Math.abs(m.ppd))}${T('/day', '/天')}</td>
        <td class="num ${cls}">${pct}</td>
      </tr>`;
    }).join('');

    const m8 = g.movers['8d'] || {};
    const el = document.createElement('div');
    el.className = 'modal-mask';
    el.innerHTML = `<div class="modal" role="dialog" aria-modal="true">
      <button class="modal-x" aria-label="${T('Close', '关闭')}">✕</button>
      <div class="modal-head">
        <div class="mthumb">${g.image ? `<img src="${g.image}" alt="">` : ph(g.name)}</div>
        <div class="minfo">
          <h2>${g.name}</h2>
          <div class="msub">${g.publisher !== 'Unknown' ? g.publisher : T('Publisher n/a', '发行商未采集')} · ${genreLabel(g.genre)}${g.release_date ? ' · ' + T('launched ', '上线 ') + g.release_date : ''}</div>
          ${g.name_cn ? `<div style="font-size:12px;color:var(--dim);margin-top:2px">${g.name_cn}</div>` : ''}
          <div class="mchips">
            <span class="mchip">${T('Rank #' + g.rank + ' overall', '全站第 ' + g.rank + ' 名')}</span>
            <span class="mchip">${UI.fmtPlays(g.plays)} ${T('total plays', '累计游玩')}</span>
            ${m8.rank_delta ? `<span class="mchip ${m8.rank_delta > 0 ? 'up' : 'down'}">${T((m8.days || 8) + ' days ', (m8.days || 8) + ' 天 ')}${m8.rank_delta > 0 ? '↑' + m8.rank_delta : '↓' + Math.abs(m8.rank_delta)} ${T('places', '位')}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="modal-sec">
        <div class="modal-label">${T('Cumulative plays', '累计游玩走势')} · ${g.series.length}${T(' snapshots', ' 个观测点')}</div>
        ${lineChart(g.series)}
      </div>
      <div class="modal-sec">
        <div class="modal-label">${T('Time windows', '各时间窗口')}</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>${T('Window','窗口')}</th><th class="num">${T('Rank','排名变化')}</th><th class="num">${T('Plays added','新增游玩')}</th><th class="num">${T('Per day','日均新增')}</th><th class="num">${T('Change','涨幅')}</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
      <p class="form-note">${T('Numbers come from daily catalog snapshots. Play counts are rounded by YouTube, so short windows carry a margin of error; longer windows are more reliable.', '数据来自每日目录快照，游玩数为万位取整，因此短窗口的绝对值有 ±1 万误差；窗口越长越可靠。')}</p>
    </div>`;
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('.modal-x')) close(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
    });
  };

  const bindCards = (gridEl, list) => {
    gridEl.addEventListener('click', e => {
      const pb = e.target.closest('.card-play-btn');
      if (pb && pb.dataset.yt) {
        e.preventDefault();
        e.stopPropagation();
        window.open(pb.dataset.yt, '_blank', 'noopener');
        return;
      }
      const c = e.target.closest('.card');
      if (!c) return;
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      const g = (list || window.CATALOG || []).find(x => x.id === c.dataset.gid);
      if (g) openDetail(g);
    });
  };

  window.UI = { genreLabel, GENRE_EN, fmtPlays, fmtNum, fmtPct, spark, card, renderGrid, setNav, initSearch, ph, openDetail, bindCards };

  const initNavBadges = () => {
    const path = location.pathname.replace(/\.html$/, '') || '/';
    fetch('/data/freshness.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(f => {
        if (!f) return;
        const daysSince = (iso) => {
          if (!iso) return 999;
          const d = new Date(iso + 'T00:00:00Z');
          return Math.floor((Date.now() - d.getTime()) / 86400000);
        };
        if (path === '/research' || path.startsWith('/research/')) {
          try { localStorage.setItem('pr_seen_research', f.latest_research || ''); } catch(e){}
        }
        if (path === '/blog' || path.startsWith('/blog/')) {
          try { localStorage.setItem('pr_seen_blog', f.latest_blog || ''); } catch(e){}
        }
        if (path === '/faq' || path.startsWith('/faq/')) {
          try { localStorage.setItem('pr_seen_faq', f.latest_faq || ''); } catch(e){}
        }
        if (path === '/game-name-scorer') {
          try { localStorage.setItem('pr_seen_scorer', '2026-12-25'); } catch(e){}
        }
        const addPill = (hrefMatch, cls, label, dot) => {
          const a = document.querySelector('#sidebar a[href="' + hrefMatch + '"]');
          if (!a || a.querySelector('.nav-pill')) return;
          const sp = document.createElement('span');
          sp.className = 'nav-pill ' + cls;
          sp.innerHTML = (dot ? '<i class="nav-dot"></i>' : '') + label;
          a.appendChild(sp);
        };
        const seenR = (()=>{ try { return localStorage.getItem('pr_seen_research') || ''; } catch(e){ return ''; } })();
        const seenB = (()=>{ try { return localStorage.getItem('pr_seen_blog') || ''; } catch(e){ return ''; } })();
        const seenF = (()=>{ try { return localStorage.getItem('pr_seen_faq') || ''; } catch(e){ return ''; } })();

        if (f.latest_research && daysSince(f.latest_research) <= 7 && seenR !== f.latest_research) {
          addPill('/research', 'new', 'NEW', true);
        }
        if (f.latest_blog && daysSince(f.latest_blog) <= 7 && seenB !== f.latest_blog) {
          addPill('/blog', 'new', 'NEW', true);
        }
        if (f.latest_faq && daysSince(f.latest_faq) <= 10 && seenF !== f.latest_faq) {
          addPill('/faq', 'new', 'NEW', true);
        }
        const seenS = (()=>{ try { return localStorage.getItem('pr_seen_scorer') || ''; } catch(e){ return ''; } })();
        if (daysSince('2026-12-25') <= 10 && seenS !== '2026-12-25') {
          addPill('/game-name-scorer', 'new', 'NEW', true);
        }
      }).catch(()=>{});
  };
  document.addEventListener('DOMContentLoaded', () => { setNav(); initNavBadges(); });

})();

