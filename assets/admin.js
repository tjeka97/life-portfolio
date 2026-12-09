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

  /* ---------- 글 편집 ---------- */
  var file = location.pathname.split('/').pop() || 'index.html';
  var isDetail = /^project-/.test(file);
  var els;
  if (isDetail) {
    /* 상세페이지: 기존 배너 페이지와 같은 기준 (저장된 수정 번호가 어긋나지 않게 유지) */
    var sel = 'main h1, main .result-line, main dt, main dd:not(.progress), main .tag, main .ch-head h2, main .sub-h, main .chapter p, main .constraint > span:not(.tag), main .li b, main .li span, main .caption, main .pager b, main .pager small';
    els = [].slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.drop,.toc'); });
  } else {
    /* 그 밖의 페이지: 글이 들어 있는 가장 바깥 요소 중, 안에 큰 묶음(카드·목록·이미지)이 없는 것 */
    var cand = 'main h1, main h2, main h3, main h4, main p, main dt, main dd:not(.progress), main li, main .tag, main small, main b, main strong, main figcaption, main .w-title, main .w-role, main .w-meta, main .btn';
    var block = 'div, p, ul, ol, dl, section, article, aside, nav, h1, h2, h3, h4, img, .thumb, .tag, .btn';
    els = [].slice.call(document.querySelectorAll(cand)).filter(function (el) {
      if (el.closest('.drop,.toc,.edit-bar') || !el.textContent.trim()) return false;
      if (el.querySelector(block)) return false;
      var p = el.parentElement;
      while (p && p.tagName !== 'MAIN') { if (p.matches(cand) && !p.querySelector(block.replace(', .tag, .btn', '')) ) return false; p = p.parentElement; }
      return true;
    });
  }
  var pre = 'edit:' + location.pathname + ':';
  els.forEach(function (el, i) {
    el.setAttribute('data-edit', i);
    try { var v = localStorage.getItem(pre + i); if (v !== null) el.innerHTML = v; } catch (_) {}
    el.addEventListener('input', function () { try { localStorage.setItem(pre + i, el.innerHTML); } catch (_) {} });
    el.addEventListener('click', function (e) { if (document.body.classList.contains('editing')) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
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
    location.reload();
  };
  bar.querySelector('.s').onclick = function () {
    var d = document.documentElement.cloneNode(true);
    d.querySelectorAll('.edit-bar,.de-panel,.de-pop,input[type=file]').forEach(function (n) { n.remove(); });
    d.querySelectorAll('[contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); });
    d.querySelector('body').classList.remove('editing', 'de-on');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['<!DOCTYPE html>' + d.outerHTML], { type: 'text/html' }));
    a.download = file.replace('.html', '') + '-편집본.html'; a.click();
  };
})();
