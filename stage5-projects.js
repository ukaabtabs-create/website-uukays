/* Stage 5 project filtering — progressive enhancement */
(function(){
  'use strict';
  var filters=document.querySelectorAll('.karya-filter');
  var cards=document.querySelectorAll('.karya-card[data-category]');
  if(!filters.length||!cards.length)return;
  filters.forEach(function(button){button.addEventListener('click',function(){
    var selected=button.getAttribute('data-filter');
    filters.forEach(function(item){item.setAttribute('aria-pressed',item===button?'true':'false');});
    cards.forEach(function(card){card.hidden=selected!=='all'&&card.getAttribute('data-category')!==selected;});
  });});
})();
