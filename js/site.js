const $=id=>document.getElementById(id);
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function loadGames(){
 try{const r=await fetch("games.json",{cache:"no-cache"});if(!r.ok)throw 0;const seen={};
  return(await r.json()).map(g=>{let id=slug(g.name),n=seen[id]=(seen[id]||0)+1;if(n>1)id+="-"+n;return{...g,id,category:g.category||"Games",ratio:g.ratio||"16:9"}})}
 catch(e){return null}}
const card=g=>`<a class="card" href="play.html?game=${g.id}"><img src="${esc(g.cover)}" alt="" loading="lazy"><div class="info"><span class="tag">${esc(g.category)}</span><h3>${esc(g.name)}</h3><p>${esc(g.description)}</p></div></a>`;
const fail=`<div class="prose"><h2>Could not load games.json</h2><p>Open the site through a web server or your host. Browsers block games.json when the page is opened straight from disk. Also check games.json for a missing comma or quote.</p></div>`;
const page=location.pathname.split("/").pop()||"index.html";
const NAV=[["index.html","Home"],["games.html","Games"],["about.html","About"]];
document.body.insertAdjacentHTML("afterbegin",`<header><div class="wrap"><a class="logo" href="index.html"><img src="img/logo.svg" alt="">Playgamiro</a><nav aria-label="Main">${NAV.map(([h,t])=>`<a href="${h}"${h==page?' class="on"':""}>${t}</a>`).join("")}</nav></div></header>`);
document.body.insertAdjacentHTML("beforeend",`<footer><div class="wrap"><div><a href="index.html">Home</a><a href="games.html">Games</a><a href="about.html">About</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a></div><div>© ${new Date().getFullYear()} Playgamiro. No accounts, no sign-ups.</div></div></footer>`);
