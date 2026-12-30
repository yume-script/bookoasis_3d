/* web/shell.js - BookOasis 3D 서재 화면 틀 (BookOasis Assistant·YMPlayer와 같은 구성)
 *
 *  ┌ 위쪽 바: 메뉴 버튼(좁은 화면) · 로고+이름+버전 배지 · 지금 위치(모듈 › 메뉴)
 *  ├ 사이드바: 모듈마다 접고 펴는 그룹(아코디언), 그 안에 각 화면의 탭이 서브 메뉴로 · 맨 아래 [테마]와 계정
 *  └ 본문: 남은 화면 전체
 * 화면 스크립트(script.js, webtoon/script.js)는 그대로 두고, 원래 탭 막대는 숨긴 채 메뉴가 그 탭 버튼을 눌러 준다.
 * 다른 모듈의 서브 메뉴는 그 화면으로 이동하며 주소의 #탭 이름으로 해당 탭을 연다.
 * 테마/강조색은 YMPlayer와 같은 값(<html data-theme data-accent>)이고 이 브라우저에 기억한다.
 */
(function () {
  'use strict';
  var ICONS = {
    'cloud-arrow-down': '<path d="M12 13v8"/><path d="m8 17 4 4 4-4"/><path d="M20.9 18.1A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/>',
    'list-check': '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    'sliders': '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
    'calendar-days': '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    'terminal': '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
    'book-open-reader': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    'table-cells': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    'bookmark': '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" fill="currentColor"/>',
    'bookmark-o': '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    'ban': '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    'clone': '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    'user-pen': '<circle cx="10" cy="7" r="4"/><path d="M4 21v-2a4 4 0 0 1 4-4h4"/><path d="M18.4 12.6a2 2 0 1 1 2.8 2.8L16 20.6l-3.6.9.9-3.6z"/>',
    'clock-rotate-left': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    'film': '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 3v18"/><path d="M17 3v18"/><path d="M2 8h5"/><path d="M2 16h5"/><path d="M17 8h5"/><path d="M17 16h5"/>',
    'cube': '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    'chart-column': '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M8 17v-4"/><path d="M13 17V8"/><path d="M18 17v-7"/>',
    'gear': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'image': '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    'comment': '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    'circle-question': '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    'angles-left': '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    'bars': '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    'gamepad': '<path d="M6 11h4"/><path d="M8 9v4"/><path d="M15 12h.01"/><path d="M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-3.98 3.59l-.6 5.98A3 3 0 0 0 5.1 18c1 0 1.96-.5 2.5-1.34L8.7 15h6.6l1.1 1.66A3 3 0 0 0 18.9 18a3 3 0 0 0 2.98-3.43l-.6-5.98A4 4 0 0 0 17.3 5z"/>',
    'xmark': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'key': '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8"/><path d="m16 7 3 3"/><path d="m18 5 2 2"/>',
    'right-from-bracket': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    'palette': '<circle cx="13.5" cy="6.5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1.2" fill="currentColor"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2c0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3a2 2 0 0 1 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/>'
  };
  var MENU = [
    // BookOasis 3D 서재: 화면 하나라 탭 막대 없이 #hall
    { id: 'lib3d', title: 'BookOasis 3D 서재', icon: 'cube', href: 'library3d', hashNav: true,
      items: [{ tab: 'hall', label: '둘러보기', icon: 'cube' }, { tab: 'settings', label: '설정', icon: 'gear' },
               { tab: 'people', label: '인물 수', icon: 'users' }, { tab: 'outside', label: '창밖 풍경', icon: 'image' }, { tab: 'models', label: '3D 모형', icon: 'cube' }, { tab: 'staff', label: 'AI 직원', icon: 'users' }, { tab: 'ai', label: 'AI 설정', icon: 'comment' }] }
  ];
  var THEMES = [
    { id: 'dark', label: '다크', colors: ['#141517', '#1d1f22', '#ececec'] },
    { id: 'light', label: '라이트', colors: ['#f3f4f6', '#ffffff', '#1c1e22'] },
    { id: 'black', label: '블랙 (OLED)', colors: ['#000000', '#0d0e10', '#ececec'] },
    { id: 'navy', label: '네이비', colors: ['#0f1623', '#172030', '#e6ebf3'] },
    { id: 'auto', label: '시스템 따라', colors: ['#141517', '#f3f4f6', '#888888'] }
  ];
  var ACCENTS = [
    { id: 'amber', label: '주황 (기본)', color: '#e5a00d' }, { id: 'blue', label: '파랑', color: '#3b82f6' },
    { id: 'green', label: '초록', color: '#22c55e' }, { id: 'purple', label: '보라', color: '#a855f7' },
    { id: 'red', label: '빨강', color: '#ef4444' }, { id: 'pink', label: '분홍', color: '#ec4899' },
    { id: 'teal', label: '청록', color: '#14b8a6' }
  ];
  var THEME_KEY = 'bo_theme', OPEN_KEY = 'bo_nav_open', NAV_KEY = 'bo_nav_order';
  var root = document.documentElement;
  var current = document.body.getAttribute('data-module');
  var mod = MENU.filter(function (m) { return m.id === current; })[0];

  function storeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function storeSet(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* 저장소를 못 쓰는 브라우저 */ } }
  function h(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] == null) return;  // null이면 속성을 두지 않는다 (disabled: 조건 ? 'disabled' : null)
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function icon(name, cls) {
    var span = document.createElement('span');
    span.className = cls || 'app-icon';
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';  // ICONS는 위의 고정 문자열
    return span;
  }

  // ── 테마 (YMPlayer theme.js와 같은 구조) ──
  // 기본 테마는 서버(설정 > 화면, ui_prefs.json)에 두고 모든 브라우저가 따른다. 이 브라우저에서 따로 고른 테마(bo_theme)가 있으면 그게 우선.
  // 다음에 열 때 깜빡이지 않게 서버 기본값도 브라우저(bo_theme_default)에 적어 두고, 각 화면 머리의 짧은 스크립트가 먼저 읽는다.
  var DEFAULT_KEY = 'bo_theme_default';
  function readJSON(key) { try { return JSON.parse(storeGet(key) || 'null') || {}; } catch (e) { return {}; } }
  var defaults = { theme: readJSON(DEFAULT_KEY).theme || 'dark', accent: readJSON(DEFAULT_KEY).accent || 'amber' };
  var mine = { theme: readJSON(THEME_KEY).theme || '', accent: readJSON(THEME_KEY).accent || '' };
  function applyTheme() {
    root.setAttribute('data-theme', mine.theme || defaults.theme);
    root.setAttribute('data-accent', mine.accent || defaults.accent);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim() || '#141517';
    setFavicon();
  }
  function saveMine() {
    storeSet(THEME_KEY, JSON.stringify(mine.theme || mine.accent ? mine : {}));
    applyTheme();
  }
  function setDefaults(d) {
    if (d && d.theme) defaults.theme = d.theme;
    if (d && d.accent) defaults.accent = d.accent;
    storeSet(DEFAULT_KEY, JSON.stringify(defaults));
    applyTheme();
  }

  // ── 로고 / 파비콘: 초승달 + '3D'. 로고는 강조색을 따르고, 파비콘은 이 앱의 고유색(빨강)으로 고정해 다른 앱 탭과 구분한다 ──
  var LOGO_INNER = '<rect class="logo-bg" width="64" height="64" rx="15"/>' +
    '<circle class="logo-ink" cx="23" cy="37" r="17"/><circle class="logo-bg" cx="33" cy="29" r="14.5"/>' +
    '<path class="logo-ink" style="stroke:var(--accent);stroke-width:7;stroke-linejoin:round;paint-order:stroke" d="M39.5 30.9Q39.5 33.3 37.9 34.6Q36.3 36 33.3 36Q30.6 36 28.9 34.7Q27.3 33.4 27 31L30.5 30.6Q30.8 33.1 33.3 33.1Q34.6 33.1 35.3 32.5Q36 31.9 36 30.6Q36 29.5 35.1 28.9Q34.3 28.3 32.6 28.3H31.4V25.5H32.6Q34 25.5 34.8 24.9Q35.5 24.2 35.5 23.1Q35.5 22 35 21.4Q34.4 20.8 33.2 20.8Q32.1 20.8 31.5 21.4Q30.8 22 30.7 23.1L27.3 22.8Q27.5 20.6 29.1 19.3Q30.7 18.1 33.3 18.1Q36 18.1 37.5 19.3Q39.1 20.5 39.1 22.7Q39.1 24.3 38.1 25.4Q37.1 26.4 35.4 26.7V26.8Q37.3 27 38.4 28.1Q39.5 29.2 39.5 30.9ZM56 26.9Q56 29.6 55 31.6Q53.9 33.6 52 34.6Q50.1 35.7 47.6 35.7H40.6V18.3H46.9Q51.2 18.3 53.6 20.5Q56 22.7 56 26.9ZM52.4 26.9Q52.4 24.1 50.9 22.6Q49.5 21.1 46.8 21.1H44.2V32.9H47.3Q49.6 32.9 51 31.3Q52.4 29.6 52.4 26.9Z"/>';
  var BRAND_HTML = '<i>B</i>ook<i>O</i>asis<i>3D</i>';
  var FAVICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#dc3a34"/><circle cx="23" cy="37" r="17" fill="#fff"/><circle cx="33" cy="29" r="14.5" fill="#dc3a34"/><path d="M39.5 30.9Q39.5 33.3 37.9 34.6Q36.3 36 33.3 36Q30.6 36 28.9 34.7Q27.3 33.4 27 31L30.5 30.6Q30.8 33.1 33.3 33.1Q34.6 33.1 35.3 32.5Q36 31.9 36 30.6Q36 29.5 35.1 28.9Q34.3 28.3 32.6 28.3H31.4V25.5H32.6Q34 25.5 34.8 24.9Q35.5 24.2 35.5 23.1Q35.5 22 35 21.4Q34.4 20.8 33.2 20.8Q32.1 20.8 31.5 21.4Q30.8 22 30.7 23.1L27.3 22.8Q27.5 20.6 29.1 19.3Q30.7 18.1 33.3 18.1Q36 18.1 37.5 19.3Q39.1 20.5 39.1 22.7Q39.1 24.3 38.1 25.4Q37.1 26.4 35.4 26.7V26.8Q37.3 27 38.4 28.1Q39.5 29.2 39.5 30.9ZM56 26.9Q56 29.6 55 31.6Q53.9 33.6 52 34.6Q50.1 35.7 47.6 35.7H40.6V18.3H46.9Q51.2 18.3 53.6 20.5Q56 22.7 56 26.9ZM52.4 26.9Q52.4 24.1 50.9 22.6Q49.5 21.1 46.8 21.1H44.2V32.9H47.3Q49.6 32.9 51 31.3Q52.4 29.6 52.4 26.9Z" fill="#fff" stroke="#dc3a34" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/></svg>';
  function setFavicon() {
    var link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.type = 'image/svg+xml';
    link.href = 'data:image/svg+xml,' + encodeURIComponent(FAVICON_SVG);
  }
  applyTheme();

  // 로그인 화면: 테마·파비콘·로고만 쓰고 화면 틀(메뉴)은 만들지 않는다
  if (document.body.classList.contains('login-body')) {
    var loginMark = document.querySelector('.login-brand .brand-mark');
    if (loginMark) loginMark.innerHTML = '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true">' + LOGO_INNER + '</svg>';
    var loginName = document.querySelector('.login-brand .brand-name');
    if (loginName) loginName.innerHTML = BRAND_HTML;
    window.GdwShell = { setDefaults: setDefaults };
    return;
  }

  // 로그인이 풀리면(만료, 비밀번호 변경, 계정 삭제) API가 401을 주므로 로그인 화면으로. 로그인 뒤 지금 화면으로 돌아온다
  if (window.fetch) {
    var rawFetch = window.fetch.bind(window);
    window.fetch = function () {
      return rawFetch.apply(null, arguments).then(function (res) {
        if (res.status === 401) {
          var page = location.pathname.split('/').filter(Boolean)[0] || '';
          location.href = 'login#' + encodeURIComponent(page + location.hash);
        }
        return res;
      });
    };
  }
  function api(path, body) {  // 설정 창의 계정 요청: 실패면 서버의 오류 문구로 reject
    return fetch(path, body === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || d.success === false) throw new Error(d.error || 'HTTP ' + r.status);
          return d;
        });
      });
  }
  function toast(msg, kind) {
    var t = h('div', { class: 'shell-toast' + (kind ? ' ' + kind : ''), role: 'status', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3000);
  }

  // ── 창 (YMPlayer util.js modal과 같은 모양) ──
  function modal(title, body, actions) {
    var wrap;
    function close() { if (wrap) wrap.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(ev) { if (ev.key === 'Escape') close(); }
    wrap = h('div', { class: 'modal', onclick: function (e) { if (e.target === wrap) close(); } }, [
      h('div', { class: 'modal-card', role: 'dialog', 'aria-label': title }, [
        h('div', { class: 'modal-head' }, [h('h3', { text: title }),
          h('button', { type: 'button', class: 'icon-btn', title: '닫기', 'aria-label': '닫기', onclick: function () { close(); } }, [icon('xmark')])]),
        h('div', { class: 'modal-body' }, [body]),
        actions && actions.length ? h('div', { class: 'modal-foot' }, actions) : null])]);
    document.body.appendChild(wrap);
    document.addEventListener('keydown', onKey);
    return { el: wrap, close: close };
  }
  function swatch(t) {
    var sw = h('div', { class: 'sw' });
    t.colors.forEach(function (c) { var i = document.createElement('i'); i.style.background = c; sw.appendChild(i); });
    return sw;
  }
  /** 테마 고르기 (YMPlayer themePicker). admin이면 서버 기본값을 고른다. */
  function themePicker(admin) {
    var cur = admin ? { theme: defaults.theme, accent: defaults.accent } : { theme: mine.theme, accent: mine.accent };
    var box = h('div', { class: 'theme-pick' });
    function pick(key, id) {
      cur[key] = id;
      if (admin) {
        fetch('api/ui-prefs', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cur) }).then(function (r) { return r.json(); }).then(function (d) { if (d.ui) setDefaults(d.ui); draw(); });
      } else { mine = { theme: cur.theme, accent: cur.accent }; saveMine(); }
      draw();
    }
    function draw() {
      var shownTheme = cur.theme || defaults.theme, shownAccent = cur.accent || defaults.accent;
      while (box.firstChild) box.removeChild(box.firstChild);
      var grid = h('div', { class: 'theme-grid' });
      THEMES.forEach(function (t) {
        grid.appendChild(h('button', { type: 'button', class: 'theme-opt' + (shownTheme === t.id ? ' on' : ''),
          onclick: function () { pick('theme', t.id); } }, [swatch(t), h('span', { text: t.label })]));
      });
      var row = h('div', { class: 'accent-row' });
      ACCENTS.forEach(function (a) {
        var b = h('button', { type: 'button', class: 'accent-opt' + (shownAccent === a.id ? ' on' : ''), title: a.label, 'aria-label': a.label,
          onclick: function () { pick('accent', a.id); } }, [shownAccent === a.id ? icon('check') : null]);
        b.style.background = a.color;
        row.appendChild(b);
      });
      box.appendChild(h('div', {}, [h('h4', { text: admin ? '기본 테마 (모든 브라우저)' : '테마' }), grid]));
      box.appendChild(h('div', {}, [h('h4', { text: '강조색' }), row]));
      if (!admin) {
        var cb = h('input', { type: 'checkbox' });
        cb.checked = !cur.theme && !cur.accent;
        cb.addEventListener('change', function () {
          if (cb.checked) { cur.theme = ''; cur.accent = ''; mine = { theme: '', accent: '' }; saveMine(); draw(); }
        });
        box.appendChild(h('label', { class: 'theme-default' }, [cb, document.createTextNode('설정의 기본 테마 쓰기')]));
      }
    }
    draw();
    return box;
  }
  function openThemeDialog() {
    var m = modal('테마', themePicker(false), [h('button', { type: 'button', class: 'btn btn-accent', text: '닫기', onclick: function () { m.close(); } })]);
  }
  /** 설정 (YMPlayer 설정의 탭 구성 중 이 프로그램에 맞는 것: 화면 / 정보) */
  function openSettings() {
    var body = h('div', { class: 'settings-dialog' });
    var tabs = h('div', { class: 'tabs' });
    var pane = h('div', { class: 'settings-pane' });
    var pages = {
      '화면': function () {
        return h('div', {}, [h('p', { class: 'muted', text: '모든 브라우저의 기본 테마입니다. 브라우저마다 따로 고르려면 왼쪽 아래 계정 옆의 팔레트 버튼을 쓰세요.' }),
          themePicker(true)]);
      },
      '사용자': usersPane,
      '정보': function () {
        var list = h('div', { class: 'about-list' });
        list.appendChild(h('div', { class: 'about-row' }, [h('span', { text: 'BookOasis 3D 서재' }), h('b', { text: info.version ? 'v' + info.version : '-' })]));
        list.appendChild(h('div', { class: 'about-row' }, [h('span', { text: '오락실 (미니게임)' }), h('b', { text: info.mini === false ? '꺼짐 (MINI_ENABLED)' : '켜짐' })]));
        var up = info.update || {};
        list.appendChild(h('div', { class: 'about-row' }, [h('span', { text: '최신 버전 (GitHub)' }),
          h('b', { text: up.latest ? ('v' + up.latest + (up.available ? ' · 업데이트 있음' : ' · 최신')) :
            (up.error ? '확인 실패' : '확인 중') })]));
        if (up.available) {
          list.appendChild(h('p', { class: 'muted', text: '업데이트: 설치 폴더에서 git pull 후 서비스 재시작 ' +
            '(예: cd /opt/bookoasis_3d && git pull && systemctl restart bookoasis_3d)' }));
        }
        return h('div', {}, [list, h('p', { class: 'muted', text: 'BookOasis DB·주소, 오락실, 배달 토큰 같은 실행 환경은 .env에서 바꿉니다 (env.example, docs/guide.md).' })]);
      }
    };
    pages['변경 내역'] = function () {   // CHANGELOG.md를 받아 버전별로 보여 준다 (제목·목록만 꾸미는 간단한 표시)
      var box = h('div', { class: 'changelog' }, [h('p', { class: 'muted', text: '불러오는 중...' })]);
      fetch('api/changelog', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
        while (box.firstChild) box.removeChild(box.firstChild);
        var text = String(d.text || '');
        if (!text) { box.appendChild(h('p', { class: 'muted', text: '변경 내역 파일(CHANGELOG.md)이 없습니다.' })); return; }
        var ul = null;
        function inline(el, line) {   // **굵게**와 `코드`만
          line.split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(function (part) {
            if (/^\*\*.+\*\*$/.test(part)) el.appendChild(h('b', { text: part.slice(2, -2) }));
            else if (/^`.+`$/.test(part)) el.appendChild(h('code', { text: part.slice(1, -1) }));
            else if (part) el.appendChild(document.createTextNode(part.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')));
          });
          return el;
        }
        text.split('\n').forEach(function (raw) {
          var line = raw.replace(/\s+$/, '');
          var m;
          if (!line || line === '---') { ul = null; return; }
          if ((m = /^## (.+)/.exec(line))) {
            ul = null;
            var cur = m[1].trim() === String(d.version || '');
            box.appendChild(h('h4', { class: 'changelog-ver' + (cur ? ' current' : ''), text: 'v' + m[1].trim() + (cur ? '  · 지금 버전' : '') }));
            return;
          }
          if (/^# /.test(line)) return;
          if ((m = /^(\s*)- (.+)/.exec(line))) {
            if (!ul) { ul = h('ul', { class: 'changelog-list' }); box.appendChild(ul); }
            var li = inline(h('li', {}), m[2]); if (m[1].length >= 2) li.className = 'sub';
            ul.appendChild(li); return;
          }
          ul = null; box.appendChild(inline(h('p', { class: 'muted' }), line));
        });
      }).catch(function () { while (box.firstChild) box.removeChild(box.firstChild); box.appendChild(h('p', { class: 'muted', text: '변경 내역을 불러오지 못했습니다.' })); });
      return box;
    };
    function show(name) {
      tabs.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t.textContent === name); });
      while (pane.firstChild) pane.removeChild(pane.firstChild);
      pane.appendChild(pages[name]());
    }
    Object.keys(pages).forEach(function (name) {
      tabs.appendChild(h('button', { type: 'button', class: 'tab', text: name, onclick: function () { show(name); } }));
    });
    body.appendChild(tabs);
    body.appendChild(pane);
    var m = modal('설정', body, [h('button', { type: 'button', class: 'btn btn-accent', text: '닫기', onclick: function () { m.close(); } })]);
    show('화면');
  }
  var info = {};

  /** 설정 > 사용자 (YMPlayer 사용자 관리): 관리자 / 관람자(3D 서재만, 성인 층 허용 여부) */
  function usersPane() {
    var box = h('div', { class: 'users-box' });
    function load() {
      while (box.firstChild) box.removeChild(box.firstChild);
      box.appendChild(h('p', { class: 'muted', text: '로그인할 수 있는 사람. 관리자는 모든 화면을, 관람자는 3D 서재 보기·읽기·함께 보기만 쓸 수 있습니다' +
        '(성인 층은 허용한 관람자만). 비밀번호를 바꾸면 그 사람의 다른 기기 로그인은 끊깁니다.' }));
      var list = h('div', { class: 'about-list' });
      box.appendChild(list);
      api('api/users').then(function (d) {
        d.users.forEach(function (u) {
          var me = u.username === info.user;
          var pw = h('button', { type: 'button', class: 'icon-btn', title: '비밀번호 바꾸기', 'aria-label': '비밀번호 바꾸기', onclick: function () {
            if (me) { changePassword(); return; }
            var v = window.prompt(u.username + '의 새 비밀번호 (6자 이상)');
            if (!v) return;
            api('api/users/password', { username: u.username, password: v })
              .then(function () { toast('비밀번호를 바꿨습니다.', 'success'); }, function (e) { toast(e.message, 'error'); });
          } }, [icon('key')]);
          var del = me ? null : h('button', { type: 'button', class: 'icon-btn', title: '지우기', 'aria-label': '지우기', onclick: function () {
            if (!window.confirm(u.username + ' 사용자를 지울까요?')) return;
            api('api/users/delete', { username: u.username }).then(load, function (e) { toast(e.message, 'error'); });
          } }, [icon('trash')]);
          var roleSel = h('select', { class: 'input', title: '권한', 'aria-label': u.username + ' 권한' }, [
            h('option', { value: 'admin', text: '관리자' }), h('option', { value: 'viewer', text: '관람자' }),
            h('option', { value: 'viewer+adult', text: '관람자 (성인 층 허용)' })]);
          roleSel.value = u.role === 'viewer' ? (u.adult ? 'viewer+adult' : 'viewer') : 'admin';
          roleSel.disabled = me;
          roleSel.addEventListener('change', function () {
            var v = roleSel.value;
            api('api/users/role', { username: u.username, role: v === 'admin' ? 'admin' : 'viewer', adult: v === 'viewer+adult' })
              .then(function () { toast('권한을 바꿨습니다.', 'success'); }, function (e) { toast(e.message, 'error'); load(); });
          });
          list.appendChild(h('div', { class: 'about-row' }, [h('span', { text: u.username + (me ? ' (나)' : '') }),
            h('span', { class: 'row-actions' }, [roleSel, pw, del])]));
        });
      }, function (e) { box.appendChild(h('p', { class: 'muted', text: e.message })); });
      var name = h('input', { class: 'input', type: 'text', placeholder: '아이디', autocomplete: 'off' });
      var pass = h('input', { class: 'input', type: 'password', placeholder: '비밀번호 (6자 이상)', autocomplete: 'new-password' });
      var newRole = h('select', { class: 'input', 'aria-label': '권한' }, [
        h('option', { value: 'viewer', text: '관람자 (3D 서재만)' }), h('option', { value: 'viewer+adult', text: '관람자 (성인 층 허용)' }),
        h('option', { value: 'admin', text: '관리자' })]);
      var add = h('button', { type: 'button', class: 'btn btn-accent', text: '추가', onclick: function () {
        var rv = newRole.value;
        api('api/users', { username: name.value.trim(), password: pass.value, role: rv === 'admin' ? 'admin' : 'viewer', adult: rv === 'viewer+adult' })
          .then(function () { toast('추가했습니다.', 'success'); load(); }, function (e) { toast(e.message, 'error'); });
      } });
      box.appendChild(h('h4', { text: '사용자 추가' }));
      box.appendChild(h('div', { class: 'user-add' }, [name, pass, newRole, add]));
    }
    load();
    return box;
  }
  /** 내 비밀번호 바꾸기 (YMPlayer와 같음): 바꾸면 다른 기기의 로그인은 끊기고 이 기기는 새 쿠키 */
  function changePassword() {
    var cur = h('input', { class: 'input', type: 'password', placeholder: '지금 비밀번호', autocomplete: 'current-password' });
    var next = h('input', { class: 'input', type: 'password', placeholder: '새 비밀번호 (6자 이상)', autocomplete: 'new-password' });
    var again = h('input', { class: 'input', type: 'password', placeholder: '새 비밀번호 확인', autocomplete: 'new-password' });
    var save = h('button', { type: 'button', class: 'btn btn-accent', text: '바꾸기' });
    var m = modal('비밀번호 변경', h('div', { class: 'pw-fields' }, [cur, next, again,
      h('span', { class: 'muted', text: '바꾸면 다른 기기의 로그인은 끊깁니다.' })]), [save]);
    save.addEventListener('click', function () {
      if (next.value !== again.value) { toast('새 비밀번호 확인이 다릅니다.', 'error'); return; }
      save.disabled = true;
      api('api/auth/password', { current: cur.value, 'new': next.value })
        .then(function () { m.close(); toast('비밀번호를 바꿨습니다.', 'success'); }, function (e) { toast(e.message, 'error'); })
        .then(function () { save.disabled = false; });
    });
    cur.focus();
  }
  function logout() {
    api('api/auth/logout', {}).catch(function () { /* 이미 풀렸어도 로그인 화면으로 */ })
      .then(function () { location.href = 'login'; });
  }

  // ── 원래 탭 막대와 연결 ──
  function tabBar() { return mod && mod.tabsSel ? document.querySelector(mod.tabsSel) : null; }
  function tabButton(tab) { var bar = tabBar(); return bar ? bar.querySelector('[data-tab="' + tab + '"]') : null; }
  function activeTab() {
    if (mod && mod.hashNav) {  // 미니게임: 화면이 지금 띄운 게임
      var hub = window.YmMiniGameHub;
      return (hub && hub.current) || decodeURIComponent((location.hash || '').slice(1));
    }
    var bar = tabBar(), on = bar && bar.querySelector('.is-on, .active');
    return on ? on.getAttribute('data-tab') : '';
  }
  function openTab(tab, push) {
    if (mod && mod.hashNav) {  // 화면이 #게임id 변화를 보고 게임을 바꾼다
      if (location.hash !== '#' + tab) location.hash = tab;
      document.body.classList.remove('nav-open');
      return true;
    }
    var btn = tabButton(tab);
    if (!btn) return false;
    btn.click();
    if (push !== false) { try { history.replaceState(null, '', '#' + tab); } catch (e) { /* 무시 */ } }
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
    return true;
  }

  // ── 위쪽 바 ──
  var verEl = h('span', { class: 'brand-ver' });
  var mark = h('span', { class: 'brand-mark' });
  mark.innerHTML = '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true">' + LOGO_INNER + '</svg>';
  mark.appendChild(verEl);
  // 이름: B·O·A 머리글자만 로고·파비콘과 같은 강조색
  var brandName = h('span', { class: 'brand-name', title: 'BookOasis 3D' });
  brandName.innerHTML = BRAND_HTML;
  var crumbTab = h('b', { text: '' });
  var top = h('header', { class: 'topbar' }, [
    h('button', { type: 'button', class: 'icon-btn menu-btn', title: '메뉴', 'aria-label': '메뉴',
      onclick: function () { document.body.classList.toggle('nav-open'); } }, [icon('bars')]),
    h('a', { class: 'brand', href: './' }, [mark, brandName]),
    h('div', { class: 'crumbs' }, [h('span', { text: mod ? mod.title : '' }), h('span', { class: 'sep', text: '›' }), crumbTab])
  ]);

  // ── 메뉴 순서 (설정 > 메뉴). 서버 값(ui_prefs.json의 nav)을 브라우저에도 적어 두어 다음에 열 때 바로 그 순서로 그린다 ──
  var navOrder = (function () { var n = readJSON(NAV_KEY); return { groups: n.groups || [], items: n.items || {} }; })();
  function byOrder(list, order, key) {  // order에 있는 것은 그 순서로 앞에, 없는 것(새 메뉴)은 원래 순서대로 뒤에
    var rank = {};
    (order || []).forEach(function (id, i) { rank[id] = i; });
    return list.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) {
      var ra = key(a.x) in rank ? rank[key(a.x)] : order.length + a.i;
      var rb = key(b.x) in rank ? rank[key(b.x)] : order.length + b.i;
      return ra - rb;
    }).map(function (o) { return o.x; });
  }
  function orderedMenu() { return byOrder(MENU, navOrder.groups, function (m) { return m.id; }); }
  function orderedItems(m) { return byOrder(m.items, navOrder.items[m.id] || [], function (it) { return it.tab; }); }
  function applyNavOrder() {
    var foot = nav.querySelector('.nav-footer');
    orderedMenu().forEach(function (m) {
      var g = nav.querySelector('.nav-group[data-module="' + m.id + '"]');
      if (g) nav.insertBefore(g, foot);
      orderedItems(m).forEach(function (it) {
        var link = m.itemsEl && m.itemsEl.querySelector('.nav-link[data-tab="' + CSS.escape(it.tab) + '"]');
        if (link) m.itemsEl.appendChild(link);
      });
    });
  }

  // ── 사이드바 ──
  var nav = h('nav', { id: 'nav', class: 'sidebar', 'aria-label': '메뉴' });
  var groups = [];
  function openGroup(id) {
    groups.forEach(function (g) {
      var open = g.getAttribute('data-module') === id;
      g.classList.toggle('collapsed', !open);
      g.querySelector('.nav-head').setAttribute('aria-expanded', String(open));
    });
    storeSet(OPEN_KEY, id || '');
  }
  function faIcon(cls) {  // 게임 manifest의 Font Awesome 아이콘
    var span = h('span', { class: 'app-icon', 'aria-hidden': 'true' });
    span.appendChild(h('i', { class: cls }));
    return span;
  }
  function addItem(m, it) {
    var link = h('a', { class: 'nav-link', href: m.href + '#' + it.tab, 'data-tab': it.tab, 'data-module': m.id },
      [it.fa ? faIcon(it.fa) : icon(it.icon), h('span', { text: it.label })]);
    if (m.id === current) {
      link.addEventListener('click', function (ev) {
        if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;  // 새 탭으로 열기는 그대로
        if (openTab(it.tab)) ev.preventDefault();
      });
    }
    m.itemsEl.appendChild(link);
  }
  orderedMenu().forEach(function (m) {
    var group = h('div', { class: 'nav-group', 'data-module': m.id });
    var head = h('button', { type: 'button', class: 'nav-head nav-toggle', title: m.title + ' 메뉴 펼치기/접기',
      onclick: function () { openGroup(group.classList.contains('collapsed') ? m.id : null); } },
      [h('span', { text: m.title }), icon('chevron-down', 'nav-chevron')]);
    var items = h('div', { class: 'nav-items' });
    m.itemsEl = items;
    orderedItems(m).forEach(function (it) { addItem(m, it); });
    group.appendChild(head);
    group.appendChild(items);
    groups.push(group);
    nav.appendChild(group);
  });
  // 처음에는 지금 화면의 모듈을 펼친다
  openGroup(current || storeGet(OPEN_KEY));

  // 아래 (YMPlayer와 같은 구성): 설정, 그리고 계정 줄 (테마 버튼)
  var who = h('div', { class: 'who' }, [h('b', { text: '' }), h('span', { text: '' })]);
  var avatar = h('span', { class: 'avatar', text: 'A' });
  nav.appendChild(h('div', { class: 'nav-footer' }, [
    h('a', { class: 'nav-link', href: '#', onclick: function (ev) { ev.preventDefault(); openSettings(); } },
      [icon('gear'), h('span', { text: '설정' })]),
    h('div', { class: 'nav-account' }, [avatar, who,
      h('button', { type: 'button', class: 'icon-btn', title: '테마', 'aria-label': '테마', onclick: openThemeDialog }, [icon('palette')]),
      h('button', { type: 'button', class: 'icon-btn', title: '비밀번호 변경', 'aria-label': '비밀번호 변경', onclick: changePassword }, [icon('key')]),
      h('button', { type: 'button', class: 'icon-btn', title: '로그아웃', 'aria-label': '로그아웃', onclick: logout }, [icon('right-from-bracket')])])
  ]));

  var scrim = h('div', { class: 'nav-scrim', onclick: function () { document.body.classList.remove('nav-open'); } });

  // 본문을 .main으로 감싼다
  var main = h('main', { id: 'main', class: 'main' });
  while (document.body.firstChild) main.appendChild(document.body.firstChild);
  document.body.appendChild(top);
  document.body.appendChild(nav);
  document.body.appendChild(scrim);
  document.body.appendChild(main);

  // ── 선택 표시: 탭이 바뀌면(화면 안의 다른 버튼으로 바뀐 경우 포함) 메뉴와 위쪽 위치도 따라간다 ──
  function syncActive() {
    var tab = activeTab();
    nav.querySelectorAll('.nav-link[data-module="' + current + '"]').forEach(function (a) {
      var on = a.getAttribute('data-tab') === tab;
      a.classList.toggle('active', on);
      if (on) { a.setAttribute('aria-current', 'page'); crumbTab.textContent = a.textContent; } else a.removeAttribute('aria-current');
    });
  }
  var bar = tabBar();
  if (bar && window.MutationObserver) {
    new MutationObserver(syncActive).observe(bar, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  function fromHash() {
    var tab = decodeURIComponent((location.hash || '').slice(1));
    if (tab && tabButton(tab)) openTab(tab, false);
    syncActive();
  }
  window.addEventListener('hashchange', fromHash);
  document.addEventListener('mini:mounted', syncActive);  // 미니게임 화면이 게임을 바꿨을 때
  fromHash();

  // 켜진 모듈·버전·로그인 이름 (서버의 /api/modules)
  fetch('api/modules', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (m) {
    groups.forEach(function (g) { g.hidden = !m[g.getAttribute('data-module')]; });
    info = m;
    if (m.ui) setDefaults(m.ui);
    if (m.ui && m.ui.nav) {  // 다른 브라우저에서 바꾼 순서
      navOrder = { groups: m.ui.nav.groups || [], items: m.ui.nav.items || {} };
      storeSet(NAV_KEY, JSON.stringify(navOrder));
    }
    // 설정으로 꺼진 하위 메뉴 숨기기 (needs: /api/modules의 키 - 예: Plex 설정은 gdwplx)
    MENU.forEach(function (g) {
      (g.items || []).forEach(function (it) {
        if (!it.needs || m[it.needs]) return;
        var link = g.itemsEl && g.itemsEl.querySelector('.nav-link[data-tab="' + CSS.escape(it.tab) + '"]');
        if (link) link.hidden = true;
        if (g.id === current) {
          var btn = tabButton(it.tab);
          if (btn) {
            btn.hidden = true;
            var pane = document.querySelector('[data-pane="' + CSS.escape(it.tab) + '"]');
            if (pane) pane.hidden = true;
            if (btn.classList.contains('is-on') || btn.classList.contains('active') || location.hash === '#' + it.tab) {
              var first = tabBar() && tabBar().querySelector('[data-tab]:not([hidden])');
              if (first) first.click();
            }
          }
        }
      });
    });
    applyNavOrder();  // 서버에서 받은 게임 메뉴도 순서대로
    syncActive();
    // 아이콘 배지: 지금 보는 화면의 모듈 버전 (드라이브 변경 감시 / 웹툰 다운로더 / 미니게임마다 다름)
    var ver = (m.versions && current && m.versions[current]) || m.version;
    if (ver) { verEl.textContent = ver; document.title = document.title + ' · v' + ver; }
    // 새 버전이 있으면 배지를 빨갛게 + 점, 마우스를 올리면 버전과 업데이트 명령 (설정 > 정보에도 나옴)
    var up = m.update || {};
    if (up.available) {
      verEl.classList.add('has-update');
      mark.title = '새 버전 v' + up.latest + ' (지금 v' + up.current + ')\n업데이트: git pull 후 서비스 재시작';
      if (!ver) verEl.textContent = 'NEW';
    } else if (up.latest) {
      mark.title = '최신 버전입니다 (v' + up.current + ')';
    }
    var name = m.user || '?';
    who.firstChild.textContent = name;
    who.lastChild.textContent = m.role === 'viewer' ? '관람자' : '관리자';
    if (m.role === 'viewer') {   // 관람자: 설정 메뉴와 3D 서재의 설정 하위 메뉴를 숨긴다 (서버도 막음)
      document.body.classList.add('is-viewer');
      var setLink = nav.querySelector('.nav-footer > .nav-link'); if (setLink) setLink.style.display = 'none';   // hidden은 CSS display에 밀린다
      var l3 = MENU.filter(function (x) { return x.id === 'lib3d'; })[0];
      (l3.items || []).forEach(function (it) {
        if (it.tab === 'hall') return;
        var link = l3.itemsEl && l3.itemsEl.querySelector('.nav-link[data-tab="' + CSS.escape(it.tab) + '"]');
        if (link) link.style.display = 'none';
      });
    }
    avatar.textContent = name.slice(0, 1).toUpperCase();
  }).catch(function () {});
})();
