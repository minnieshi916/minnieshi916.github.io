/* 语言切换：默认英文，右上角切换中文。选择记在 localStorage。 */
(function () {
  var KEY = 'pr_lang';
  var lang = 'en';
  try { lang = localStorage.getItem(KEY) || 'en'; } catch (e) {}
  if (lang !== 'zh') lang = 'en';

  /* 静态文案：元素写 data-zh="中文"，文本节点本身放英文 */
  function applyStatic() {
    document.querySelectorAll('[data-zh]').forEach(function (el) {
      if (el.dataset.en === undefined) el.dataset.en = el.textContent;
      el.textContent = lang === 'zh' ? el.dataset.zh : el.dataset.en;
    });
    document.querySelectorAll('[data-zh-ph]').forEach(function (el) {
      if (el.dataset.enPh === undefined) el.dataset.enPh = el.placeholder;
      el.placeholder = lang === 'zh' ? el.dataset.zhPh : el.dataset.enPh;
    });
    document.querySelectorAll('[data-zh-title]').forEach(function (el) {
      if (el.dataset.enTitle === undefined) el.dataset.enTitle = el.title || '';
      el.title = lang === 'zh' ? el.dataset.zhTitle : el.dataset.enTitle;
    });
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    paintToggle();
  }

  /* 动态文案：t('English', '中文') */
  function t(en, zh) { return lang === 'zh' ? zh : en; }

  function paintToggle() {
    var b = document.getElementById('langToggle');
    if (!b) return;
    b.innerHTML = lang === 'zh'
      ? '<span class="lang-on">中</span><span class="lang-sep">/</span><span class="lang-off">EN</span>'
      : '<span class="lang-off">中</span><span class="lang-sep">/</span><span class="lang-on">EN</span>';
    b.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
    b.title = lang === 'zh' ? 'Switch to English' : '切换到中文';
  }

  function set(l) {
    lang = (l === 'zh') ? 'zh' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    applyStatic();
    window.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  function mountToggle() {
    if (document.getElementById('langToggle')) return;
    var bar = document.querySelector('.topbar');
    if (!bar) return;
    var b = document.createElement('button');
    b.id = 'langToggle';
    b.className = 'lang-toggle';
    b.type = 'button';
    b.addEventListener('click', function () { set(lang === 'zh' ? 'en' : 'zh'); });
    bar.appendChild(b);
    paintToggle();
  }

  window.I18N = { get lang() { return lang; }, t: t, set: set, apply: applyStatic };

  function boot() {
    mountToggle();
    applyStatic();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
