(function(){
 var b=window.bridge;if(!b||typeof b.initialize!=="function"||b.__pgShim)return;b.__pgShim=1;
 var COOL=45000,ok=true,seq=0,L={},P={},sp=null,sres=null,EN=b.EVENT_NAME||{};
 var EV={i:EN.INTERSTITIAL_STATE_CHANGED||"interstitial_state_changed",r:EN.REWARDED_STATE_CHANGED||"rewarded_state_changed"};
 var framed=!!(window.parent&&window.parent!==window);
 function send(m){m.pgGameAd=1;try{window.parent.postMessage(m,location.origin)}catch(e){}}
 window.addEventListener("message",function(e){var d=e.data;
  if(e.source!==window.parent||e.origin!==location.origin||!d||d.pgGameAd!==1)return;
  if(d.cmd==="status"){if(sres)sres(d.ok!==false)}
  else if(d.cmd==="state"&&P[d.id])P[d.id](d.state)});
 function status(){if(!sp)sp=new Promise(function(r){sres=r;if(!framed)return r(false);send({cmd:"status"})});return sp}
 function emit(k,st){console.log("[game-ads]",k==="r"?"rewarded":"interstitial",st);setTimeout(function(){(L[EV[k]]||[]).slice().forEach(function(f){try{f(st)}catch(e){console.error(e)}})},0)}
 function run(k){
  var id=++seq,heard=false,g;
  function end(){clearTimeout(g);delete P[id]}
  P[id]=function(s){heard=true;clearTimeout(g);if(s==="closed"||s==="failed")end();emit(k,s)};
  if(!framed){end();emit(k,"failed");return}
  g=setTimeout(function(){if(!heard){end();emit(k,"failed")}},3000);
  send({cmd:"show",kind:k,id:id})}
 var A={
  get isInterstitialSupported(){return ok},get isRewardedSupported(){return ok},get isBannerSupported(){return false},
  get minimumDelayBetweenInterstitial(){return COOL/1000},setMinimumDelayBetweenInterstitial:function(){},
  showInterstitial:function(){run("i")},showRewarded:function(){run("r")},showBanner:function(){},hideBanner:function(){},
  checkAdBlock:function(){return status().then(function(v){return !v})},
  on:function(ev,cb){(L[ev]=L[ev]||[]).push(cb);return function(){A.off(ev,cb)}},
  off:function(ev,cb){var a=L[ev]||[],i=a.indexOf(cb);if(i>-1)a.splice(i,1)}};
 function install(){
  try{if(b.platform&&b.platform.id==="playgama")return}catch(e){}
  try{Object.defineProperty(b,"advertisement",{configurable:true,get:function(){return A}})}catch(e){}
  if(b.advertisement!==A){var R=b.advertisement;if(!R)return;
   ["showInterstitial","showRewarded","showBanner","hideBanner","checkAdBlock","setMinimumDelayBetweenInterstitial","on","off"].forEach(function(n){try{R[n]=A[n]}catch(e){}});
   ["isInterstitialSupported","isRewardedSupported","isBannerSupported","minimumDelayBetweenInterstitial"].forEach(function(n){try{Object.defineProperty(R,n,{configurable:true,get:function(){return A[n]}})}catch(e){}})}
  console.log("[game-ads] ads are shown by the main site")}
 var init=b.initialize,wp;
 b.initialize=function(){if(wp)return wp;
  wp=init.apply(b,arguments).then(function(r){
   status().then(function(v){if(v===false)ok=false});
   return Promise.race([status(),new Promise(function(x){setTimeout(x,2500)})]).then(function(v){if(v===false)ok=false;install();return r})});
  return wp};
})();
