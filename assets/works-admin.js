/* 모든 작업 — 작품 추가 · 대표작 ON/OFF (관리자만 버튼이 보임, 저장된 결과는 이 브라우저에서 뷰어에게도 보임)
   - 카테고리마다 맨 끝 [+ 작품 추가] 칸 → 새 카드가 생기고, 카드 글을 바로 고칠 수 있음
   - 카드 썸네일 오른쪽 위 [대표작 ON/OFF] → 썸네일에 대표작 태그가 붙고 빠짐
   - 저장: localStorage  works:added (추가한 작품 목록) · works:feat (대표작 설정)
   반드시 admin.js · editor.js 다음에 불러옴 (기존 글 편집 번호가 어긋나지 않게) */
(function () {
  if (!document.getElementById('w-tabs')) return;
  var ADMIN = !!window.PF_ADMIN;
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { alert('저장 공간이 부족해요.'); } }
  var added = get('works:added', []), feat = get('works:feat', {}), hidden = get('works:hidden', []);

  var st = document.createElement('style');
  st.textContent =
    '.wa-ctl{position:absolute;right:10px;top:10px;z-index:3;border:0;border-radius:999px;padding:5px 10px;font:600 12px/1 inherit;background:rgba(0,0,0,.65);color:#fff;cursor:pointer;opacity:0;transition:opacity .15s}' +
    '.w-card:hover .wa-ctl,.wa-ctl:focus-visible{opacity:1}' +
    '.wa-feat{top:auto;bottom:10px}' +
    '.wa-ctl.on{background:var(--color-primary,#7c5cff)}' +
    '.wa-del{right:auto;left:10px;top:auto;bottom:10px}' +
    '.w-thumb{position:relative}' +
    '.wa-add{order:999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:200px;border:2px dashed var(--color-border,rgba(255,255,255,.2));border-radius:var(--radius-16,16px);background:none;color:inherit;font:600 14px/1.4 inherit;cursor:pointer;opacity:.7;transition:opacity .15s,border-color .15s}' +
    '.wa-add:hover,.wa-add:focus-visible{opacity:1;border-color:var(--color-primary,#7c5cff)}' +
    '.wa-add b{font-size:28px;line-height:1}' +
    '.w-card[data-added] [contenteditable="true"]{outline:1px dashed rgba(124,92,255,.5);outline-offset:2px;border-radius:2px;cursor:text}' +
    '.w-card[data-added] [contenteditable="true"]:focus{outline:2px solid var(--color-primary,#7c5cff)}';
  document.head.appendChild(st);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function keyOf(card) { return card.dataset.added ? 'a' + card.dataset.added : card.dataset.cid; }

  /* ---------- 대표작 태그 ---------- */
  function setBadge(card, on) {
    var th = card.querySelector('.w-thumb'), b = th.querySelector('.w-badge');
    if (on && !b) { b = document.createElement('span'); b.className = 'tag blue bold w-badge'; b.textContent = '대표작'; th.appendChild(b); }
    if (!on && b) b.remove();
    var btn = th.querySelector('.wa-feat');
    if (btn) { btn.classList.toggle('on', on); btn.textContent = on ? '대표작 ON' : '대표작 OFF'; btn.setAttribute('aria-pressed', on); }
  }
  function initCard(card) {
    var k = keyOf(card);
    if (k in feat) setBadge(card, !!feat[k]);
    if (!ADMIN) return;
    var th = card.querySelector('.w-thumb');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'wa-ctl wa-feat';
    th.appendChild(btn);
    setBadge(card, !!card.querySelector('.w-badge'));
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var on = !card.querySelector('.w-badge'); setBadge(card, on);
      feat[k] = on; put('works:feat', feat); refresh();
    });
  }

  /* ---------- 추가한 작품 카드 ---------- */
  function cardHtml(w) {
    return '<span class="w-thumb"><span class="thumb r-16x9"><span class="ph"><span>썸네일 16:9</span></span></span></span>' +
      '<span class="w-body">' +
      '<span class="w-meta"><span data-f="org">' + esc(w.org) + '</span> · <span class="num" data-f="year">' + esc(w.year) + '</span></span>' +
      '<b class="w-title" data-f="title">' + esc(w.title) + '</b>' +
      '<span class="w-role" data-f="role">' + esc(w.role) + '</span></span>';
  }
  function makeCard(w) {
    var c = document.createElement('div');
    c.className = 'w-card'; c.setAttribute('data-pop', ''); c.setAttribute('role', 'button'); c.tabIndex = 0;
    c.dataset.added = w.id; c.dataset.cid = 'a' + w.id; c.dataset.year = w.year; c.dataset.org = w.org; c.dataset.images = '';
    c.innerHTML = cardHtml(w);
    c.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.target.isContentEditable) { e.preventDefault(); c.click(); } });
    if (ADMIN) {
      c.querySelectorAll('[data-f]').forEach(function (el) {
        el.setAttribute('contenteditable', 'true');
        el.addEventListener('input', function () {
          w[el.dataset.f] = el.textContent.trim();
          c.dataset.year = w.year; c.dataset.org = w.org; put('works:added', added);
        });
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
      });
      var del = document.createElement('button'); del.type = 'button'; del.className = 'wa-ctl wa-del'; del.textContent = '삭제';
      c.querySelector('.w-thumb').appendChild(del);
      del.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (!confirm('이 작품을 지울까요?')) return;
        added = added.filter(function (x) { return x !== w; }); put('works:added', added);
        delete feat['a' + w.id]; put('works:feat', feat);
        c.remove(); refresh();
      });
    }
    initCard(c);
    return c;
  }
  function gridOf(cat) { var p = document.getElementById('panel-' + cat); return p && p.querySelector('.w-grid'); }
  function place(c, cat) { var g = gridOf(cat); if (!g) return; var add = g.querySelector('.wa-add'); g.insertBefore(c, add); }

  /* ---------- 개수 다시 세기 ---------- */
  function refresh() {
    document.querySelectorAll('#w-tabs [role="tab"]').forEach(function (t) {
      var g = gridOf(t.dataset.cat); t.querySelector('.n').textContent = g ? g.querySelectorAll('.w-card').length : 0;
    });
    if (window.PF_works) window.PF_works.refresh();
  }

  /* 기존 카드: 삭제한 카드는 숨김, 관리자에게는 [삭제] 버튼 */
  document.querySelectorAll('.w-grid .w-card').forEach(function (card) {
    if (hidden.indexOf(card.dataset.cid) >= 0) { card.remove(); return; }
    initCard(card);
    if (!ADMIN) return;
    var del = document.createElement('button'); del.type = 'button'; del.className = 'wa-ctl wa-del'; del.textContent = '삭제';
    card.querySelector('.w-thumb').appendChild(del);
    del.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!confirm('이 작품을 지울까요? (이 카테고리 맨 끝의 [삭제한 작품 되살리기]로 다시 살릴 수 있어요)')) return;
      hidden.push(card.dataset.cid); put('works:hidden', hidden); card.remove(); restoreBtns(); refresh();
    });
  });

  /* 삭제한 기존 카드 되살리기 (관리자) */
  function restoreBtns() {
    if (!ADMIN) return;
    document.querySelectorAll('.wa-restore').forEach(function (b) { b.remove(); });
    if (!hidden.length) return;
    var g = document.querySelector('.w-panel:not([hidden]) .w-grid') || document.querySelector('.w-grid');
    document.querySelectorAll('.w-panel .w-grid').forEach(function (grid) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'wa-add wa-restore';
      b.innerHTML = '<b aria-hidden="true">↺</b>삭제한 작품 되살리기 (' + hidden.length + ')';
      grid.appendChild(b);
      b.addEventListener('click', function () {
        if (!confirm('삭제한 작품 ' + hidden.length + '개를 모두 되살릴까요? (새로고침됩니다)')) return;
        hidden = []; put('works:hidden', hidden); location.reload();
      });
    });
  }
  restoreBtns();

  /* [+ 작품 추가] 칸 */
  if (ADMIN) document.querySelectorAll('.w-panel').forEach(function (p) {
    var cat = p.id.replace('panel-', ''), g = p.querySelector('.w-grid');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'wa-add';
    b.innerHTML = '<b aria-hidden="true">+</b>작품 추가';
    g.appendChild(b);
    b.addEventListener('click', function () {
      var w = { id: Date.now().toString(36), cat: cat, title: '[작품명]', org: '[회사명]', year: String(new Date().getFullYear()), role: '[맡은 일]' };
      if (confirm('대표작으로 설정할까요?\n(나중에 카드의 대표작 버튼으로 바꿀 수 있어요)')) feat['a' + w.id] = true;
      added.push(w); put('works:added', added); put('works:feat', feat);
      var c = makeCard(w); place(c, cat); refresh();
      g.appendChild(b);
      c.scrollIntoView({ block: 'nearest' });
      var t = c.querySelector('.w-title'); if (t) { t.focus(); try { getSelection().selectAllChildren(t); } catch (_) {} }
    });
  });

  /* 저장된 추가 작품 */
  added.forEach(function (w) { place(makeCard(w), w.cat); });
  refresh();
})();
