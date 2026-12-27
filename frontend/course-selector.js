// Course selection is separate from the site's display language.
(function(){
  function initialize(){
    const select=document.getElementById('learning-language-select');
    const start=document.getElementById('start-mission');
    if(!select||!start)return;
    const courses={ko:'games/korean-word-blaster/index.html',zh:'games/mandarin-word-blaster/index.html',es:'games/spanish-word-blaster/index.html',fr:'games/french-word-blaster/index.html',ja:'games/japanese-word-blaster/index.html'};
    function apply(value){
      const selected=Object.hasOwn(courses,value)?value:'ko';
      select.value=selected;start.setAttribute('href','quiz.html?lang='+selected);
      document.dispatchEvent(new CustomEvent('starwords:coursechange',{detail:{language:selected}}));
      try{localStorage.setItem('starwords-learning-language',selected);}catch{ /* Selection still works without storage. */ }
    }
    let saved='ko';try{saved=localStorage.getItem('starwords-learning-language')||'ko';}catch{}
    apply(saved);select.addEventListener('change',()=>apply(select.value));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();


