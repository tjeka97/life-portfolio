/* 관리자 편집 공통 기능 — 모든 페이지에서 사용
   - 관리자: 주소 끝에 ?admin=edit 로 한 번 열면 이 브라우저가 기억함 (?admin=off 로 해제)
   - 버튼: 글 편집 · HTML 저장 · 되돌리기 (디자인 편집 · 백업은 assets/editor.js)
   - 이미지 칸(.drop): 관리자는 클릭·드래그로 교체, 뷰어는 보기만
   페이지에 붙일 때: </body> 바로 앞에
     <script src="assets/admin.js"></script>
     <script src="assets/editor.js"></script>  (이 순서로) */
(function () {
  /* ---------- 관리자 확인 ---------- */
  var q = new URLSearchParams(location.search).get('admin');
  try {
    if (q === 'edit') localStorage.setItem('pf-admin', '1');
    else if (q === 'off') localStorage.removeItem('pf-admin');
    window.PF_ADMIN = localStorage.getItem('pf-admin') === '1';
  } catch (_) { window.PF_ADMIN = false; }
  if (q !== null) history.replaceState(null, '', location.pathname + location.hash);
  if (!window.PF_ADMIN) document.documentElement.classList.add('viewer');

  /* ---------- 공통 스타일 ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.viewer .drop{cursor:default;outline:none!important}',
    '.viewer .drop .ph span{display:none}',
    '.drop{cursor:pointer;position:relative;outline:2px dashed transparent;outline-offset:-2px;transition:outline-color .15s}',
    '.drop:hover,.drop:focus-visible,.drop.over{outline-color:var(--color-primary,#7c5cff)}',
    '.drop.has-img{aspect-ratio:auto!important}',
    '.drop.has-img img{display:block;width:100%;height:auto;object-fit:initial}',
    '.drop .drop-clear{position:absolute;top:8px;right:8px;z-index:2;border:0;border-radius:6px;padding:4px 8px;font-size:12px;background:rgba(0,0,0,.6);color:#fff;cursor:pointer;opacity:0;transition:opacity .15s}',
    '.drop.has-img:hover .drop-clear,.drop .drop-clear:focus-visible{opacity:1}',
    '.edit-bar{position:fixed;right:20px;top:72px;z-index:100;display:flex;gap:8px}',
    '.edit-bar button{border:0;border-radius:999px;padding:10px 16px;font:600 13px/1 inherit;background:#222;color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.2)}',
    '.edit-bar button.on{background:var(--color-primary,#7c5cff)}',
    'body.editing [data-edit]{outline:1px dashed rgba(124,92,255,.5);outline-offset:2px;border-radius:2px;cursor:text}',
    'body:not(.editing) [data-edit],body:not(.editing) [data-edit] *{outline:none!important;box-shadow:none!important}',
    'body.editing [data-edit]:focus{outline:2px solid var(--color-primary,#7c5cff);background:rgba(124,92,255,.06)}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- 이미지 칸 ---------- */
  var dropKeys = [];
  document.querySelectorAll('.drop').forEach(function (box) {
    var key = 'drop:' + box.dataset.key, ph = box.innerHTML;
    dropKeys.push(key);
    var input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.hidden = true; document.body.appendChild(input);
    function show(src) {
      box.innerHTML = '<img alt="" src="' + src + '"><button type="button" class="drop-clear">지우기</button>'; box.classList.add('has-img');
      box.querySelector('.drop-clear').onclick = function (e) { e.stopPropagation(); box.innerHTML = ph; box.classList.remove('has-img'); try { localStorage.removeItem(key); } catch (_) {} };
    }
    function load(f) {
      if (!f || f.type.indexOf('image/') !== 0) return;
      var r = new FileReader();
      r.onload = function () { show(r.result); try { localStorage.setItem(key, r.result); } catch (_) { alert('이미지가 커서 새로고침하면 사라져요.'); } };
      r.readAsDataURL(f);
    }
    try { var saved = localStorage.getItem(key); if (saved) show(saved); } catch (_) {}
    if (!window.PF_ADMIN) { box.removeAttribute('tabindex'); box.removeAttribute('role'); box.removeAttribute('aria-label'); var b = box.querySelector('.drop-clear'); if (b) b.remove(); return; }
    box.addEventListener('click', function () { input.click(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { load(input.files[0]); input.value = ''; });
    box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('over'); });
    box.addEventListener('dragleave', function () { box.classList.remove('over'); });
    box.addEventListener('drop', function (e) { e.preventDefault(); box.classList.remove('over'); load(e.dataTransfer.files[0]); });
  });

  /* ---------- 그 밖의 이미지·영상 칸 (.thumb · .w-player) ----------
     관리자: 칸에 마우스를 올리면 [교체] [지우기] 버튼, 파일을 끌어다 놓아도 교체
     이미지는 localStorage, 영상 파일은 크기가 커서 IndexedDB(pf-media)에 저장 */
  var mfile = location.pathname.split('/').pop() || 'index.html';
  var mslug = /^project-/.test(mfile) ? mfile.replace(/^project-/, '').replace(/\.html$/, '') : '';
  var mdb = null;
  function idb(cb) {
    if (mdb) return cb(mdb);
    try { var rq = indexedDB.open('pf-media', 1); rq.onupgradeneeded = function () { rq.result.createObjectStore('v'); }; rq.onsuccess = function () { mdb = rq.result; cb(mdb); }; } catch (_) {}
  }
  function vget(k, cb) { idb(function (d) { var r = d.transaction('v').objectStore('v').get(k); r.onsuccess = function () { cb(r.result); }; }); }
  function vset(k, v) { idb(function (d) { var s = d.transaction('v', 'readwrite').objectStore('v'); if (v == null) s.delete(k); else s.put(v, k); }); }
  window.PF_idb = { get: vget, set: vset };
  css.textContent += '\n.ms{position:relative}' +
    '\n.ms .ms-bar{position:absolute;top:8px;right:8px;z-index:3;display:flex;gap:6px;opacity:0;transition:opacity .15s}' +
    '\n.ms:hover .ms-bar,.ms .ms-bar:focus-within{opacity:1}' +
    '\n.ms .ms-bar button{border:0;border-radius:6px;padding:5px 9px;font:600 12px/1 inherit;background:rgba(0,0,0,.65);color:#fff;cursor:pointer}' +
    '\n.ms.over{outline:2px dashed var(--color-primary,#7c5cff);outline-offset:-2px}' +
    '\n.ms .ms-media{width:100%;height:100%;object-fit:cover;display:block}';
  var mediaKeys = [], mi = 0;
  document.querySelectorAll('main .thumb, main .w-player').forEach(function (box) {
    if (box.closest('.drop') || box.querySelector('.drop')) return;
    var hero = mslug && box.closest('.p-hero') && box.classList.contains('thumb');
    var key = hero ? 'drop:' + mslug + '-hero' : 'media:' + location.pathname + ':' + (mi++);
    /* 작업 카드 썸네일은 칸 순서가 아니라 카드 고유번호로 저장 (정렬·삭제·추가해도 안 섞이게). 예전 순서 키는 한 번 옮김 */
    var wc = box.closest('.w-card');
    if (!hero && wc && wc.dataset.cid != null) {
      var nk = 'media:' + location.pathname + ':card' + wc.dataset.cid;
      localStorage.removeItem(nk + ':m');
      /* 복사가 아니라 이동: 저장 공간이 가득 차 있어도 옮겨지도록 예전 키를 먼저 지우고 새 키에 넣음 */
      var ov = localStorage.getItem(key);
      if (ov !== null && localStorage.getItem(nk) === null) {
        localStorage.removeItem(key);
        try { localStorage.setItem(nk, ov); } catch (_) { localStorage.setItem(key, ov); }
      }
      (function (ok, nk2) { vget(ok, function (v) { if (v != null) { vget(nk2, function (n) { if (n == null) vset(nk2, v); vset(ok, null); }); } }); })(key, nk);
      key = nk;
    }
    var isPlayer = box.classList.contains('w-player');
    mediaKeys.push(key);
    var orig = box.innerHTML, img0 = box.querySelector('img'), src0 = img0 && img0.getAttribute('src');
    function restore() { box.innerHTML = orig; addBar(); }
    /* 지운 칸: 파일에 원래 들어 있던 이미지도 이 브라우저에서는 빈 칸으로 보이게 ('none' 표시를 저장) */
    function clearBox() { box.style.background = ''; box.innerHTML = '<div class="ph"><span><svg class="ico-s"><use href="#i-image"/></svg>이미지를 넣어 주세요</span></div>'; addBar(); }
    function showImg(src) {
      var im = box.querySelector('img');
      if (im && img0 && !box.querySelector('.ph')) im.src = src;
      else { box.innerHTML = '<img class="ms-media" alt="" src="' + src + '">'; addBar(); }
    }
    function showVideo(blob) { box.innerHTML = '<video class="ms-media" controls playsinline preload="metadata"></video>'; box.querySelector('video').src = URL.createObjectURL(blob); box.style.background = '#000'; addBar(); }
    function showYt(id) { box.innerHTML = '<iframe class="ms-media" style="border:0" src="https://www.youtube.com/embed/' + id + '" allowfullscreen></iframe>'; addBar(); }
    var input;
    function addBar() {
      if (!window.PF_ADMIN) return;
      var b = document.createElement('span'); b.className = 'ms-bar';
      b.innerHTML = '<button type="button" class="ms-up">교체</button>' + (isPlayer ? '<button type="button" class="ms-yt">유튜브</button>' : '') + '<button type="button" class="ms-del">지우기</button>';
      box.appendChild(b);
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var c = e.target.className;
        if (c === 'ms-up') input.click();
        else if (c === 'ms-yt') {
          var u = prompt('유튜브 영상 주소를 붙여 넣어 주세요'); if (!u) return;
          var m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/); if (!m) { alert('유튜브 주소를 알아볼 수 없어요.'); return; }
          try { localStorage.setItem(key, 'yt:' + m[1]); } catch (_) {} vset(key, null); showYt(m[1]);
        } else if (c === 'ms-del') {
          if (!confirm('이 칸의 이미지·영상을 지울까요?')) return;
          vset(key, null);
          if (orig.indexOf('<img') >= 0 || orig.indexOf('<video') >= 0 || orig.indexOf('<iframe') >= 0) {
            try { localStorage.setItem(key, 'none'); } catch (_) {} clearBox();
          } else {
            try { localStorage.removeItem(key); } catch (_) {} box.style.background = ''; restore();
          }
        }
      });
    }
    function load(f) {
      if (!f) return;
      if (f.type.indexOf('image/') === 0) {
        var r = new FileReader();
        r.onload = function () { showImg(r.result); vset(key, null); try { localStorage.setItem(key, r.result); } catch (_) { alert('이미지가 커서 새로고침하면 사라져요. 용량을 줄여 다시 넣어 주세요.'); } };
        r.readAsDataURL(f);
      } else if (f.type.indexOf('video/') === 0) {
        try { localStorage.setItem(key, 'video'); } catch (_) {}
        vset(key, f); showVideo(f);
      } else alert('이미지 또는 영상 파일만 넣을 수 있어요.');
    }
    var saved = null; try { saved = localStorage.getItem(key); } catch (_) {}
    if (saved === 'none') clearBox();
    else if (saved === 'video') vget(key, function (v) { if (v) showVideo(v); });
    else if (saved && saved.indexOf('yt:') === 0) showYt(saved.slice(3));
    else if (saved) showImg(saved);
    if (!window.PF_ADMIN) return;
    box.classList.add('ms');
    input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*,video/*'; input.hidden = true; document.body.appendChild(input);
    input.addEventListener('change', function () { load(input.files[0]); input.value = ''; });
    box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('over'); });
    box.addEventListener('dragleave', function () { box.classList.remove('over'); });
    box.addEventListener('drop', function (e) { e.preventDefault(); box.classList.remove('over'); load(e.dataTransfer.files[0]); });
    if (!box.querySelector('.ms-bar')) addBar();
  });
  dropKeys = dropKeys.concat(mediaKeys);

  /* ---------- 글 편집 ---------- */
  var file = location.pathname.split('/').pop() || 'index.html';
  var isDetail = /^project-/.test(file);
  var els;
  if (isDetail) {
    /* 상세페이지: 기존 배너 페이지와 같은 기준 (저장된 수정 번호가 어긋나지 않게 유지) */
    var sel = 'main h1, main .result-line, main dt, main dd:not(.progress), main .tag, main .ch-head h2, main .sub-h, main .chapter p, main .constraint > span:not(.tag), main .li b, main .li span, main .caption, main .pager b, main .pager small';
    els = [].slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.drop,.toc,.site-row,[data-ek],.go-link'); });
  } else {
    /* 그 밖의 페이지: 글이 들어 있는 가장 바깥 요소 중, 안에 큰 묶음(카드·목록·이미지)이 없는 것 */
    var cand = 'main h1, main h2, main h3, main h4, main p, main dt, main dd:not(.progress), main li, main .tag, main small, main b, main strong, main figcaption, main .li > span, main .w-title, main .w-role, main .w-meta, main .btn';
    var block = 'div, p, ul, ol, dl, section, article, aside, nav, h1, h2, h3, h4, img, .thumb, .tag, .btn';
    els = [].slice.call(document.querySelectorAll(cand)).filter(function (el) {
      if (el.closest('.drop,.toc,.edit-bar,[data-ek],.go-link') || !el.textContent.trim()) return false;
      if (el.querySelector(block)) return false;
      var p = el.parentElement;
      while (p && p.tagName !== 'MAIN') { if (p.matches(cand) && !p.querySelector(block.replace(', .tag, .btn', '')) ) return false; p = p.parentElement; }
      return true;
    });
  }
  /* 빠진 곳 보충: 헤더·본문·푸터에서 글자가 직접 들어 있는 요소를 모두 찾아 뒤에 덧붙임
     (기존 번호는 그대로 두고 뒤에만 붙여서, 이미 저장한 수정이 어긋나지 않게) */
  (function () {
    var skip = 'script,style,noscript,svg,input,textarea,select,option,.edit-bar,.de-panel,.de-pop,.ms-bar,.drop-clear,.drop,.ph,[data-link-edit],.site-row,[data-ek],.go-link';
    var roots = document.querySelectorAll('body > header, header.site-header, .gnb, main, body > footer, footer');
    var seen = new Set(els);
    function covered(el) { for (var p = el; p; p = p.parentElement) if (seen.has(p)) return true; return false; }
    var walker, list = [];
    [].forEach.call(roots, function (root) {
      walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      var n; while ((n = walker.nextNode())) if (n.nodeValue.trim()) list.push(n);
    });
    list.forEach(function (n) {
      var el = n.parentElement;
      if (!el || el.closest(skip) || covered(el)) return;
      /* 안에 이미 편집되는 요소가 있으면, 이 글자 조각만 감싸서 따로 편집 */
      if (els.some(function (x) { return el.contains(x); })) {
        var w = document.createElement('span'); w.setAttribute('data-tw', ''); n.parentNode.insertBefore(w, n); w.appendChild(n); el = w;
      }
      seen.add(el); els.push(el);
    });
  })();
  var pre = 'edit:' + location.pathname + ':';
  /* 나중에 추가한 글(data-ek="이름")은 순서 번호 대신 이름으로 저장 → 기존 수정 번호가 밀리지 않음 */
  var nBase = els.length;
  [].forEach.call(document.querySelectorAll('main [data-ek]'), function (el) { els.push(el); });
  els.forEach(function (el, i) {
    var key = i < nBase ? pre + i : pre + 'k:' + el.getAttribute('data-ek');
    el.setAttribute('data-edit', i);
    try { var v = localStorage.getItem(key); if (v !== null) el.innerHTML = v; } catch (_) {}
    el.addEventListener('input', function () { try { localStorage.setItem(key, el.innerHTML); } catch (_) {} });
    el.addEventListener('click', function (e) { if (document.body.classList.contains('editing')) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
  /* 기여도: % 글자를 고치면 막대 길이도 같이 바뀜 (0~100) */
  function syncPct(pct) {
    var m = pct.textContent.match(/([0-9]+(?:[.][0-9]+)?)/), bar = pct.parentElement && pct.parentElement.querySelector('.bar i');
    if (m && bar) bar.style.setProperty('--p', Math.max(0, Math.min(100, +m[1])) + '%');
  }
  document.querySelectorAll('.progress .pct').forEach(syncPct);
  document.addEventListener('input', function (e) { var p = e.target.closest && e.target.closest('.progress'); if (p) { var t = p.querySelector('.pct'); if (t) syncPct(t); } });
  if (!window.PF_ADMIN) { els.forEach(function (el) { el.removeAttribute('data-edit'); }); return; }

  /* 상세페이지 제목을 목록 카드용으로 저장 (assets/card-sync.js 가 읽음) */
  var h1 = document.querySelector('main h1');
  function meta() { try { localStorage.setItem('meta:' + file + ':title', h1.textContent.trim()); } catch (_) {} }
  if (isDetail && h1) { meta(); h1.addEventListener('input', meta); }

  var bar = document.createElement('div'); bar.className = 'edit-bar';
  bar.innerHTML = '<button type="button" class="t">글 편집</button><button type="button" class="s">HTML 저장</button><button type="button" class="r">되돌리기</button>';
  document.body.appendChild(bar);
  var t = bar.querySelector('.t');
  t.onclick = function () {
    var on = document.body.classList.toggle('editing'); t.classList.toggle('on', on); t.textContent = on ? '편집 끝내기' : '글 편집';
    els.forEach(function (el) { if (on) el.setAttribute('contenteditable', 'true'); else el.removeAttribute('contenteditable'); });
    if (!on) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); try { getSelection().removeAllRanges(); } catch (_) {} }
  };
  bar.querySelector('.r').onclick = function () {
    if (!confirm('이 페이지에서 고친 글·이미지·디자인을 모두 처음 상태로 되돌릴까요?\n(백업 버튼으로 되살릴 수 있어요)')) return;
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(pre) === 0 || dropKeys.indexOf(k) >= 0) localStorage.removeItem(k); }); } catch (_) {}
    mediaKeys.forEach(function (k) { vset(k, null); });
    location.reload();
  };
  bar.querySelector('.s').onclick = function () {
    var d = document.documentElement.cloneNode(true);
    d.querySelectorAll('.edit-bar,.de-panel,.de-pop,.ms-bar,input[type=file]').forEach(function (n) { n.remove(); });
    d.querySelectorAll('[contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); });
    d.querySelector('body').classList.remove('editing', 'de-on');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['<!DOCTYPE html>' + d.outerHTML], { type: 'text/html' }));
    a.download = file.replace('.html', '') + '-편집본.html'; a.click();
  };
})();

/* ---------- 모든 작업: 일반 작업(팝업 창) 글 편집 ----------
   [글 편집]을 켠 상태에서 카드를 누르면 창 안의 글을 고칠 수 있음.
   고친 글은 카드에 바로 반영되어 저장됨 → 새로고침·HTML 저장에도 남음
   제목·회사·연도·내 역할 = 카드 글과 연결 / 규격·사양·길이·항목 이름 = 카드별로 따로 저장 */
(function () {
  var modal = document.getElementById('w-modal');
  if (!modal) return;
  var card = null, pre = 'modal:' + location.pathname + ':';
  function get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* 카드의 "회사 · 연도" 글에서 data-org / data-year 를 다시 맞춤 (팝업·정렬이 같은 값을 쓰게) */
  function syncData(c) {
    var m = c.querySelector('.w-meta'); if (!m) return;
    var parts = m.textContent.split('·');
    if (parts.length > 1) { c.dataset.org = parts[0].trim(); c.dataset.year = parts.slice(1).join('·').trim(); }
  }
  document.querySelectorAll('.w-card').forEach(syncData);
  /* 카드별로 따로 저장한 값(규격·사양·길이)을 카드 data 에도 넣어 둠 */
  document.querySelectorAll('.w-card[data-cid]').forEach(function (c) {
    ['sizes', 'spec', 'link'].forEach(function (f) { var v = get(pre + c.dataset.cid + ':' + f); if (v !== null) c.dataset[f] = v; });
    var im = get(pre + c.dataset.cid + ':images'); if (im !== null) c.dataset.imagesJson = im;
  });

  document.addEventListener('click', function (e) { var c = e.target.closest('.w-card'); if (c) card = c; }, true);
  var st = document.createElement('style');
  st.textContent = '.pf-admin-modal [data-medit]{outline:1px dashed rgba(124,92,255,.5);outline-offset:2px;border-radius:2px;cursor:text}' +
    '.pf-admin-modal [data-medit]:focus{outline:2px solid var(--color-primary,#7c5cff);background:rgba(124,92,255,.06)}';
  document.head.appendChild(st);

  function writeMeta(org, year) {
    var m = card.querySelector('.w-meta'); if (!m) return;
    var fo = m.querySelector('[data-f="org"]'), fy = m.querySelector('[data-f="year"]');
    if (fo && fy) { fo.textContent = org; fy.textContent = year; fo.dispatchEvent(new Event('input')); fy.dispatchEvent(new Event('input')); syncData(card); return; }
    m.innerHTML = esc(org) + ' · <span class="num">' + esc(year) + '</span>';
    m.dispatchEvent(new Event('input')); syncData(card);
  }
  /* 창 안 글이 바뀔 때 — 하나의 처리기로 지금 열린 카드에만 저장 */
  modal.addEventListener('input', function (e) {
    var el = e.target.closest('[data-medit]'); if (!el || !card) return;
    var f = el.dataset.medit, txt = el.textContent.trim(), k = pre + card.dataset.cid + ':';
    if (f === 'title') { var t = card.querySelector('.w-title'); t.textContent = txt; t.dispatchEvent(new Event('input')); }
    else if (f === '회사') writeMeta(txt, card.dataset.year || '');
    else if (f === '연도') writeMeta(card.dataset.org || '', txt);
    else if (f === '내 역할') { var r = card.querySelector('.w-role'); if (r) { r.textContent = txt; r.dispatchEvent(new Event('input')); } }
    else if (f === '규격' || f === '사양') { var key = f === '규격' ? 'sizes' : 'spec'; card.dataset[key] = txt; set(k + key, txt); }
    else if (f === '사이트') { var u = txt === '[링크 입력]' ? '' : txt; if (u && !/^https?:[/][/]/i.test(u)) u = 'https://' + u; card.dataset.link = u; set(k + 'link', u); }
    else set(k + f, el.innerHTML); /* 항목 이름(dt)·길이 등 */
  });

  function setup() {
    if (!modal.open || !card) return;
    var k = pre + card.dataset.cid + ':';
    var editing = window.PF_ADMIN && document.body.classList.contains('editing');
    modal.classList.toggle('pf-admin-modal', !!editing);
    var title = document.getElementById('w-modal-title');
    var items = [['title', title]];
    modal.querySelectorAll('.w-modal-kv dt').forEach(function (dt, i) {
      var label = dt.textContent.trim(), dd = dt.nextElementSibling;
      items.push(['dt' + i, dt]);
      if (dd) items.push([label, dd]);
    });
    items.forEach(function (it) {
      var f = it[0], el = it[1];
      /* 카드와 연결 안 된 칸은 저장된 글을 덮어씀 */
      if (/^dt\d/.test(f) || f === '길이') { var v = get(k + f); if (v !== null) el.innerHTML = v; }
      if (editing) { el.setAttribute('data-medit', f); el.setAttribute('contenteditable', 'true'); }
      else { el.removeAttribute('data-medit'); el.removeAttribute('contenteditable'); }
    });
    if (editing) galleryEdit(k); else idbImgs(modal);
  }
  /* 팝업 이미지 편집 (글 편집 켠 상태): 이미지마다 [교체][◀][▶][삭제], 맨 끝 [+ 이미지 추가]
     추가·교체한 이미지는 가로 1600px 이하 JPG로 줄여서 이 브라우저에 저장 */
  var gst = document.createElement('style');
  gst.textContent = '.w-gallery .gx{position:relative}' +
    '.w-gallery .gx-bar{position:absolute;top:8px;right:8px;z-index:3;display:flex;gap:4px}' +
    '.w-gallery .gx-bar button{border:0;border-radius:6px;padding:5px 9px;font:600 12px/1 inherit;background:rgba(0,0,0,.7);color:#fff;cursor:pointer}' +
    '.w-gallery .gx-bar button:disabled{opacity:.35;cursor:default}' +
    '.w-gallery .gx-add{display:flex;align-items:center;justify-content:center;gap:6px;aspect-ratio:16/9;width:100%;border:2px dashed rgba(124,92,255,.6);border-radius:12px;background:none;color:inherit;font:600 14px/1 inherit;cursor:pointer}' +
    '.w-gallery .gx-add:hover{background:rgba(124,92,255,.08)}' +
    '.w-gallery.gx-over{outline:2px dashed var(--color-primary,#7c5cff);outline-offset:4px}';
  document.head.appendChild(gst);
  function shrink(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var s = Math.min(1, 1600 / im.naturalWidth), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.85));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  var vget = function (k, cb) { window.PF_idb.get(k, cb); }, vset = function (k, v) { window.PF_idb.set(k, v); };
  /* src가 idb:키 인 이미지를 IndexedDB에서 꺼내 표시 */
  function idbImgs(root) {
    [].slice.call(root.querySelectorAll('img')).forEach(function (im) {
      var s = im.getAttribute('src') || ''; if (s.indexOf('idb:') !== 0) return;
      im.removeAttribute('src'); vget(s.slice(4), function (v) { if (v) im.src = v; });
    });
  }
  function galleryEdit(k) {
    var gal = modal.querySelector('.w-gallery'); if (!gal || !card) return; /* 영상 카드는 제외 */
    var c = card, d = c.dataset;
    var list = d.imagesJson ? JSON.parse(d.imagesJson) : (d.images || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    var alt = (c.querySelector('.w-title') || {}).textContent || '';
    var input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.multiple = true; input.hidden = true; gal.appendChild(input);
    var target = -1; /* -1 = 추가, 그 밖 = 교체할 번호 */
    function save() {
      var v = JSON.stringify(list);
      try { localStorage.setItem(k + 'images', v); d.imagesJson = v; }
      catch (_) { alert('저장 공간이 부족해요. 이미지 수를 줄이거나 더 작은 이미지를 넣어 주세요.'); list = d.imagesJson ? JSON.parse(d.imagesJson) : list; }
      render();
    }
    function render() {
      [].slice.call(gal.children).forEach(function (n) { if (n !== input) n.remove(); });
      list.forEach(function (src, i) {
        var t = document.createElement('span'); t.className = 'thumb r-16x9 gx';
        var im = document.createElement('img'); im.src = src; im.alt = alt; t.appendChild(im);
        var b = document.createElement('span'); b.className = 'gx-bar';
        b.innerHTML = '<button type="button" data-a="rep">교체</button><button type="button" data-a="up" aria-label="앞으로"' + (i ? '' : ' disabled') + '>◀</button><button type="button" data-a="dn" aria-label="뒤로"' + (i < list.length - 1 ? '' : ' disabled') + '>▶</button><button type="button" data-a="del">삭제</button>';
        b.addEventListener('click', function (e) {
          var a = e.target.dataset.a; if (!a) return; e.preventDefault(); e.stopPropagation();
          if (a === 'rep') { target = i; input.multiple = false; input.click(); }
          else if (a === 'up' || a === 'dn') { var j = a === 'up' ? i - 1 : i + 1; var x = list[i]; list[i] = list[j]; list[j] = x; save(); }
          else if (a === 'del' && confirm('이 이미지를 지울까요?')) { list.splice(i, 1); save(); }
        });
        t.appendChild(b); gal.insertBefore(t, input);
      });
      var add = document.createElement('button'); add.type = 'button'; add.className = 'gx-add'; add.textContent = '+ 이미지 추가 (끌어다 놓아도 돼요)';
      add.addEventListener('click', function () { target = -1; input.multiple = true; input.click(); });
      gal.insertBefore(add, input);
      idbImgs(gal);
    }
    function take(files) {
      files = [].slice.call(files).filter(function (f) { return f.type.indexOf('image/') === 0; });
      if (!files.length) return;
      var left = files.length, out = new Array(files.length);
      files.forEach(function (f, n) { shrink(f, function (url) {
        out[n] = url;
        if (--left) return;
        out = out.map(function (u) { var key = 'gimg:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); vset(key, u); return 'idb:' + key; });
        if (target >= 0) list[target] = out[0]; else list = list.concat(out);
        save();
      }); });
    }
    input.addEventListener('change', function () { take(input.files); input.value = ''; });
    gal.addEventListener('dragover', function (e) { e.preventDefault(); gal.classList.add('gx-over'); });
    gal.addEventListener('dragleave', function () { gal.classList.remove('gx-over'); });
    gal.addEventListener('drop', function (e) { e.preventDefault(); gal.classList.remove('gx-over'); target = -1; take(e.dataTransfer.files); });
    render();
  }
  new MutationObserver(function () { if (modal.open) setup(); }).observe(modal, { attributes: true, attributeFilter: ['open'] });
})();

/* ---------- 사이트 링크 버튼 (a[data-link-edit]) ----------
   관리자: [글 편집]을 켠 상태에서 버튼을 누르면 주소 입력 창. 저장된 주소는 이 브라우저에 보관
   주소가 있으면 버튼과 같은 섹션의 대표 이미지(.thumb)를 눌러도 사이트가 새 창으로 열림
   주소가 없으면 뷰어에게는 버튼이 보이지 않음 */
(function () {
  var links = document.querySelectorAll('a[data-link-edit]');
  if (!links.length) return;
  var st = document.createElement('style');
  st.textContent = '.site-link{margin-top:20px}.site-link.empty{opacity:.5;border-style:dashed}.viewer .site-link.empty{display:none}.has-site .thumb{cursor:pointer}';
  document.head.appendChild(st);
  links.forEach(function (a, i) {
    var key = 'link:' + location.pathname + ':' + i;
    function apply(u) {
      if (u) a.setAttribute('href', u); else a.removeAttribute('href');
      a.classList.toggle('empty', !u);
      if (a.hasAttribute('data-link-text')) a.textContent = u ? u.replace(/^https?:[/][/]/i, '').replace(/[/]$/, '') : '[링크 입력]';
      var sec = a.parentElement; sec.classList.toggle('has-site', !!u);
    }
    var saved = null; try { saved = localStorage.getItem(key); } catch (_) {}
    apply(saved ? saved : a.getAttribute('href')); /* 비어 있게 저장된 값은 무시하고 파일에 적힌 주소 사용 */
    var thumb = a.parentElement.querySelector('.thumb');
    if (thumb) thumb.addEventListener('click', function (e) {
      if (e.target.closest('.ms-bar') || !a.getAttribute('href')) return;
      if (document.body.classList.contains('editing') || document.body.classList.contains('de-on')) return;
      window.open(a.href, '_blank', 'noopener');
    });
    if (!window.PF_ADMIN) return;
    a.addEventListener('click', function (e) {
      if (!document.body.classList.contains('editing') && a.getAttribute('href')) return;
      e.preventDefault(); e.stopPropagation();
      var u = prompt('사이트 주소를 입력해 주세요 (비우면 링크 삭제)', a.getAttribute('href') || 'https://');
      if (u === null) return;
      u = u.trim(); if (u === 'https://') u = '';
      if (u && !/^https?:[/][/]/i.test(u)) u = 'https://' + u;
      try { localStorage.setItem(key, u); } catch (_) {}
      apply(u);
    }, true);
  });
})();
