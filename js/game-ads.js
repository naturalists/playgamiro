/* Playgamiro in-game ads.
   The games talk to ads through bridge.advertisement (Playgama Bridge). Outside Playgama's own site the Bridge only simulates ads,
   so this file swaps in the Playgama Ad standalone SDK (v0.3) behind the same API. The games need no other change.
   Load it right after the Bridge <script> tag. Interstitials share the portal's cooldown (sessionStorage "pg_ad"). */
(function(){
 var b=window.bridge;if(!b||typeof b.initialize!=="function"||b.__pgShim)return;b.__pgShim=1;
 var CLID="p_606842d0-4168-4aed-95f6-b87b395971a3",COOL=45000,KEY="pg_ad";
 try{if(window.parent&&window.parent!==window&&window.parent.PG_ADS_CLID)CLID=window.parent.PG_ADS_CLID}catch(e){}
 var ready=null,ok=true,busy=false,L={},EN=b.EVENT_NAME||{};
 var EV={i:EN.INTERSTITIAL_STATE_CHANGED||"interstitial_state_changed",r:EN.REWARDED_STATE_CHANGED||"rewarded_state_changed"};
 function sdk(){return ready||(ready=new Promise(function(res){
  window.pgAdsCallbacks=window.pgAdsCallbacks||[];
  window.pgAdsCallbacks.push(function(){Promise.resolve(window.pgAds.init()).then(function(){res(true)},function(){res(false)})});
  var s=document.createElement("script");s.async=true;s.onerror=function(){console.warn("[game-ads] SDK script blocked or unreachable");res(false)};
  s.src="https://playgama.com/ads/v0.3.js?clid="+encodeURIComponent(CLID);document.head.appendChild(s)}))}
 function cool(){try{return Date.now()-(+sessionStorage.getItem(KEY)||0)<COOL}catch(e){return false}}
 function mark(){try{sessionStorage.setItem(KEY,Date.now())}catch(e){}}
 function pbusy(){try{return !!(window.parent!==window&&window.parent.__pgAdBusy)}catch(e){return false}}
 function pset(v){try{if(window.parent!==window)window.parent.__pgGameAdBusy=v}catch(e){}}
 function emit(k,st){console.log("[game-ads]",k==="r"?"rewarded":"interstitial",st);setTimeout(function(){(L[EV[k]]||[]).slice().forEach(function(f){try{f(st)}catch(e){console.error(e)}})},0)}
 function run(k){
  if(busy||pbusy()||(k==="i"&&cool())){emit(k,"failed");return}
  busy=true;pset(true);var fin=false,t;
  function done(st){if(fin)return;fin=true;clearTimeout(t);busy=false;pset(false);emit(k,st)}
  emit(k,"loading");t=setTimeout(function(){done("failed")},8000);
  sdk().then(function(v){
   if(!v){ok=false;return done("failed")}
   return window.pgAds.requestOutOfPageAd(k==="r"?"rewarded":"interstitial").then(function(ad){
    ad.addEventListener("ready",function(){if(fin)return;clearTimeout(t);t=setTimeout(function(){done("closed")},120000);mark();
     try{ad.show()}catch(e){return done("failed")}emit(k,"opened")});
    if(k==="r")ad.addEventListener("rewarded",function(){emit(k,"rewarded")});
    ad.addEventListener("closed",function(){done("closed")});
    ad.addEventListener("empty",function(){console.warn("[game-ads] no ad available");done("failed")})})
  }).catch(function(e){console.warn("[game-ads]",e);done("failed")})}
 var A={
  get isInterstitialSupported(){return ok},get isRewardedSupported(){return ok},get isBannerSupported(){return false},
  get minimumDelayBetweenInterstitial(){return COOL/1000},setMinimumDelayBetweenInterstitial:function(){},
  showInterstitial:function(){run("i")},showRewarded:function(){run("r")},showBanner:function(){},hideBanner:function(){},
  checkAdBlock:function(){return sdk().then(function(v){return !v})},
  on:function(ev,cb){(L[ev]=L[ev]||[]).push(cb);return function(){A.off(ev,cb)}},
  off:function(ev,cb){var a=L[ev]||[],i=a.indexOf(cb);if(i>-1)a.splice(i,1)}};
 function install(){
  try{if(b.platform&&b.platform.id==="playgama")return}catch(e){}
  try{Object.defineProperty(b,"advertisement",{configurable:true,get:function(){return A}})}catch(e){}
  if(b.advertisement!==A){var R=b.advertisement;if(!R)return;
   ["showInterstitial","showRewarded","showBanner","hideBanner","checkAdBlock","setMinimumDelayBetweenInterstitial","on","off"].forEach(function(n){try{R[n]=A[n]}catch(e){}});
   ["isInterstitialSupported","isRewardedSupported","isBannerSupported","minimumDelayBetweenInterstitial"].forEach(function(n){try{Object.defineProperty(R,n,{configurable:true,get:function(){return A[n]}})}catch(e){}})}
  console.log("[game-ads] Playgama Ad SDK adapter active")}
 var init=b.initialize,wp;
 b.initialize=function(){if(wp)return wp;
  wp=init.apply(b,arguments).then(function(r){
   return Promise.race([sdk(),new Promise(function(x){setTimeout(x,2500)})]).then(function(v){if(v===false)ok=false;install();return r})});
  return wp};
})();
