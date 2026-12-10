/* 상세페이지에서 관리자 편집으로 바꾼 제목·대표 썸네일을 목록 카드(메인·작업 목록·이전/다음 버튼)에도 보여 줌.
   같은 브라우저에 저장된 값(localStorage)만 읽음 — 다른 사람·다른 브라우저에는 원본이 보임 */
(function(){
  function get(k){try{return localStorage.getItem(k)}catch(_){return null}}
  var done={};
  document.querySelectorAll('a[href^="project-"]').forEach(function(a){
    var file=a.getAttribute('href').split('#')[0];
    var slug=file.replace(/^project-/,'').replace(/\.html$/,'');
    var title=get('meta:'+file+':title'), hero=get('drop:'+slug+'-hero');
    if(hero==='none')hero=null; /* 상세페이지에서 대표 이미지를 지운 표시 — 목록 카드에는 덮어쓰지 않음 */
    var box=a.closest('.feature,.w-card,.card')||a;
    if(hero){var th=a.classList.contains('thumb')?a:a.querySelector('.thumb');
      if(th){th.innerHTML='<img alt="" src="'+hero+'" style="width:100%;height:100%;object-fit:cover;display:block">'}}
    if(title){var t=a.querySelector('.w-title')||(a.classList.contains('card')?a.querySelector('b'):null)||(!done[file+'f']&&box.classList.contains('feature')?box.querySelector('h3'):null);
      if(t){t.textContent=title;if(box.classList.contains('feature'))done[file+'f']=1}}
  });
})();
