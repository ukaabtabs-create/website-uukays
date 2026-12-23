/* Stage 5 — accessibility and responsive navigation enhancements */
(function(){
 "use strict";
 var body=document.body;
 var nav=document.querySelector(".navbar-nav");
 var toggle=document.querySelector(".navbar-toggle");
 if(nav&&!nav.id)nav.id="primary-navigation";
 if(toggle&&nav){
  toggle.setAttribute("aria-controls",nav.id);
  function closeMenu(returnFocus){
   body.classList.remove("nav-open");
   toggle.setAttribute("aria-expanded","false");
   if(returnFocus)toggle.focus();
  }
  nav.querySelectorAll("a").forEach(function(link){link.addEventListener("click",function(){closeMenu(false);});});
  document.addEventListener("keydown",function(e){
   if(e.key==="Escape"&&body.classList.contains("nav-open"))closeMenu(true);
   if(e.key==="Tab"&&body.classList.contains("nav-open")){
    var items=Array.prototype.slice.call(nav.querySelectorAll("a[href]"));
    if(!items.length)return;
    if(document.activeElement===toggle&&!e.shiftKey){e.preventDefault();items[0].focus();}
    else if(document.activeElement===toggle&&e.shiftKey){e.preventDefault();items[items.length-1].focus();}
    else if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();toggle.focus();}
    else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();toggle.focus();}
   }
  });
  window.addEventListener("resize",function(){if(window.matchMedia("(min-width: 761px)").matches)closeMenu(false);},{passive:true});
 }
 var skip=document.querySelector(".skip-link");
 if(skip){skip.addEventListener("click",function(){var target=document.querySelector("main")||document.querySelector("#main-content");if(target){if(!target.hasAttribute("tabindex"))target.setAttribute("tabindex","-1");target.focus();}});}
 var lightbox=document.querySelector(".lightbox");
 if(lightbox){
  var lastTrigger=null;
  document.querySelectorAll("[data-lightbox]").forEach(function(item){item.addEventListener("click",function(){lastTrigger=item;window.setTimeout(function(){var close=lightbox.querySelector(".lb-close");if(close)close.focus();},0);});});
  if("MutationObserver" in window){
   var lbObserver=new MutationObserver(function(){
    var open=lightbox.classList.contains("is-open");
    lightbox.setAttribute("aria-hidden",open?"false":"true");
    if(!open&&lastTrigger&&lastTrigger.focus){lastTrigger.focus();lastTrigger=null;}
   });
   lbObserver.observe(lightbox,{attributes:true,attributeFilter:["class"]});
  }
  var close=lightbox.querySelector(".lb-close");
  if(close)close.addEventListener("click",function(){if(lastTrigger&&lastTrigger.focus)lastTrigger.focus();});
  document.addEventListener("keydown",function(e){
   if(!lightbox.classList.contains("is-open")||e.key!=="Tab")return;
   var focusable=Array.prototype.slice.call(lightbox.querySelectorAll("button:not([disabled]),a[href],[tabindex]:not([tabindex='-1'])")).filter(function(el){return el.offsetParent!==null;});
   if(!focusable.length)return;
   var first=focusable[0],last=focusable[focusable.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
 }
 document.querySelectorAll("img").forEach(function(img){
  if(!img.hasAttribute("loading")&&!img.hasAttribute("fetchpriority"))img.loading="lazy";
  if(!img.hasAttribute("decoding"))img.decoding="async";
 });
})();
