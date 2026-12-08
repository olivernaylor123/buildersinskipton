(function(){
var d=document,b=d.body;
var mb=d.querySelector('.menu-btn'),mp=d.getElementById('mpanel');
function menu(open){mp.hidden=!open;mb.setAttribute('aria-expanded',open);b.classList.toggle('menu-open',open);}
if(mb&&mp){mb.setAttribute('role','button');mb.addEventListener('click',function(e){e.preventDefault();menu(mp.hidden);});
mp.addEventListener('click',function(e){if(e.target.closest('a'))menu(false);});}
function closeSubs(except){d.querySelectorAll('.has-sub.open').forEach(function(li){if(li!==except){li.classList.remove('open');li.querySelector('.sub-btn').setAttribute('aria-expanded','false');}});}
d.querySelectorAll('.sub-btn').forEach(function(btn){btn.addEventListener('click',function(e){
var li=btn.closest('.has-sub'),o=!li.classList.contains('open');closeSubs(li);li.classList.toggle('open',o);btn.setAttribute('aria-expanded',o);e.stopPropagation();});});
d.addEventListener('click',function(e){if(!e.target.closest('.has-sub'))closeSubs();});
d.addEventListener('keydown',function(e){if(e.key==='Escape'){closeSubs();if(mp&&!mp.hidden){menu(false);mb.focus();}}});
var f=d.querySelector('.filters');
if(f){f.hidden=false;var cards=d.querySelectorAll('.pcard');
f.addEventListener('click',function(e){var t=e.target.closest('[data-filter]');if(!t)return;
f.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===t);});
cards.forEach(function(c){c.hidden=!!t.dataset.filter&&c.dataset.category!==t.dataset.filter;});});}
d.querySelectorAll("form[data-next]").forEach(function(q){q.addEventListener("submit",function(e){if(!window.fetch)return;e.preventDefault();var b=q.querySelector("[type=submit]"),m=q.querySelector(".form-err");b.disabled=true;
fetch(q.action,{method:"POST",headers:{Accept:"application/json"},body:new FormData(q)}).then(function(r){return r.json();}).then(function(r){if(!r.success)throw 0;location.href=q.dataset.next;}).catch(function(){b.disabled=false;if(m)m.hidden=false;});});});
})();
