/* =========================================================
   모든 작업 — 동작만 담당 (카드 내용은 works.html 에 직접 작성)
   1) 탭 전환 + 주소의 ?category= 와 맞추기 + 탭별 카드 개수 자동 표시
   2) 정렬: 최신순(data-year) / 회사별(data-org)
   3) <button class="w-card"> 를 누르면 큰 보기 창(팝업)
   ========================================================= */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#w-tabs [role="tab"]'));
  if (!tabs.length) return;
  var sortBox = $('w-sort'), modal = $('w-modal'), empty = $('w-empty');
  var state = { cat: null, sort: 'recent' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function list(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function panelOf(cat) { return $('panel-' + cat); }
  function cardsOf(cat) { var p = panelOf(cat); return p ? Array.prototype.slice.call(p.querySelectorAll('.w-card')) : []; }
  function tabOf(cat) { return tabs.filter(function (t) { return t.dataset.cat === cat; })[0]; }

  /* 카드 고유 번호 (정렬해도 바뀌지 않음 — 관리자 편집 저장용) */
  Array.prototype.forEach.call(document.querySelectorAll('.w-card'), function (c, i) { c.dataset.cid = i; });

  /* 탭별 개수 */
  tabs.forEach(function (t) { t.querySelector('.n').textContent = cardsOf(t.dataset.cat).length; });

  /* ---------- 탭 ---------- */
  function select(cat, updateUrl) {
    var tab = tabOf(cat) || tabs[0];
    cat = tab.dataset.cat;
    state.cat = cat;

    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var p = panelOf(t.dataset.cat);
      if (p) p.hidden = !on;
    });
    if (tab.scrollIntoView) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    /* 머리 부분 */
    var label = tab.querySelector('.label').textContent;
    var cards = cardsOf(cat);
    $('w-label').textContent = label;
    $('w-count').textContent = cards.length;
    $('w-desc').textContent = tab.dataset.desc || '';
    var ico = $('w-ico');
    ico.className = 'cat-ico ' + (tab.className.match(/hue-\w+/) || [''])[0];
    ico.innerHTML = '<svg class="ico"><use href="#' + tab.dataset.icon + '"/></svg>';
    document.title = label + ' · 모든 작업 | 홍서담 포트폴리오';

    var featured = cards.filter(function (c) { return c.querySelector('.w-badge'); }).length;
    $('w-summary').innerHTML = '전체 <b class="num">' + cards.length + '</b>개' +
      (featured ? ' · 대표작 <b class="num">' + featured + '</b>개 포함' : '');
    empty.hidden = cards.length > 0;
    sortBox.hidden = cards.length < 2;

    if (updateUrl) {
      var url = new URL(location.href);
      url.searchParams.set('category', cat);
      history.replaceState(null, '', url);
    }
    sort();
  }

  document.getElementById('w-tabs').addEventListener('click', function (e) {
    var t = e.target.closest('[role="tab"]');
    if (t) select(t.dataset.cat, true);
  });
  document.getElementById('w-tabs').addEventListener('keydown', function (e) {
    var i = tabs.indexOf(tabOf(state.cat)), n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') n = 0;
    if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    select(tabs[n].dataset.cat, true);
    tabs[n].focus();
  });

  /* ---------- 정렬 (카드 순서만 바꿈) ---------- */
  function sort() {
    var p = panelOf(state.cat);
    if (!p) return;
    var grid = p.querySelector('.w-grid');
    var cards = cardsOf(state.cat);
    var year = function (c) { return +c.dataset.year || 0; };
    cards.sort(function (a, b) {
      if (state.sort === 'org') {
        var o = (a.dataset.org || '').localeCompare(b.dataset.org || '', 'ko');
        if (o) return o;
      }
      return year(b) - year(a);
    });
    cards.forEach(function (c) { grid.appendChild(c); });
  }
  sortBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sort]');
    if (!b) return;
    state.sort = b.dataset.sort;
    Array.prototype.forEach.call(sortBox.children, function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    sort();
  });

  /* ---------- 큰 보기 창 ---------- */
  function thumbHtml(card) {
    var img = card.querySelector('.w-thumb img');
    if (img) return '<span class="thumb r-16x9"><img src="' + esc(img.getAttribute('src')) + '" alt="' + esc(img.alt) + '"></span>';
    return '<span class="thumb r-16x9"><span class="ph"><span>상세 이미지 16:9</span></span></span>';
  }
  function chips(v) { return list(v).map(function (x) { return '<span class="tag num">' + esc(x) + '</span>'; }).join(' '); }

  function openModal(card) {
    var tab = tabOf(state.cat);
    var hue = (tab.className.match(/hue-(\w+)/) || [, ''])[1];
    var title = card.querySelector('.w-title').textContent;
    var role = card.querySelector('.w-role');
    var dur = card.querySelector('.w-dur');
    var d = card.dataset;

    /* 위쪽: 영상이면 플레이어, 아니면 이미지 */
    var top;
    if (state.cat === 'video') {
      var poster = card.querySelector('.w-thumb img');
      top = d.src
        ? '<video class="w-player" controls playsinline preload="metadata" src="' + esc(d.src) + '"' + (poster ? ' poster="' + esc(poster.getAttribute('src')) + '"' : '') + '></video>'
        : '<div class="w-player w-player-ph"><span class="w-play"><svg class="ico"><use href="#i-play-filled"/></svg></span><span class="t-14">영상 파일 연결 예정</span></div>';
    } else {
      var imgs = d.imagesJson ? JSON.parse(d.imagesJson) : list(d.images); /* 관리자가 팝업에서 바꾼 이미지 목록이 있으면 그것을 씀 */
      top = '<div class="w-gallery">' + (imgs.length
        ? imgs.map(function (src) { return '<span class="thumb r-16x9"><img src="' + esc(src) + '" alt="' + esc(title) + '" loading="lazy"></span>'; }).join('')
        : thumbHtml(card)) + '</div>';
    }

    var rows = [
      ['회사', esc(d.org)],
      ['연도', esc(d.year)],
      ['내 역할', role ? esc(role.textContent) : ''],
      ['규격', chips(d.sizes)],
      ['사양', chips(d.spec)],
      ['길이', dur ? esc(dur.textContent) : ''],
      ['사이트', card.hasAttribute('data-link') ? (d.link ? '<a href="' + esc(d.link) + '" target="_blank" rel="noopener">' + esc(d.link) + '</a>' : (window.PF_ADMIN ? '[링크 입력]' : '')) : '']
    ].filter(function (r) { return r[1]; });

    $('w-modal-tags').innerHTML = '<span class="tag bold ' + (hue === 'none' ? '' : hue) + '">' + esc(tab.querySelector('.label').textContent) + '</span>' +
      (card.querySelector('.w-badge') ? '<span class="tag blue bold">대표작</span>' : '');
    $('w-modal-title').textContent = title;
    $('w-modal-body').innerHTML = top + '<dl class="kv w-modal-kv">' +
      rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>';
    /* UI/UX: 사이트 링크가 있으면 위쪽 이미지를 누르면 사이트가 새 창으로 열림 */
    if (d.link) Array.prototype.forEach.call(document.getElementById('w-modal-body').querySelectorAll('.w-gallery .thumb'), function (t) {
      var a = document.createElement('a'); a.href = d.link; a.target = '_blank'; a.rel = 'noopener'; a.title = '사이트 열기'; a.className = 'w-site';
      t.parentNode.insertBefore(a, t); a.appendChild(t);
    });
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    $('w-modal-body').scrollTop = 0;
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[contenteditable="true"], .wa-ctl')) return;
    var card = e.target.closest('button.w-card, .w-card[data-pop]');
    if (card) openModal(card);
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target.closest('[data-close]')) modal.close();
  });
  modal.addEventListener('close', function () {
    Array.prototype.forEach.call(modal.querySelectorAll('video'), function (v) { v.pause(); });
  });

  window.PF_works = { refresh: function () { select(state.cat, false); } };
  select(new URLSearchParams(location.search).get('category'), false);
})();
