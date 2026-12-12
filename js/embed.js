const id=document.body.dataset.game,$=i=>document.getElementById(i),K="hs_"+id;let best=0;
try{best=+localStorage.getItem(K)||0}catch(e){}
$("bs").textContent=best;
const game=RUN[id]($("stage"),{score(n){$("sc").textContent=n;if(n>best){best=n;$("bs").textContent=n;try{localStorage.setItem(K,n)}catch(e){}}},msg(t){$("note").textContent=t}});
$("re").onclick=()=>game.restart();
