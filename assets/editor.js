/* 디자인 편집기 (관리자 전용)
   - 관리자: 주소 끝에 ?admin=edit 로 한 번 열면 이 브라우저가 기억함 (?admin=off 로 해제)
   - 오른쪽 위 [디자인 편집] → 요소 클릭 → 오른쪽 속성 창에서 폰트·색상·이미지·순서 수정
   - 수정 내용은 이 브라우저에 저장(localStorage). 다른 사람에게 보이려면 [HTML 저장]으로 내보낸 파일 사용
   다른 페이지에 붙일 때: </body> 바로 앞에 <script src="assets/editor.js"></script> 한 줄 추가 */
(function () {
  /* ---------- 관리자 확인 ---------- */
  if (window.PF_ADMIN === undefined) {
    var q = new URLSearchParams(location.search).get('admin');
    try {
      if (q === 'edit') localStorage.setItem('pf-admin', '1');
      else if (q === 'off') localStorage.removeItem('pf-admin');
      window.PF_ADMIN = localStorage.getItem('pf-admin') === '1';
    } catch (_) { window.PF_ADMIN = false; }
    if (q !== null) history.replaceState(null, '', location.pathname + location.hash);
  }

  var root = document.querySelector('main');
  if (!root) return;
  var KEY = 'design:' + location.pathname;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { s: {}, o: [], i: {}, h: [] }; } catch (_) { return { s: {}, o: [], i: {}, h: [] }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) { alert('저장 공간이 부족해요. 이미지 용량을 줄여 주세요.'); } }
  var db = load(); if (!db.h) db.h = [];

  /* ---------- 요소마다 고정 번호 (원본 순서 기준) ---------- */
  var all = [].slice.call(root.querySelectorAll('*')).filter(function (el) {
    return !el.closest('svg') || el.tagName.toLowerCase() === 'svg';
  });
  all.forEach(function (el, n) { if (!el.closest('.drop') || el.classList.contains('drop')) el.setAttribute('data-eid', n); });
  function byId(id) { return root.querySelector('[data-eid="' + id + '"]'); }

  /* ---------- 저장된 수정 다시 적용 (뷰어에게도 같은 브라우저라면 적용) ---------- */
  db.o.forEach(function (op) { move(byId(op.id), op.d, true); });
  Object.keys(db.s).forEach(function (id) { var el = byId(id); if (el) applyStyle(el, db.s[id]); });
  Object.keys(db.i).forEach(function (id) { var el = byId(id); if (el && el.tagName === 'IMG') el.src = db.i[id]; });

  db.h.forEach(function (id) { hide(byId(id), true); });
  function hide(el, yes) { if (!el) return; if (yes) { el.hidden = true; el.style.setProperty('display', 'none', 'important'); } else { el.hidden = false; el.style.removeProperty('display'); } }

  function applyStyle(el, st) { Object.keys(st).forEach(function (p) { el.style.setProperty(p, st[p]); }); }
  function move(el, d, replay) {
    if (!el) return false;
    var sib = d < 0 ? el.previousElementSibling : el.nextElementSibling;
    while (sib && (sib.matches('script,style,template') || sib.hidden)) sib = d < 0 ? sib.previousElementSibling : sib.nextElementSibling;
    if (!sib) return false;
    if (d < 0) sib.before(el); else sib.after(el);
    return true;
  }

  if (!window.PF_ADMIN) return;

  /* ---------- 화면 ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.de-on main *{cursor:default}',
    'body:not(.de-on) .de-hover,body:not(.de-on) .de-sel{outline:none!important}',
    '.de-hover{outline:1px solid #18a0fb!important;outline-offset:1px}',
    '.de-sel{outline:2px solid #18a0fb!important;outline-offset:1px}',
    '.de-panel{position:fixed;top:120px;right:20px;bottom:20px;width:260px;z-index:101;overflow:auto;background:#fff;color:#222;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);font:12px/1.4 system-ui,sans-serif;padding:14px;display:none}',
    '.de-on .de-panel{display:block}',
    '.de-panel h4{margin:14px 0 6px;font-size:11px;color:#888;font-weight:600}',
    '.de-panel h4:first-child{margin-top:0}',
    '.de-name{font-weight:700;font-size:13px;margin-bottom:2px}',
    '.de-row{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:6px;margin:4px 0}',
    '.de-panel input,.de-panel select{width:100%;box-sizing:border-box;border:1px solid #ddd;border-radius:6px;padding:4px 6px;font:inherit;background:#fff;color:#222}',
    '.de-color{display:flex;gap:4px}.de-color input[type=color]{width:30px;padding:0;height:26px;flex:none}',
    '.de-sw{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 0 70px}.de-sw button{width:16px;height:16px;border-radius:4px;border:1px solid rgba(0,0,0,.15);padding:0;cursor:pointer}',
    '.de-btns{display:flex;flex-wrap:wrap;gap:6px}.de-btns button{flex:1;border:1px solid #ddd;background:#f6f6f6;border-radius:6px;padding:6px;font:inherit;cursor:pointer;color:#222}',
    '.de-btns button:hover{background:#eaeaea}.de-btns button:disabled{opacity:.4;cursor:default}',
    '.de-empty{color:#888}'
  ].join('');
  document.head.appendChild(css);

  var panel = document.createElement('aside');
  panel.className = 'de-panel';
  document.body.appendChild(panel);
  var picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/*'; picker.hidden = true;
  document.body.appendChild(picker);

  var TOKENS = ['--color-text-neutral', '--color-text-neutral-light', '--color-text-neutral-lighter', '--color-text-inverse',
    '--color-text-accent-blue', '--color-text-accent-cobalt', '--color-text-accent-green', '--color-text-accent-orange',
    '--color-text-accent-pink', '--color-text-accent-purple', '--color-text-accent-teal',
    '--color-surface', '--color-surface-low', '--color-fill-neutral-light', '--color-fill-neutral-heaviest',
    '--color-fill-accent-blue', '--color-fill-accent-green', '--color-fill-accent-purple'];
  var NAMES = { H1: '페이지 제목', H2: '챕터 제목', H3: '소제목', P: '본문', IMG: '이미지', UL: '목록', LI: '목록 항목', DL: '정보 묶음', DT: '항목 이름', DD: '항목 값', SECTION: '챕터', SPAN: '글자', A: '링크', B: '굵은 글자', NAV: '목차' };

  var sel = null, hover = null, on = false;

  function rgbToHex(c) {
    var m = c.match(/\d+(\.\d+)?/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return '';
    return '#' + m.slice(0, 3).map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('');
  }
  function setStyle(p, v) {
    var id = sel.getAttribute('data-eid'); if (!id) return;
    var st = db.s[id] || (db.s[id] = {});
    if (v === '' || v == null) { delete st[p]; sel.style.removeProperty(p); } else { st[p] = v; sel.style.setProperty(p, v); }
    if (!Object.keys(st).length) delete db.s[id];
    save();
  }
  function label(el) {
    if (el.classList.contains('drop') || el.classList.contains('thumb')) return '이미지 칸';
    if (el.classList.contains('tag')) return '태그';
    if (el.classList.contains('card')) return '카드';
    return NAMES[el.tagName] || el.tagName.toLowerCase();
  }
  function imgOf(el) { return el.tagName === 'IMG' ? el : (el.matches('.thumb,.drop') ? el.querySelector('img') : null); }

  function row(name, html) { return '<div class="de-row"><span>' + name + '</span>' + html + '</div>'; }
  function colorRow(name, prop, val) {
    var hex = rgbToHex(val);
    return row(name, '<div class="de-color"><input type="color" data-c="' + prop + '" value="' + (hex || '#ffffff') + '"><input data-t="' + prop + '" value="' + (hex || '없음') + '"></div>') +
      '<div class="de-sw">' + TOKENS.map(function (t) { return '<button type="button" title="' + t.replace('--color-', '') + '" data-sw="' + prop + '" data-v="var(' + t + ')" style="background:var(' + t + ')"></button>'; }).join('') + '</div>';
  }

  function render() {
    if (!sel) { panel.innerHTML = '<p class="de-empty">페이지에서 고칠 요소를 클릭하세요.<br><br>Esc: 선택 해제<br>↑ ↓: 순서 바꾸기<br>Delete: 삭제</p>' + (db.h.length ? '<h4>삭제한 요소 ' + db.h.length + '개</h4><div class="de-btns"><button type="button" data-a="undel-last">마지막 삭제 되살리기</button><button type="button" data-a="undel-all">모두 되살리기</button></div>' : ''); return; }
    var cs = getComputedStyle(sel), img = imgOf(sel), id = sel.getAttribute('data-eid');
    var prev = sel.previousElementSibling, next = sel.nextElementSibling;
    var h = '<div class="de-name">' + label(sel) + '</div><div class="de-empty">' + (sel.textContent.trim().slice(0, 30) || '') + '</div>';
    h += '<h4>순서</h4><div class="de-btns"><button type="button" data-a="up"' + (prev ? '' : ' disabled') + '>▲ 앞으로</button><button type="button" data-a="down"' + (next ? '' : ' disabled') + '>▼ 뒤로</button></div>';
    h += '<div class="de-btns" style="margin-top:6px"><button type="button" data-a="parent"' + (sel.parentElement && sel.parentElement !== root ? '' : ' disabled') + '>바깥 묶음 선택</button></div>';
    h += '<h4>폰트</h4>';
    h += row('크기', '<input type="number" data-p="font-size" data-u="px" value="' + parseFloat(cs.fontSize) + '">');
    h += row('굵기', '<select data-p="font-weight">' + [300, 400, 500, 600, 700, 800].map(function (w) { return '<option' + (+cs.fontWeight === w ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select>');
    h += row('줄 간격', '<input type="number" step="0.05" data-p="line-height" value="' + (cs.lineHeight === 'normal' ? 1.4 : (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2)) + '">');
    h += row('자간', '<input type="number" step="0.1" data-p="letter-spacing" data-u="px" value="' + (parseFloat(cs.letterSpacing) || 0) + '">');
    h += row('정렬', '<select data-p="text-align">' + [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']].map(function (a) { return '<option value="' + a[0] + '"' + (cs.textAlign === a[0] || (a[0] === 'left' && cs.textAlign === 'start') ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select>');
    h += '<h4>색상</h4>' + colorRow('글자', 'color', cs.color) + colorRow('배경', 'background-color', cs.backgroundColor);
    if (img || sel.classList.contains('drop')) {
      var ics = img ? getComputedStyle(img) : null;
      h += '<h4>이미지</h4><div class="de-btns"><button type="button" data-a="img">이미지 교체</button></div>';
      if (img) h += row('보이기', '<select data-ip="object-fit">' + [['cover', '채우기(자름)'], ['contain', '맞추기(전체)']].map(function (a) { return '<option value="' + a[0] + '"' + (ics.objectFit === a[0] ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select>');
      h += row('모서리', '<input type="number" data-p="border-radius" data-u="px" value="' + (parseFloat(cs.borderTopLeftRadius) || 0) + '">');
    }
    h += '<h4>삭제</h4><div class="de-btns"><button type="button" data-a="del" style="color:#d33">이 요소 삭제</button></div>';
    h += '<h4>초기화</h4><div class="de-btns"><button type="button" data-a="reset"' + (db.s[id] || db.i[id] ? '' : ' disabled') + '>이 요소 원래대로</button></div>';
    panel.innerHTML = h;
  }

  function select(el) {
    if (sel) sel.classList.remove('de-sel');
    sel = el; if (sel) sel.classList.add('de-sel');
    render();
  }

  /* 속성 창 입력 */
  panel.addEventListener('input', function (e) {
    var t = e.target; if (!sel) return;
    if (t.dataset.p) setStyle(t.dataset.p, t.value === '' ? '' : t.value + (t.dataset.u || ''));
    else if (t.dataset.c) { setStyle(t.dataset.c, t.value); panel.querySelector('[data-t="' + t.dataset.c + '"]').value = t.value; }
    else if (t.dataset.t && /^#[0-9a-f]{6}$/i.test(t.value)) { setStyle(t.dataset.t, t.value); panel.querySelector('[data-c="' + t.dataset.t + '"]').value = t.value; }
    else if (t.dataset.ip) { var img = imgOf(sel); if (img) { var keep = sel; sel = img; setStyle(t.dataset.ip, t.value); sel = keep; } }
  });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'undel-last' || b.dataset.a === 'undel-all') { var ids = b.dataset.a === 'undel-all' ? db.h.splice(0) : db.h.splice(-1); ids.forEach(function (id) { hide(byId(id), false); }); save(); render(); return; }
    if (!sel) return;
    if (b.dataset.sw) { setStyle(b.dataset.sw, b.dataset.v); render(); return; }
    var a = b.dataset.a, id = sel.getAttribute('data-eid');
    if (a === 'up' || a === 'down') { var d = a === 'up' ? -1 : 1; if (move(sel, d)) { db.o.push({ id: id, d: d }); save(); } render(); }
    else if (a === 'del') { if (id && db.h.indexOf(id) < 0) db.h.push(id); hide(sel, true); save(); select(null); }
    else if (a === 'parent') select(sel.parentElement);
    else if (a === 'img') picker.click();
    else if (a === 'reset') {
      if (db.s[id]) Object.keys(db.s[id]).forEach(function (p) { sel.style.removeProperty(p); });
      delete db.s[id]; delete db.i[id]; save(); render();
    }
  });
  picker.addEventListener('change', function () {
    var f = picker.files[0]; picker.value = '';
    if (!f || f.type.indexOf('image/') !== 0 || !sel) return;
    var r = new FileReader();
    r.onload = function () {
      var img = imgOf(sel);
      if (!img && sel.classList.contains('drop')) { img = document.createElement('img'); img.alt = ''; sel.innerHTML = ''; sel.appendChild(img); sel.classList.add('has-img'); }
      if (!img) return;
      img.src = r.result;
      if (sel.classList.contains('drop')) { try { localStorage.setItem('drop:' + sel.dataset.key, r.result); } catch (_) { alert('이미지가 커서 새로고침하면 사라져요.'); } }
      else { var id = img.getAttribute('data-eid'); if (id) { db.i[id] = r.result; save(); } }
      render();
    };
    r.readAsDataURL(f);
  });

  /* 페이지에서 요소 고르기 */
  function pickable(t) { return t && root.contains(t) && t !== root && !t.closest('.de-panel,.edit-bar') ? (t.closest('[data-eid]') || null) : null; }
  document.addEventListener('mouseover', function (e) {
    if (!on) return; var el = pickable(e.target);
    if (hover) hover.classList.remove('de-hover'); hover = el; if (el && el !== sel) el.classList.add('de-hover');
  });
  document.addEventListener('click', function (e) {
    if (!on || e.target.closest('.de-panel,.edit-bar')) return;
    var el = pickable(e.target); if (!el) return;
    e.preventDefault(); e.stopPropagation();
    if (hover) hover.classList.remove('de-hover');
    select(el);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!on || !sel || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === 'Escape') select(null);
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); panel.querySelector('[data-a="del"]').click(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); panel.querySelector('[data-a="' + (e.key === 'ArrowUp' ? 'up' : 'down') + '"]').click(); }
  });

  /* ---------- 버튼 ---------- */
  function addButton() {
    var bar = document.querySelector('.edit-bar');
    if (!bar) { bar = document.createElement('div'); bar.className = 'edit-bar'; document.body.appendChild(bar); }
    var b = document.createElement('button'); b.type = 'button'; b.textContent = '디자인 편집';
    bar.insertBefore(b, bar.firstChild);
    b.onclick = function () {
      on = !on; document.body.classList.toggle('de-on', on); b.classList.toggle('on', on);
      b.textContent = on ? '디자인 편집 끝내기' : '디자인 편집';
      if (!on) { select(null); if (hover) hover.classList.remove('de-hover'); } else render();
    };
    /* 기존 [되돌리기]가 디자인 수정도 함께 지우도록 */
    var r = bar.querySelector('.r');
    if (r) r.addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (_) {} }, true);
    /* [HTML 저장] 때 편집기 흔적 빼기 */
    var s = bar.querySelector('.s');
    if (s) s.addEventListener('click', function () { select(null); }, true);
  }
  addButton();

  /* ---------- 자동 백업 (관리자 전용) ----------
     이 페이지의 수정(글·이미지·디자인)이 바뀌면 3초 뒤 자동으로 백업. 최근 20개를 IndexedDB에 보관
     [백업] 버튼 → 원하는 시점의 [복원] */
  var FILE = location.pathname.split('/').pop();
  function mine(k) { return k === KEY || k.indexOf('edit:' + location.pathname + ':') === 0 || k.indexOf('drop:') === 0 || k === 'meta:' + FILE + ':title'; }
  function snap() { var o = {}; try { Object.keys(localStorage).forEach(function (k) { if (mine(k)) o[k] = localStorage.getItem(k); }); } catch (_) {} return o; }
  function idb(fn) {
    try { var rq = indexedDB.open('pf-backup', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('b', { keyPath: 'id', autoIncrement: true }).createIndex('page', 'page'); };
      rq.onsuccess = function () { fn(rq.result); };
    } catch (_) {}
  }
  function list(cb) { idb(function (d) { var out = []; d.transaction('b').objectStore('b').index('page').openCursor(IDBKeyRange.only(location.pathname)).onsuccess = function (e) { var c = e.target.result; if (c) { out.push(c.value); c.continue(); } else cb(out); }; }); }
  var last = JSON.stringify(snap()), timer = null;
  function backup(force) {
    var now = JSON.stringify(snap());
    if (!force && now === last) return; last = now;
    idb(function (d) {
      var st = d.transaction('b', 'readwrite').objectStore('b');
      st.add({ page: location.pathname, t: Date.now(), data: JSON.parse(now) });
      list(function (all) { if (all.length > 20) { var w = d.transaction('b', 'readwrite').objectStore('b'); all.slice(0, all.length - 20).forEach(function (x) { w.delete(x.id); }); } });
    });
  }
  /* 처음 열 때 현재 상태를 한 번 백업 (내용이 있을 때만) */
  list(function (all) { var cur = JSON.stringify(snap()); if (cur !== '{}' && (!all.length || JSON.stringify(all[all.length - 1].data) !== cur)) backup(true); });
  ['setItem', 'removeItem'].forEach(function (m) {
    var orig = Storage.prototype[m];
    Storage.prototype[m] = function (k) { var r = orig.apply(this, arguments); if (mine(String(k))) { clearTimeout(timer); timer = setTimeout(backup, 3000); } return r; };
  });

  var pop = document.createElement('div'); pop.className = 'de-pop'; document.body.appendChild(pop);
  css.textContent += '.de-pop{position:fixed;top:120px;right:20px;width:260px;max-height:60vh;overflow:auto;z-index:102;background:#fff;color:#222;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);font:12px/1.4 system-ui,sans-serif;padding:14px;display:none}.de-pop.open{display:block}.de-pop h4{margin:0 0 8px;font-size:13px}.de-pop .it{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #eee}.de-pop button{border:1px solid #ddd;background:#f6f6f6;border-radius:6px;padding:4px 8px;font:inherit;cursor:pointer;color:#222}';
  function fmt(t) { var d = new Date(t); function p(n) { return ('0' + n).slice(-2); } return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
  function openPop() {
    list(function (all) {
      all.reverse();
      pop.innerHTML = '<h4>자동 백업 (최근 ' + all.length + '개)</h4>' + (all.length ? all.map(function (x, n) {
        return '<div class="it"><span>' + fmt(x.t) + (n === 0 ? ' · 최신' : '') + '<br><small style="color:#888">항목 ' + Object.keys(x.data).length + '개</small></span><button type="button" data-id="' + x.id + '">복원</button></div>';
      }).join('') : '<p style="color:#888">아직 백업이 없어요. 수정하면 3초 뒤 자동으로 저장돼요.</p>');
      pop.classList.add('open');
    });
  }
  pop.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-id]'); if (!b) return;
    if (!confirm('이 시점으로 복원할까요? 지금 상태도 백업에 남아요.')) return;
    backup(true);
    idb(function (d) { d.transaction('b').objectStore('b').get(+b.dataset.id).onsuccess = function (e) {
      var x = e.target.result; if (!x) return;
      try { Object.keys(localStorage).forEach(function (k) { if (mine(k)) localStorage.removeItem(k); });
        Object.keys(x.data).forEach(function (k) { localStorage.setItem(k, x.data[k]); }); } catch (_) { alert('복원 중 저장 공간이 부족해요.'); }
      location.reload();
    }; });
  });
  (function () {
    var bar = document.querySelector('.edit-bar'); if (!bar) return;
    var b = document.createElement('button'); b.type = 'button'; b.textContent = '백업';
    bar.appendChild(b);
    b.onclick = function () { if (pop.classList.contains('open')) pop.classList.remove('open'); else openPop(); };
    /* 되돌리기 직전 상태를 꼭 백업 */
    var r = bar.querySelector('.r'); if (r) r.addEventListener('click', function () { backup(true); }, true);
  })();
})();
