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
const card=(g,cls="")=>`<a class="tile ${cls}" href="play.html?game=${g.id}"><img src="${esc(g.cover)}" alt="" width="400" height="400" loading="lazy" decoding="async">${g.badge?`<span class="badge">${esc(g.badge)}</span>`:""}<span class="name">${esc(g.name)}</span></a>`;
const fail=`<div class="prose"><h2>Could not load games.json</h2><p>Open the site through a web server or your host. Browsers block games.json when the page is opened straight from disk. Also check games.json for a missing comma or quote.</p></div>`;
const page=location.pathname.split("/").pop()||"index.html";
const qs=new URLSearchParams(location.search);
(function(){
 const main=document.querySelector("main"),lay=document.createElement("div"),col=document.createElement("div");
 lay.className="layout";col.className="col";main.id="main";main.replaceWith(lay);
 const nav=(h,t,i,on)=>`<a href="${h}"${on?' class="on"':""}><span>${i}</span>${t}</a>`;
 lay.innerHTML=`<aside id="side" aria-label="Sidebar"><nav>${nav("index.html","Home","🏠",page=="index.html")}${nav("games.html","All games","🎮",page=="games.html"&&!qs.get("cat"))}</nav><p class="sh">Categories</p><nav id="cats"></nav><p class="sh">Info</p><nav>${nav("about.html","About","ℹ️",page=="about.html")}${nav("privacy.html","Privacy","🔒",page=="privacy.html")}${nav("terms.html","Terms","📄",page=="terms.html")}</nav></aside>`;
 col.append(main);lay.append(col);
 document.body.insertAdjacentHTML("afterbegin",`<a class="skip" href="#main">Skip to content</a><header class="top"><button class="burger" id="burger" aria-label="Menu" aria-expanded="false">☰</button><a class="logo" href="index.html"><img src="img/logo.svg" alt="">Playgamiro</a><form class="search" id="sf" action="games.html" role="search"><input id="gs" name="q" type="search" placeholder="Search games" autocomplete="off" aria-label="Search games"><div id="sug" hidden></div></form><button class="btn" id="rand" type="button">🎲 Random</button></header>`);
 col.insertAdjacentHTML("beforeend",`<footer><div><a href="index.html">Home</a><a href="games.html">Games</a><a href="about.html">About</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a></div><div>© ${new Date().getFullYear()} Playgamiro. No accounts, no sign-ups.</div></footer>`);
 $("burger").onclick=()=>{const o=document.body.classList.toggle("nav-open");$("burger").setAttribute("aria-expanded",o)};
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
  document.addEventListener("click",e=>{if(!e.target.closest("#sf"))sug.hidden=true})});
})();
