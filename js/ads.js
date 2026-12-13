/* Playgama Ad SDK (Standalone v0.3).
   1) The Client ID is set below. Paste your Client ID (playgama_clid) below. While it is empty, no ads load and nothing changes.
   2) preroll: show one full-screen ad before a game starts. Set to false to turn it off.
   3) cooldownSeconds: minimum time between two ads for the same visitor. */
const ADS={clid:"p_606842d0-4168-4aed-95f6-b87b395971a3",preroll:true,cooldownSeconds:180};

const Ads=(()=>{
 let res;const ready=ADS.clid?new Promise(r=>res=r):null;
 if(ready){
  window.pgAdsCallbacks=window.pgAdsCallbacks||[];
  window.pgAdsCallbacks.push(async()=>{try{await window.pgAds.init();res(true)}catch(e){res(false)}});
  addEventListener("load",()=>setTimeout(()=>{const s=document.createElement("script");s.async=true;s.onerror=()=>res(false);
   s.src="https://playgama.com/ads/v0.3.js?clid="+encodeURIComponent(ADS.clid);document.head.append(s)},300))}
 return{preroll(){return new Promise(done=>{
  if(!ready||!ADS.preroll)return done();
  try{if(Date.now()-(+sessionStorage.getItem("pg_ad")||0)<ADS.cooldownSeconds*1000)return done()}catch(e){}
  let over=false;const fin=()=>{over=true;clearTimeout(t);done()},t=setTimeout(fin,6000);
  ready.then(async ok=>{if(!ok||over)return fin();
   const b=await window.pgAds.requestOutOfPageAd("interstitial_preroll");
   b.addEventListener("ready",()=>{if(over)return;clearTimeout(t);try{sessionStorage.setItem("pg_ad",Date.now())}catch(e){}try{b.show()}catch(e){fin()}});
   b.addEventListener("closed",fin);b.addEventListener("empty",fin)}).catch(fin)})}}
})();
