const $=id=>document.getElementById(id);
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let _gp;
const loadGames=()=>_gp||(_gp=(async()=>{
 try{const r=await fetch("games.json",{cache:"no-cache"});if(!r.ok)throw 0;const seen={};
  return(await r.json()).map(g=>{let id=slug(g.name),n=seen[id]=(seen[id]||0)+1;if(n>1)id+="-"+n;return{...g,id,category:g.category||"Games",ratio:g.ratio||"16:9"}})}
 catch(e){return null}})());
const ICON={Arcade:"🕹️",Puzzle:"🧩",Classic:"♟️",Action:"⚔️",Racing:"🏎️",Sports:"⚽",Adventure:"🗺️",Casual:"🌈",Strategy:"🧠",Shooter:"🎯",Skill:"⚡",Kids:"🧸",Simulation:"🛠️",Music:"🎵"};
const icon=c=>ICON[c]||"🎮";
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const favs=()=>LS.get("pg_fav",[]),isFav=id=>favs().includes(id);
const heart=g=>`<button class="fav" type="button" data-id="${g.id}" aria-pressed="${isFav(g.id)}" aria-label="Save ${esc(g.name)} to favorites">♥</button>`;
const savebtn=g=>`<button class="btn ghost fav" type="button" data-id="${g.id}" data-t="1" aria-pressed="${isFav(g.id)}">${isFav(g.id)?"♥ Saved":"♡ Save"}</button>`;
const card=g=>`<div class="tw"><a class="tile" href="play.html?game=${g.id}"><img src="${esc(g.cover)}" alt="" width="400" height="400" loading="lazy" decoding="async">${g.badge?`<span class="badge">${esc(g.badge)}</span>`:""}<span class="name">${esc(g.name)}<small>${esc(g.category)}</small></span></a>${heart(g)}</div>`;
document.addEventListener("click",e=>{const b=e.target.closest(".fav");if(!b)return;e.preventDefault();const id=b.dataset.id,on=!isFav(id);LS.set("pg_fav",on?[id,...favs()]:favs().filter(x=>x!=id));document.querySelectorAll(`.fav[data-id="${id}"]`).forEach(x=>{x.setAttribute("aria-pressed",on);if(x.dataset.t)x.textContent=on?"♥ Saved":"♡ Save"});document.dispatchEvent(new Event("favchange"))});
const fail=`<div class="prose"><h2>Could not load games.json</h2><p>Open the site through a web server or your host. Browsers block games.json when the page is opened straight from disk. Also check games.json for a missing comma or quote.</p></div>`;
const page=(location.pathname.split("/").pop()||"index").replace(/\.html$/,"")+".html";
const qs=new URLSearchParams(location.search);
(function(){
 const main=document.querySelector("main"),lay=document.createElement("div"),col=document.createElement("div");
 lay.className="layout";col.className="col";main.id="main";main.replaceWith(lay);
 const nav=(h,t,i,on)=>`<a href="${h}" title="${t}"${on?' class="on"':""}><span>${i}</span><em>${t}</em></a>`;
 lay.innerHTML=`<aside id="side" aria-label="Sidebar"><nav>${nav("index.html","Home","🏠",page=="index.html")}${nav("games.html","All games","🎮",page=="games.html"&&!qs.get("cat"))}${nav("games.html?cat=Favorites","Favorites","♥",page=="games.html"&&qs.get("cat")=="Favorites")}</nav><p class="sh">Categories</p><nav id="cats"></nav><p class="sh">Info</p><nav>${nav("about.html","About","ℹ️",page=="about.html")}${nav("privacy.html","Privacy","🔒",page=="privacy.html")}${nav("terms.html","Terms","📄",page=="terms.html")}</nav></aside>`;
 col.append(main);lay.append(col);
 if(["index.html","games.html","play.html"].includes(page)){lay.insertAdjacentHTML("beforeend",'<aside id="rail" aria-label="Advertisements"><div class="adslot" data-ad="rect"></div><div class="adslot" data-ad="rect"></div></aside>');document.body.insertAdjacentHTML("beforeend",'<div class="adslot" id="anchor" data-ad="anchor"></div>')}
 document.body.insertAdjacentHTML("afterbegin",`<a class="skip" href="#main">Skip to content</a><header class="top"><button class="burger" id="burger" aria-label="Menu" aria-expanded="false">☰</button><a class="logo" href="index.html"><img src="img/logo.svg" alt=""><span>Playgamiro</span></a><form class="search" id="sf" action="games.html" role="search"><input id="gs" name="q" type="search" placeholder="Search games" autocomplete="off" aria-label="Search games"><div id="sug" hidden></div></form><button class="btn" id="rand" type="button">🎲 Random</button></header>`);
 col.insertAdjacentHTML("beforeend",`<footer><div><a href="index.html">Home</a><a href="games.html">Games</a><a href="about.html">About</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a></div><div>© ${new Date().getFullYear()} Playgamiro. No accounts, no sign-ups.</div></footer>`);
 if(page=="play.html")document.body.classList.add("mini");
 addEventListener("keydown",e=>{if(e.key=="/"&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$("gs").focus()}});
 if("serviceWorker"in navigator&&/^https?:/.test(location.protocol))addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
 $("burger").onclick=()=>{if(innerWidth>900)document.body.classList.toggle("mini");else{const o=document.body.classList.toggle("nav-open");$("burger").setAttribute("aria-expanded",o)}};
 $("side").addEventListener("click",e=>{if(e.target.closest("a"))document.body.classList.remove("nav-open")});
 if(page=="games.html")$("gs").value=qs.get("q")||"";
 loadGames().then(G=>{if(!G)return;
  $("cats").innerHTML=[...new Set(G.map(g=>g.category))].map(c=>nav("games.html?cat="+encodeURIComponent(c),esc(c),icon(c),page=="games.html"&&qs.get("cat")==c)).join("");
  $("rand").onclick=()=>{if(G.length)location.href="play.html?game="+G[Math.random()*G.length|0].id};
  if(page=="games.html")return;
  const sug=$("sug");
  $("gs").oninput=()=>{const v=$("gs").value.trim().toLowerCase();if(!v){sug.hidden=true;return}
   const r=G.filter(g=>g.name.toLowerCase().includes(v)).slice(0,6);
   sug.innerHTML=r.length?r.map(g=>`<a href="play.html?game=${g.id}"><img src="${esc(g.cover)}" alt="">${esc(g.name)}<small>${esc(g.category)}</small></a>`).join(""):"<p>No games found</p>";sug.hidden=false};
  document.addEventListener("click",e=>{if(!e.target.closest("#sf"))sug.hidden=true});
  $("gs").addEventListener("keydown",e=>{const a=[...sug.querySelectorAll("a")],i=a.findIndex(x=>x.classList.contains("hl"));if(e.key=="Escape"){sug.hidden=true;return}
   if((e.key=="ArrowDown"||e.key=="ArrowUp")&&a.length){e.preventDefault();if(i>-1)a[i].classList.remove("hl");a[(i+(e.key=="ArrowDown"?1:-1)+a.length)%a.length].classList.add("hl")}
   if(e.key=="Enter"&&i>-1){e.preventDefault();location.href=a[i].href}})});
})();
