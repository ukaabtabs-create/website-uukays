/* Stage 5 — accessible category filtering */
(function(){
 "use strict";
 var bar=document.querySelector("[data-s5-filters]");
 if(!bar)return;
 var buttons=Array.prototype.slice.call(bar.querySelectorAll("[data-filter]"));
 var cards=Array.prototype.slice.call(document.querySelectorAll(".karya-card[data-category]"));
 var grid=cards.length?cards[0].parentNode:null;
 var empty=document.createElement("p");
 empty.className="s5-empty";
 empty.setAttribute("role","status");
 empty.setAttribute("aria-live","polite");
 empty.hidden=true;
 empty.textContent="Belum ada project pada kategori ini. Karya baru akan ditambahkan di sini.";
 if(grid)grid.appendChild(empty);
 buttons.forEach(function(btn){
  btn.addEventListener("click",function(){
   var filter=btn.getAttribute("data-filter");
   var visible=0;
   buttons.forEach(function(item){item.setAttribute("aria-pressed",String(item===btn));});
   cards.forEach(function(card){
    var show=filter==="all"||card.getAttribute("data-category")===filter;
    card.hidden=!show;
    if(show)visible++;
   });
   empty.hidden=visible>0;
  });
 });
})();
