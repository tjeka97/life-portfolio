/* =========================================================
   PORTFOLIO — 공통 스크립트
   1) 라이트/다크 테마 토글 (초기값은 <head> 인라인 스크립트)
   2) 헤더 스크롤 구분선
   3) 상세 페이지 목차 현재 위치
   ※ 화면에 보이는 글자는 모두 HTML 에 직접 적혀 있음 (스크립트가 내용을 바꾸지 않음)
   ========================================================= */
(function () {
  var root = document.documentElement;

  /* 1) 테마 */
  var toggle = document.querySelector('.theme-toggle');
  function syncLabel() {
    if (!toggle) return;
    var dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-label', dark ? '라이트 테마로 전환' : '다크 테마로 전환');
    toggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }
  syncLabel();
  if (toggle) toggle.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncLabel();
  });

  /* 2) 헤더 */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 4); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* 3) 목차 */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        tocLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    tocLinks.forEach(function (a) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t) io.observe(t);
    });
  }
})();
