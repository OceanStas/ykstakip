// Gündüz/gece düğmesi ve otomatik hava durumu teması.
(function(){
  var key="yks-theme-choice";
  var root=document.documentElement;
  function updateButton(){
    var b=document.getElementById("tema-dugmesi");
    if(b)b.textContent=root.classList.contains("gece")?"☀️ Gündüz":"🌙 Gece";
  }
  function apply(mode,manual){
    var night=mode==="night";
    root.classList.toggle("gece",night);
    document.body.dataset.phase=night?"night":"day";
    if(manual)sessionStorage.setItem(key,night?"night":"day");
    updateButton();
  }
  localStorage.removeItem(key); // eski kalıcı seçimi sil
  var saved=sessionStorage.getItem(key);
  apply(saved||(document.body.dataset.phase||((new Date().getHours()<7||new Date().getHours()>=18)?"night":"day")),false);
  window.yksAutoTheme=function(mode){if(!sessionStorage.getItem(key))apply(mode,false);};
  window.yksRefreshThemeButton=updateButton;
  document.addEventListener("click",function(e){
    if(e.target.closest("#tema-dugmesi"))apply(root.classList.contains("gece")?"day":"night",true);
  });
})();
