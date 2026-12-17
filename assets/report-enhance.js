/* Playables Radar - Shared Interactive Table Enhancer for Research Reports
   Automatically adds live search, click-to-sort columns (numeric-aware),
   row counters, and 1-click CSV export to every data table with >= 6 rows. */
(function () {
  function parseSortVal(txt) {
    var s = (txt || '').replace(/,/g, '').trim();
    if (!s || s === '—' || s === '-' || s === '+—') return { num: false, v: '' };
    // Match #517, +1.8M, 970K, x85.7, 43d, 12.5%
    var m = s.match(/^[#x+]?(-?\d+(?:\.\d+)?)\s*([BMK%]|d|天|万|亿)?/i);
    if (m) {
      var n = parseFloat(m[1]);
      var u = (m[2] || '').toUpperCase();
      if (u === 'B') n *= 1e9;
      else if (u === 'M') n *= 1e6;
      else if (u === 'K') n *= 1e3;
      else if (u === '亿') n *= 1e8;
      else if (u === '万') n *= 1e4;
      return { num: true, v: n };
    }
    return { num: false, v: s.toLowerCase() };
  }

  function exportCSV(table, filename) {
    var rows = [];
    table.querySelectorAll('tr').forEach(function (tr) {
      if (tr.style.display === 'none') return;
      var cols = [];
      tr.querySelectorAll('th, td').forEach(function (cell) {
        var t = (cell.innerText || cell.textContent || '').replace(/\s+/g, ' ').trim();
        cols.push('"' + t.replace(/"/g, '""') + '"');
      });
      if (cols.length) rows.push(cols.join(','));
    });
    var blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function enhanceTable(table, idx) {
    var tbody = table.querySelector('tbody');
    var thead = table.querySelector('thead');
    if (!tbody || !thead) return;
    var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
    if (rows.length < 6) return;
    var wrap = table.closest('.tbl') || table.parentElement;
    if (!wrap || wrap.dataset.enhanced) return;
    wrap.dataset.enhanced = '1';

    // Build toolbar
    var bar = document.createElement('div');
    bar.className = 'ed-tbl-bar';
    var inp = document.createElement('input');
    inp.type = 'search';
    inp.className = 'ed-tbl-search';
    inp.placeholder = 'Filter table by game, publisher, or genre...';
    inp.setAttribute('aria-label', 'Filter table rows');

    var meta = document.createElement('div');
    meta.className = 'ed-tbl-meta';
    var cnt = document.createElement('span');
    cnt.className = 'ed-tbl-cnt';
    cnt.textContent = rows.length + ' rows';

    var csvBtn = document.createElement('button');
    csvBtn.type = 'button';
    csvBtn.className = 'ed-csv-btn';
    csvBtn.textContent = '↓ Export CSV';
    csvBtn.addEventListener('click', function () {
      var base = (location.pathname.split('/').pop() || 'report').replace(/\.html$/, '');
      exportCSV(table, base + '-table-' + (idx + 1) + '.csv');
    });

    meta.appendChild(cnt);
    meta.appendChild(csvBtn);
    bar.appendChild(inp);
    bar.appendChild(meta);
    wrap.parentNode.insertBefore(bar, wrap);

    // Live filter
    inp.addEventListener('input', function () {
      var q = inp.value.trim().toLowerCase();
      var shown = 0;
      rows.forEach(function (tr) {
        var hit = !q || (tr.textContent || '').toLowerCase().indexOf(q) !== -1;
        tr.style.display = hit ? '' : 'none';
        if (hit) shown++;
      });
      cnt.textContent = q ? (shown + ' / ' + rows.length + ' rows') : (rows.length + ' rows');
    });

    // Click-to-sort headers
    var ths = Array.prototype.slice.call(thead.querySelectorAll('th'));
    ths.forEach(function (th, colIdx) {
      th.classList.add('ed-sortable');
      th.title = 'Click to sort';
      th.addEventListener('click', function () {
        var cur = th.dataset.sortDir === 'desc' ? 'asc' : 'desc';
        ths.forEach(function (x) { delete x.dataset.sortDir; x.classList.remove('sort-asc', 'sort-desc'); });
        th.dataset.sortDir = cur;
        th.classList.add(cur === 'asc' ? 'sort-asc' : 'sort-desc');

        var curRows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
        curRows.sort(function (a, b) {
          var ca = a.children[colIdx], cb = b.children[colIdx];
          var va = parseSortVal(ca ? ca.textContent : '');
          var vb = parseSortVal(cb ? cb.textContent : '');
          var cmp = 0;
          if (va.num && vb.num) cmp = va.v - vb.v;
          else if (va.num !== vb.num) cmp = va.num ? 1 : -1;
          else cmp = String(va.v).localeCompare(String(vb.v));
          return cur === 'asc' ? cmp : -cmp;
        });
        curRows.forEach(function (tr) { tbody.appendChild(tr); });
      });
    });
  }

  function boot() {
    var tables = document.querySelectorAll('table');
    tables.forEach(function (t, i) { enhanceTable(t, i); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
