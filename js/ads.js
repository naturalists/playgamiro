/* Playgama Ad SDK (Standalone v0.3). Docs: wiki.playgama.com/playgama-ad/integration/standalone-sdk
   clid: your Client ID.  cooldownSeconds: minimum gap between two full-screen ads for one visitor.
   preroll: ad after pressing Play.  fullscreen: ad when entering or leaving fullscreen.  banners: in-page banner slots.
   bannerType / videoType: your own banner type names from Playgama support. A wrong name only hides the slot. */
const ADS={clid:"p_606842d0-4168-4aed-95f6-b87b395971a3",preroll:true,fullscreen:true,banners:true,cooldownSeconds:45,bannerType:"banner_1",videoType:"video_banner"};

window.PG_ADS_CLID=ADS.clid;
const Ads=(()=>{
 let res,busy=false;const ready=ADS.clid?new Promise(r=>res=r):null;
 if(ready){
  window.pgAdsCallbacks=window.pgAdsCallbacks||[];
  let it=0;const init=async()=>{try{await window.pgAds.init();console.log("[ads] SDK ready");res(true)}catch(e){if(++it<3)setTimeout(init,2000);else{console.warn("[ads] SDK init failed",e);res(false)}}};
  window.pgAdsCallbacks.push(init);
  let lt=0;const load=()=>{const s=document.createElement("script");s.async=true;s.onerror=()=>{s.remove();if(++lt<3)setTimeout(load,2000);else{console.warn("[ads] SDK script blocked or unreachable");res(false)}};
   s.src="https://playgama.com/ads/v0.3.js?clid="+encodeURIComponent(ADS.clid);document.head.append(s)};
  load()}
 const cool=()=>{try{return Date.now()-(+sessionStorage.getItem("pg_ad")||0)<ADS.cooldownSeconds*1000}catch(e){return false}};
 const show=(type,wait)=>new Promise(done=>{
  const why=!ready?"no client ID":busy?"another ad is running":cool()?"cooldown":"";
  if(why){console.log("[ads]",type,"skipped:",why);return done()}
  console.log("[ads]",type,"requested");
  busy=window.__pgAdBusy=true;let over=false,t;const fin=()=>{if(over)return;over=true;busy=window.__pgAdBusy=false;clearTimeout(t);done()};const late=()=>{console.warn("[ads]",type,"timed out");fin()};t=setTimeout(late,wait);
  ready.then(async ok=>{if(!ok||over)return fin();
   const b=await window.pgAds.requestOutOfPageAd(type);
   b.addEventListener("ready",()=>{if(over)return;console.log("[ads]",type,"showing");clearTimeout(t);t=setTimeout(fin,120000);try{sessionStorage.setItem("pg_ad",Date.now())}catch(e){}try{b.show()}catch(e){console.warn("[ads]",type,"show failed",e);fin()}});
   b.addEventListener("closed",()=>{console.log("[ads]",type,"closed");fin()});b.addEventListener("empty",()=>{console.warn("[ads]",type,"empty: no ad available");fin()})}).catch(e=>{console.warn("[ads]",type,"request failed",e);fin()})});
 const RETRY=[4000,10000,20000,40000,60000,90000];
 const sizesFor=el=>{const k=el.dataset.ad;
  if(k=="sky"){const s=innerHeight<790?[[120,240]]:innerWidth>=1000?[[160,600],[120,600]]:[[120,600]];
   el.style.width=s[0][0]+"px";el.style.height=(s[0][1]+16)+"px";return s}
  const vp=k=="anchor"||k=="fsb",avail=vp?innerWidth:Math.min(innerWidth,(el.parentElement||document.body).clientWidth||innerWidth),wide=avail>=(vp?760:740);
  return k=="rect"?[[300,250]]:k=="fsb"?(wide&&innerHeight>=520?[[728,90]]:[[320,50]]):wide?[[728,90]]:k=="anchor"?[[320,50]]:[[320,100],[320,50]]};
 const shown=el=>{el.classList.add("on");el.removeAttribute("data-wait");el.dataset.try=0;if(el.dataset.ad=="anchor"){document.body.classList.add("anch");dispatchEvent(new Event("resize"))}};
 const wait=(el,why)=>{const k=el.dataset.ad,n=(+el.dataset.try||0)+1;el.dataset.try=n;if(k=="anchor")document.body.classList.remove("anch");
  if(n>RETRY.length){console.warn("[ads] giving up on slot:",k,why);el.remove();return}
  console.warn("[ads] slot",k,"-",why,"- retry",n,"of",RETRY.length);el.dataset.wait=1;clearTimeout(el._rt);el._rt=setTimeout(()=>{if(el.isConnected)slot(el)},RETRY[n-1])};
 const slot=el=>{if(!el.isConnected)return;clearTimeout(el._rt);el.removeAttribute("data-wait");el._last=Date.now();
  if(!el.classList.contains("on"))[...el.children].forEach(c=>c.remove());const k=el.dataset.ad;
  ready.then(async ok=>{if(!ok)return wait(el,"SDK unavailable");
   try{const b=k=="video"?await window.pgAds.requestVideoPageAd({el:el.id,type:ADS.videoType})
     :await window.pgAds.requestPageAd({el:el.id,type:ADS.bannerType,sizes:sizesFor(el),refresh:60});
    b.addEventListener("empty",()=>{if(!el.classList.contains("on"))wait(el,"no ad returned")});b.addEventListener("rendered",()=>shown(el));
    setTimeout(()=>{if(el.isConnected&&!el.dataset.wait&&el.children.length&&!el.classList.contains("on"))shown(el)},3000)}catch(e){wait(el,e)}})};
 const mark=()=>{try{sessionStorage.setItem("pg_ad",Date.now())}catch(e){}};
 const gameAd=(kind,cb)=>{
  const type=kind=="r"?"rewarded":"interstitial";
  const why=!ready?"no client ID":busy?"another ad is running":kind=="i"&&cool()?"cooldown":"";
  if(why){console.log("[ads] game",type,"skipped:",why);return cb("failed")}
  console.log("[ads] game",type,"requested");
  busy=window.__pgAdBusy=true;let over=false,t;
  const fin=st=>{if(over)return;over=true;busy=window.__pgAdBusy=false;clearTimeout(t);cb(st)};
  cb("loading");t=setTimeout(()=>fin("failed"),8000);
  ready.then(async ok=>{if(!ok||over)return fin("failed");
   const b=await window.pgAds.requestOutOfPageAd(type);
   b.addEventListener("ready",()=>{if(over)return;console.log("[ads] game",type,"showing");clearTimeout(t);t=setTimeout(()=>fin("closed"),120000);mark();try{b.show()}catch(e){return fin("failed")}cb("opened")});
   if(kind=="r")b.addEventListener("rewarded",()=>{if(!over)cb("rewarded")});
   b.addEventListener("closed",()=>fin("closed"));
   b.addEventListener("empty",()=>{console.warn("[ads] game",type,"empty: no ad available");fin("failed")})}).catch(e=>{console.warn("[ads] game",type,"request failed",e);fin("failed")})};
 return{
  sdk:()=>ready||Promise.resolve(false),
  gameAd,
  preload(){if(ready)ready.then(ok=>{try{if(ok&&window.pgAds.preload)window.pgAds.preload()}catch(e){}})},
  preroll:()=>ADS.preroll?show("interstitial_preroll",6000):Promise.resolve(),
  inter:(w=3500)=>ADS.fullscreen?show("interstitial",w):Promise.resolve(),
  game(id){if(ready)ready.then(ok=>{try{if(ok)window.pgAds.setGameId(id)}catch(e){}})},
  scan(){document.querySelectorAll(".adslot:not([data-done])").forEach((el,i)=>{
   if(!ready||!ADS.banners)return el.remove();
   if(!el.getClientRects().length)return;el.dataset.done=1;
   el.id=el.id||"pgad"+Date.now()+i;slot(el)})},
  kick(){document.querySelectorAll(".adslot[data-wait]").forEach(el=>{if(Date.now()-(el._last||0)>3000)slot(el)})}
 }
})();
document.addEventListener("DOMContentLoaded",()=>Ads.scan());
let _rt;addEventListener("resize",()=>{clearTimeout(_rt);_rt=setTimeout(()=>Ads.scan(),400)});
