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
  window.pgAdsCallbacks.push(async()=>{try{await window.pgAds.init();res(true)}catch(e){res(false)}});
  addEventListener("load",()=>setTimeout(()=>{const s=document.createElement("script");s.async=true;s.onerror=()=>res(false);
   s.src="https://playgama.com/ads/v0.3.js?clid="+encodeURIComponent(ADS.clid);document.head.append(s)},300))}
 const cool=()=>{try{return Date.now()-(+sessionStorage.getItem("pg_ad")||0)<ADS.cooldownSeconds*1000}catch(e){return false}};
 const show=(type,wait)=>new Promise(done=>{
  if(!ready||busy||window.__pgGameAdBusy||cool())return done();
  busy=window.__pgAdBusy=true;let over=false,t;const fin=()=>{if(over)return;over=true;busy=window.__pgAdBusy=false;clearTimeout(t);done()};t=setTimeout(fin,wait);
  ready.then(async ok=>{if(!ok||over)return fin();
   const b=await window.pgAds.requestOutOfPageAd(type);
   b.addEventListener("ready",()=>{if(over)return;clearTimeout(t);t=setTimeout(fin,120000);try{sessionStorage.setItem("pg_ad",Date.now())}catch(e){}try{b.show()}catch(e){fin()}});
   b.addEventListener("closed",fin);b.addEventListener("empty",fin)}).catch(fin)});
 return{
  preload(){if(ready)ready.then(ok=>{try{if(ok&&window.pgAds.preload)window.pgAds.preload()}catch(e){}})},
  preroll:()=>ADS.preroll?show("interstitial_preroll",6000):Promise.resolve(),
  inter:(w=3500)=>ADS.fullscreen?show("interstitial",w):Promise.resolve(),
  game(id){if(ready)ready.then(ok=>{try{if(ok)window.pgAds.setGameId(id)}catch(e){}})},
  scan(){document.querySelectorAll(".adslot:not([data-done])").forEach((el,i)=>{
   if(!ready||!ADS.banners)return el.remove();
   if(!el.getClientRects().length)return;el.dataset.done=1;
   el.id=el.id||"pgad"+Date.now()+i;const k=el.dataset.ad,wide=innerWidth>=760;
   ready.then(async ok=>{if(!ok)return el.remove();
    try{const b=k=="video"?await window.pgAds.requestVideoPageAd({el:el.id,type:ADS.videoType})
     :await window.pgAds.requestPageAd({el:el.id,type:ADS.bannerType,sizes:k=="rect"?[[300,250]]:k=="fsb"?(wide&&innerHeight>=520?[[728,90]]:[[320,50]]):wide?[[728,90]]:k=="anchor"?[[320,50]]:[[320,100],[320,50]],refresh:60});
     b.addEventListener("empty",()=>{console.warn("[ads] no ad for slot:",k);el.remove();if(k=="anchor")document.body.classList.remove("anch")});b.addEventListener("rendered",()=>{el.classList.add("on");if(k=="anchor"){document.body.classList.add("anch");dispatchEvent(new Event("resize"))}})}catch(e){console.warn("[ads] slot failed:",k,e);el.remove()}})})}
 }
})();
document.addEventListener("DOMContentLoaded",()=>Ads.scan());
let _rt;addEventListener("resize",()=>{clearTimeout(_rt);_rt=setTimeout(()=>Ads.scan(),400)});
