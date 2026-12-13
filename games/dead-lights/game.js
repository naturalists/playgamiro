/* Playgama Bridge: initialize once, as early as possible (SDK script + playgama-bridge-config.json are in the build root) */
function loadBridgeFallback(){return new Promise(function(res,rej){
  if(typeof bridge!=='undefined'&&bridge)return res();
  var s=document.createElement('script');s.src='https://bridge.playgama.com/v2/stable/playgama-bridge.js';
  s.onload=res;s.onerror=function(){rej(new Error('Playgama Bridge SDK not loaded'))};document.head.appendChild(s);
})}
window.__bridgeInit=loadBridgeFallback()
  .then(function(){return bridge.initialize()})
  .then(function(){console.log('[bridge] initialized')})
  .catch(function(e){console.warn('[bridge] init failed',e);throw e});
window.__bridgeInit.catch(function(){});

(()=>{
'use strict';
const W=960,H=540,WW=1800,WH=1300,BW=480,BH=270,FW=WW/2,FH=WH/2;
const WL=36,WT=94,WB=36;
const cv=document.getElementById('c'),g=cv.getContext('2d');
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const buf=mkc(BW,BH),b=buf.getContext('2d'),lc=mkc(BW,BH),lg=lc.getContext('2d');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),rn=Math.random;
const FONT="'Silkscreen','Courier New',monospace";
try{document.fonts&&document.fonts.load('700 16px Silkscreen')}catch(e){}

/* ---------- Playgama platform glue ---------- */
let BR=null,adsReady=false,platMute=false,adOpen=false,platPause=false,rewardCb=null,rewardFail=null,bannerOn=false,INF=false,infNext=0,infBusy=0,infN=0,infIFail=0,infKind='i',infMsgT=0,adOpenAt=0;
function adInit(){
  window.__bridgeInit.then(()=>{
    BR=window.bridge;adsReady=true;const E=BR.EVENT_NAME;
    try{BR.advertisement.setMinimumDelayBetweenInterstitial(15)}catch(e){}
    try{BR.advertisement.on(E.INTERSTITIAL_STATE_CHANGED,s=>{adOpen=(s==='opened');infAdEv('i',s)})}catch(e){}
    try{BR.advertisement.on(E.REWARDED_STATE_CHANGED,s=>{
      infAdEv('r',s);
      if(s==='opened')adOpen=true;
      else if(s==='rewarded'){if(rewardCb){const f=rewardCb;rewardCb=rewardFail=null;f()}}
      else if(s==='closed'||s==='failed'){adOpen=false;if(rewardCb){rewardCb=null;const f=rewardFail;rewardFail=null;if(f)f()}}
    })}catch(e){}
    try{BR.platform.on(E.PAUSE_STATE_CHANGED,p=>{platPause=!!p;if(p&&mode==='play'&&!INF)mode='pause'})}catch(e){}
    try{BR.platform.on(E.AUDIO_STATE_CHANGED,on=>{platMute=!on})}catch(e){}
    try{BR.platform.sendMessage('game_ready')}catch(e){}
  }).catch(()=>{});
}
function showAd(){if(INF)return;try{if(adsReady&&BR.advertisement.isInterstitialSupported)BR.advertisement.showInterstitial()}catch(e){}}
function rewardSup(){try{return !!(adsReady&&BR.advertisement.isRewardedSupported)}catch(e){return false}}
function canReward(){return !INF&&rewardSup()}
function showRewarded(cb,fail){try{if(canReward()){rewardCb=cb;rewardFail=fail||null;BR.advertisement.showRewarded();return true}}catch(e){}rewardCb=rewardFail=null;return false}
function askReward(ok){if(adPend)return;adPend=true;if(!showRewarded(()=>{adPend=false;ok()},()=>{adPend=false}))adPend=false}
function setBanner(on){bannerOn=on;try{if(!adsReady)return;if(on){if(BR.advertisement.isBannerSupported)BR.advertisement.showBanner('bottom')}else if(BR.advertisement.isBannerSupported)BR.advertisement.hideBanner()}catch(e){}}
function msg(m){try{if(adsReady)BR.platform.sendMessage(m)}catch(e){}}

/* ---------- INF mode: ad the moment you enter it, then one ad every 50s counted from when the ad SHOWS (not when it closes) (every 10th is rewarded), no popups ----------
   Ads retry every 5s until one actually plays. After 2 failed interstitials in a row it falls back
   to a rewarded ad (+50 coins). If that fails too the cycle starts over (2 interstitials, then rewarded...). */
const INF_MS=50000,INF_RETRY=5000;
function infOn(){return; /* disabled on this site: timer-driven ads */
  if(INF)return;
  INF=true;infN=0;infIFail=0;infBusy=0;infNext=Date.now();infMsgT=4;snd.buy();
  if(mode==='revive'){P.hp=P.max;mode='play';mouse.down=false;msg('gameplay_started')}
  else if(mode==='menu'||mode==='over'||(mode==='bank'&&(bankBack==='menu'||bankBack==='over')))begin();
  /* show an ad the moment I is pressed (still inside the keydown gesture); infAdEv then restarts the 50s timer from when it shows, and infTick retries every 5s if it fails */
  infTick();
}
function infLeave(){
  if(!INF)return;
  bankGain=Math.floor(P.earned*.4)+Math.max(0,wave-1)*10;bank+=bankGain;saveBank();
  INF=false;infBusy=0;mode='menu';menuInit();mouse.down=false;for(const k in keys)keys[k]=0;msg('gameplay_stopped');
}
function infGrant(){P.coins+=100;P.hp=P.max;P.armor=100;coinPulse=1;snd.buy()}
function infGrantSmall(){P.coins+=50;coinPulse=1;snd.buy()}
function infAdEv(k,st){
  if(!INF)return;const now=Date.now();
  if(st==='opened'){infBusy=0;infNext=now+INF_MS}
  else if(st==='closed'){infBusy=0;infNext=Math.max(infNext,now+2000);infIFail=0;infN++}
  else if(st==='failed')infFail(k,now);
}
function infFail(k,now){infBusy=0;infNext=now+INF_RETRY;if(k==='i')infIFail++;else infIFail=0}
function infTick(){
  if(!INF||!adsReady)return;
  const now=Date.now();
  if(adOpen){if(!adOpenAt)adOpenAt=now;else if(now-adOpenAt>120000){adOpen=false;adOpenAt=0;infNext=now+INF_RETRY}return}
  adOpenAt=0;
  if(infBusy){if(now>infBusy)infFail(infKind==='r'?'r':'i',now);return}
  if(now<infNext)return;
  let ok=false;infBusy=now+20000;infNext=now+INF_MS;
  try{
    const fb=infIFail>=2,iSup=!!BR.advertisement.isInterstitialSupported;
    if(rewardSup()&&(fb||!iSup||infN%10===9)){infKind='r';rewardCb=fb?infGrantSmall:infGrant;rewardFail=null;BR.advertisement.showRewarded();ok=true}
    else if(iSup){infKind='i';BR.advertisement.showInterstitial();ok=true}
  }catch(e){}
  if(!ok){infBusy=0;infNext=now+INF_RETRY}
}

/* ---------- audio ---------- */
let ac=null,muted=false;
try{muted=localStorage.getItem('dl-mute')==='1'}catch(e){}
function audio(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state==='suspended')ac.resume()}
function tone(f,d,type,vol,slide){if(!ac||muted||platMute||adOpen)return;const t=ac.currentTime,o=ac.createOscillator(),gn=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);gn.gain.setValueAtTime(vol||.1,t);gn.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gn).connect(ac.destination);o.start(t);o.stop(t+d)}
function noise(d,vol){if(!ac||muted||platMute||adOpen)return;const n=ac.sampleRate*d|0,bf=ac.createBuffer(1,n,ac.sampleRate),a=bf.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource(),gn=ac.createGain();s.buffer=bf;gn.gain.value=vol||.2;s.connect(gn).connect(ac.destination);s.start()}
const snd={shot:()=>{noise(.07,.18);tone(160,.08,'sawtooth',.08,.4)},shotgun:()=>{noise(.2,.35);tone(90,.18,'sawtooth',.14,.4)},hit:()=>tone(120,.08,'square',.06,.5),kill:()=>{tone(200,.18,'sawtooth',.08,.3)},hurt:()=>{tone(110,.2,'sawtooth',.16,.5)},pick:()=>{tone(520,.07,'square',.08);setTimeout(()=>tone(780,.1,'square',.08),70)},wave:()=>{tone(180,.3,'sawtooth',.1,2);setTimeout(()=>tone(240,.4,'sawtooth',.1,2),250)},over:()=>{tone(220,.8,'sawtooth',.15,.2)},empty:()=>tone(90,.05,'square',.05),
  rifle:()=>{noise(.06,.2);tone(220,.08,'sawtooth',.1,.3);tone(1400,.04,'square',.03,.3)},launch:()=>{noise(.16,.28);tone(70,.28,'square',.13,2.2)},boom:()=>{noise(.55,.5);tone(62,.45,'sawtooth',.22,.3)},tur:()=>{noise(.04,.07);tone(260,.05,'square',.04,.5)},
  coin:n=>{const f=880+60*Math.min(10,n||0);tone(f,.05,'square',.05);setTimeout(()=>tone(f*1.5,.09,'square',.05),45)},
  buy:()=>{tone(660,.07,'square',.08);setTimeout(()=>tone(990,.07,'square',.08),65);setTimeout(()=>tone(1320,.16,'square',.09),130)},
  deny:()=>{tone(150,.12,'sawtooth',.1,.6);setTimeout(()=>tone(110,.16,'sawtooth',.1,.6),90)},
  tab:()=>tone(440,.05,'square',.05),clink:()=>{tone(900,.06,'square',.07);tone(1350,.08,'triangle',.05)},
  clear:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.16,'square',.07),i*90))},
  crate:()=>{for(let i=0;i<6;i++)setTimeout(()=>tone(300+i*90,.05,'square',.05),i*55)}};

/* ---------- pixel helpers ---------- */
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w|0,h|0)};
function disc(c,cx,cy,r,col){c.fillStyle=col;for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y)+.5);c.fillRect(cx-w,cy+y,w*2+1,1)}}
function ell(c,cx,cy,rx,ry,col){c.fillStyle=col;for(let y=-ry;y<=ry;y++){const w=Math.floor(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry+.001)))+.5);c.fillRect(cx-w,cy+y,w*2+1,1)}}
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
function outline(cn,col){
  const c=cn.getContext('2d'),w=cn.width,h=cn.height,d=c.getImageData(0,0,w,h),a=d.data,o=new Uint8ClampedArray(a),k=hex(col);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(a[i+3])continue;
    if((x>0&&a[i-1])||(x<w-1&&a[i+7])||(y>0&&a[i-w*4+3])||(y<h-1&&a[i+w*4+3])){o[i]=k[0];o[i+1]=k[1];o[i+2]=k[2];o[i+3]=255}}
  d.data.set(o);c.putImageData(d,0,0);return cn;
}
function tinted(cn,col){const n=mkc(cn.width,cn.height),c=n.getContext('2d');c.drawImage(cn,0,0);c.globalCompositeOperation='source-atop';c.fillStyle=col;c.fillRect(0,0,n.width,n.height);n.cx=cn.cx;n.cy=cn.cy;return n}

/* ---------- sprites ---------- */
const S={z:{},dead:{},white:{},pl:{},icon:{},pk:{}};
function gunPx(c,wp,gx,gy){
  if(wp==='pistol'){R(c,gx+1,gy-1,7,2,'#16181c');R(c,gx+1,gy-1,7,1,'#4a505a');R(c,gx+1,gy+1,2,2,'#2a1e14');R(c,gx+7,gy-1,1,2,'#07080a')}
  else if(wp==='smg'){R(c,gx,gy-2,14,3,'#1f2227');R(c,gx,gy-2,14,1,'#4d5460');R(c,gx+4,gy+1,3,4,'#101216');R(c,gx-2,gy-1,2,2,'#2a2c31');R(c,gx+13,gy-1,1,1,'#07080a');R(c,gx+8,gy-3,2,1,'#2a2c31')}
  else if(wp==='rifle'){R(c,gx-2,gy-2,6,4,'#5d3a1c');R(c,gx-2,gy-2,6,1,'#7e5230');R(c,gx+4,gy-2,9,3,'#2b2d33');R(c,gx+13,gy-1,7,2,'#3a3f48');R(c,gx+4,gy-2,16,1,'#626976');R(c,gx+5,gy-4,6,2,'#14161a');R(c,gx+6,gy-4,4,1,'#3a8ad0');R(c,gx+7,gy+1,3,4,'#16181c');R(c,gx+19,gy-1,1,2,'#07080a')}
  else if(wp==='launcher'){R(c,gx-2,gy-3,18,5,'#4a5a30');R(c,gx-2,gy-3,18,1,'#6c8444');R(c,gx-2,gy+1,18,1,'#2f3a1e');R(c,gx+14,gy-4,4,7,'#2d3820');R(c,gx+17,gy-3,1,5,'#07080a');R(c,gx+3,gy+2,2,4,'#16181c');R(c,gx+7,gy-5,3,2,'#16181c');R(c,gx+8,gy-5,1,1,'#ff6a3a')}
  else{R(c,gx-1,gy-2,6,4,'#7a4a24');R(c,gx-1,gy-2,6,1,'#a56d3a');R(c,gx+5,gy-1,14,2,'#2b2d33');R(c,gx+5,gy-1,14,1,'#626976');R(c,gx+8,gy-2,5,4,'#5d3a1c');R(c,gx+8,gy-2,5,1,'#7e5230');R(c,gx+18,gy-2,1,1,'#b0b0b0')}
}
function mkPlayer(f,wp){
  const cn=mkc(44,26),c=cn.getContext('2d'),cx=12,cy=13,l=f?2:-2;cn.cx=cx;cn.cy=cy;
  R(c,cx-3+l,cy-9,6,3,'#2a2118');R(c,cx-3-l,cy+6,6,3,'#2a2118');
  R(c,cx-10,cy-5,5,10,'#3a3326');R(c,cx-10,cy-5,5,1,'#5f5238');R(c,cx-9,cy-1,3,2,'#241f10');R(c,cx-10,cy+3,5,1,'#241f10');
  ell(c,cx,cy,6,8,'#35432a');ell(c,cx,cy-1,5,6,'#4d6340');
  R(c,cx+1,cy-6,2,12,'#2b351f');R(c,cx-4,cy+2,3,4,'#6b5a3a');R(c,cx-4,cy-6,3,4,'#6b5a3a');R(c,cx-4,cy-6,3,1,'#8c7849');
  R(c,cx+3,cy-6,5,2,'#46572f');R(c,cx+7,cy-4,4,2,'#46572f');R(c,cx+3,cy+4,5,2,'#46572f');R(c,cx+7,cy+2,4,2,'#46572f');R(c,cx+3,cy-6,5,1,'#5f7742');
  gunPx(c,wp,cx+9,cy);
  R(c,cx+10,cy-3,3,2,'#c99a6b');R(c,cx+10,cy+1,3,2,'#c99a6b');
  disc(c,cx+2,cy,5,'#2d3b24');disc(c,cx+2,cy-1,4,'#4d6340');R(c,cx+1,cy-4,3,1,'#86a869');R(c,cx-1,cy-1,2,3,'#2b3a22');
  R(c,cx+6,cy-2,2,4,'#d9a877');R(c,cx+7,cy-1,1,1,'#2a1a10');
  return outline(cn,'#080a07');
}
function mkWalker(pal,f){
  const cn=mkc(34,28),c=cn.getContext('2d'),cx=12,cy=14,sh=[-2,0,2,0][f],AL=[[9,6],[8,8],[6,9],[8,8]][f];cn.cx=cx;cn.cy=cy;
  R(c,cx-3+sh,cy-10,6,3,'#2a2622');R(c,cx-3-sh,cy+7,6,3,'#2a2622');
  ell(c,cx,cy,6,8,pal.sh[1]);ell(c,cx-1,cy-1,5,6,pal.sh[0]);R(c,cx-3,cy-4,3,1,pal.sh[2]);
  R(c,cx-2,cy+3,3,2,pal.sk[1]);R(c,cx-4,cy+3,1,1,'#d8d2b8');R(c,cx-3,cy+5,2,1,'#d8d2b8');R(c,cx+1,cy-3,2,3,'#7a1414');R(c,cx-4,cy-2,2,1,'#5a0e0e');
  R(c,cx+2,cy-9,AL[0],3,pal.sk[0]);R(c,cx+2,cy-9,3,3,pal.sh[0]);R(c,cx+AL[0]+1,cy-9,2,3,pal.sk[1]);R(c,cx+2,cy-9,AL[0],1,pal.sk[2]);
  R(c,cx+2,cy+6,AL[1],3,pal.sk[0]);R(c,cx+2,cy+6,3,3,pal.sh[0]);R(c,cx+AL[1]+1,cy+6,2,3,pal.sk[1]);R(c,cx+2,cy+6,AL[1],1,pal.sk[2]);
  disc(c,cx+3,cy,5,pal.sk[1]);disc(c,cx+3,cy-1,4,pal.sk[0]);R(c,cx+2,cy-4,3,1,pal.sk[2]);
  R(c,cx-2,cy-3,4,6,pal.hair);R(c,cx-1,cy-2,2,2,'#000000');
  R(c,cx+7,cy-3,1,2,pal.eye);R(c,cx+7,cy+1,1,2,pal.eye);R(c,cx+8,cy-1,1,2,'#4a0f0f');R(c,cx+7,cy+3,1,1,'#7a1414');
  return outline(cn,'#07090a');
}
function mkRunner(pal,f){
  const cn=mkc(34,26),c=cn.getContext('2d'),cx=12,cy=13,sh=[-3,0,3,0][f],AL=[[10,5],[7,9],[5,10],[9,6]][f];cn.cx=cx;cn.cy=cy;
  R(c,cx-3+sh,cy-8,6,2,'#2a2622');R(c,cx-3-sh,cy+6,6,2,'#2a2622');
  ell(c,cx-1,cy,5,6,pal.sh[1]);ell(c,cx-2,cy-1,4,4,pal.sh[0]);R(c,cx-3,cy-3,2,1,pal.sh[2]);R(c,cx,cy+1,2,3,'#7a1414');
  R(c,cx+2,cy-7,AL[0],2,pal.sk[0]);R(c,cx+2,cy-7,AL[0],1,pal.sk[2]);R(c,cx+AL[0]+1,cy-7,3,2,pal.sk[1]);
  R(c,cx+2,cy+5,AL[1],2,pal.sk[0]);R(c,cx+2,cy+5,AL[1],1,pal.sk[2]);R(c,cx+AL[1]+1,cy+5,3,2,pal.sk[1]);
  disc(c,cx+4,cy,4,pal.sk[1]);disc(c,cx+4,cy-1,3,pal.sk[0]);R(c,cx+3,cy-3,2,1,pal.sk[2]);R(c,cx,cy-3,3,6,pal.hair);
  R(c,cx+7,cy-2,1,2,pal.eye);R(c,cx+7,cy+1,1,2,pal.eye);R(c,cx+8,cy-1,1,3,'#3a0808');
  return outline(cn,'#07090a');
}
function mkBrute(f){
  const cn=mkc(54,46),c=cn.getContext('2d'),cx=18,cy=23,sh=[-3,0,3,0][f],AL=[[14,10],[12,12],[10,14],[12,12]][f];cn.cx=cx;cn.cy=cy;
  const sk=['#8d7799','#6a587a','#aa94ba'];
  R(c,cx-4+sh,cy-14,8,4,'#2a2430');R(c,cx-4-sh,cy+10,8,4,'#2a2430');
  ell(c,cx,cy,11,14,sk[1]);ell(c,cx-1,cy-1,10,12,sk[0]);ell(c,cx-3,cy-5,5,5,sk[2]);
  for(let i=0;i<16;i++){R(c,cx-8+i,cy-9+i,2,1,'#ddd6c6');R(c,cx-8+i,cy-5+i,2,1,'#b8b1a1')}
  R(c,cx+3,cy+4,1,4,'#2a1a2a');R(c,cx+5,cy+4,1,4,'#2a1a2a');R(c,cx+2,cy+6,5,1,'#2a1a2a');R(c,cx-6,cy+6,2,3,'#7a1414');
  R(c,cx-14,cy-8,4,2,'#d8d2b8');R(c,cx-16,cy-1,5,2,'#d8d2b8');R(c,cx-14,cy+6,4,2,'#d8d2b8');
  disc(c,cx+3,cy-11,5,sk[1]);disc(c,cx+3,cy+11,5,sk[1]);
  R(c,cx+3,cy-15,AL[0],6,sk[0]);R(c,cx+3,cy-15,AL[0],1,sk[2]);disc(c,cx+3+AL[0],cy-12,4,sk[1]);disc(c,cx+3+AL[0],cy-12,3,sk[0]);
  R(c,cx+3,cy+9,AL[1],6,sk[0]);R(c,cx+3,cy+9,AL[1],1,sk[2]);disc(c,cx+3+AL[1],cy+12,4,sk[1]);disc(c,cx+3+AL[1],cy+12,3,sk[0]);
  disc(c,cx+8,cy,5,sk[1]);disc(c,cx+8,cy-1,4,sk[0]);R(c,cx+7,cy-4,3,1,sk[2]);
  R(c,cx+11,cy-2,2,1,'#7dff4a');R(c,cx+11,cy+1,2,1,'#7dff4a');R(c,cx+12,cy,1,2,'#2a0a0a');
  return outline(cn,'#08060a');
}
const WPAL=[
  {sk:['#6c9a5e','#4f7647','#8bbd78'],sh:['#5b4a7a','#463a60','#7a66a0'],hair:'#2a2118',eye:'#e8e04a'},
  {sk:['#7aa264','#58794a','#9ac680'],sh:['#7a5a3a','#5c4329','#9a7650'],hair:'#3a2a14',eye:'#ffcc33'},
  {sk:['#6a9575','#4a6f58','#88b595'],sh:['#4a6a82','#385468','#6a90ab'],hair:'#14181a',eye:'#e8e04a'}
];
const RPAL=[
  {sk:['#b6bc8b','#8f9468','#d2d8aa'],sh:['#a85f2c','#84481f','#c97f46'],hair:'#2a2020',eye:'#ff3030'},
  {sk:['#c3b89a','#9a9078','#ddd3b6'],sh:['#5a5f66','#44484e','#7a8088'],hair:'#1c1c1c',eye:'#ff3a2a'}
];
const GPAL={sk:['#d9bd4a','#a98a28','#f5e48c'],sh:['#7a5a1a','#5a4210','#a67f2a'],hair:'#3a2a08',eye:'#fff0a0'};
function buildSprites(){
  for(const w of ORDER){S.pl[w]=[mkPlayer(0,w),mkPlayer(1,w)];
    const ic=mkc(30,10),c=ic.getContext('2d');gunPx(c,w,5,5);S.icon[w]=outline(ic,'#050605')}
  WPAL.forEach((p,i)=>{S.z['w'+i]=[0,1,2,3].map(f=>mkWalker(p,f))});
  RPAL.forEach((p,i)=>{S.z['r'+i]=[0,1,2,3].map(f=>mkRunner(p,f))});
  S.z.b=[0,1,2,3].map(f=>mkBrute(f));
  S.z.g=[0,1,2,3].map(f=>mkWalker(GPAL,f));
  for(const k in S.z){const s=S.z[k][1],d=tinted(s,'rgba(40,0,0,.5)'),w=tinted(s,'#ffffff');S.dead[k]=d;S.white[k]=S.z[k].map(f=>tinted(f,'#ffffff'))}
  /* pickups */
  let c;
  c=(S.pk.med=mkc(18,16)).getContext('2d');R(c,2,3,14,11,'#e6eaec');R(c,2,3,14,1,'#ffffff');R(c,2,13,14,1,'#aeb6ba');R(c,6,1,6,2,'#8b9498');R(c,7,5,4,8,'#d62828');R(c,5,7,8,4,'#d62828');R(c,7,5,4,1,'#ff6a5a');outline(S.pk.med,'#070808');
  c=(S.pk.smg=mkc(18,16)).getContext('2d');R(c,1,3,16,11,'#51623a');R(c,1,3,16,1,'#6e8450');R(c,1,13,16,1,'#36442a');R(c,2,5,14,2,'#d7b53a');for(let i=0;i<5;i++){R(c,3+i*3,8,2,4,'#d7b53a');R(c,3+i*3,8,2,1,'#fff0a0')}R(c,6,1,6,2,'#2d3820');outline(S.pk.smg,'#070808');
  c=(S.pk.shot=mkc(18,16)).getContext('2d');R(c,1,3,16,11,'#8a2a22');R(c,1,3,16,1,'#b04136');R(c,1,13,16,1,'#5a1a14');for(let i=0;i<4;i++){R(c,3+i*4,5,3,7,'#c44a30');R(c,3+i*4,10,3,2,'#d9b13f')}R(c,6,1,6,2,'#4a1410');outline(S.pk.shot,'#070808');
}

/* ---------- world ---------- */
const MAPS=[
 {n:'HOSPITAL',f:['#3b4842','#35413c'],gl:'#252e2a',w:['#2c4a3f','#335447','#233a31','#4f7a69','#15221c','#3a5a4c'],pil:'#1c2b25',br:['#222c28','#161e1b'],glass:'#16264a',curt:['#2c5aa8','#1e4084','#4a80d0','#1c3a70'],paint:1,lamp:[255,206,120],st:'100,14,14',k:[9,6,5,3,4]},
 {n:'WAREHOUSE',f:['#575650','#4f4e48'],gl:'#2e2d28',w:['#6a4a30','#7a5636','#523a26','#946a44','#2a1c10','#a67a50'],pil:'#33261a',br:['#4a3426','#2a1c12'],glass:'#5a3a1a',curt:['#8a5a1a','#6a4010','#b07a2a','#4a2c08'],paint:0,lamp:[255,170,70],st:'90,50,10',k:[18,9,0,2,3]},
 {n:'SEWERS',f:['#2c3a38','#27332f'],gl:'#18221f',w:['#2a3a33','#30443a','#1e2d27','#4a6a58','#101a15','#3a5a48'],pil:'#16221c',br:['#1e2a25','#111a16'],glass:'#0e2a1c',curt:['#1a4a2a','#103a1e','#2a7a44','#0a2a14'],paint:0,lamp:[140,255,120],st:'30,110,30',k:[6,18,0,0,0]},
 {n:'ICE STATION',f:['#8aa0b0','#7e94a4'],gl:'#5a6e7c',w:['#46607a','#506c88','#384e66','#7a9ab8','#1e2c3c','#6a8aa8'],pil:'#2a3c50',br:['#3a4e62','#243242'],glass:'#9ac0e0',curt:['#5a7a9a','#44627e','#7a9ab8','#324a64'],paint:0,lamp:[190,225,255],st:'60,90,150',k:[10,8,3,4,4]}
];
let MI=0;try{MI=+localStorage.getItem('dl-map')||0;if(MI>=MAPS.length)MI=0}catch(e){}
let rects=[],lamps=[],fc,fx,bl,bx,oc,ox;
const KINDS=[{k:'crate',s:[[64,64],[64,64],[96,64],[64,96],[96,96]],n:9},{k:'barrel',s:[[36,36]],n:6},{k:'bed',s:[[72,128],[128,72]],n:5},{k:'table',s:[[128,64],[64,128]],n:3},{k:'locker',s:[[56,72]],n:4,wall:1}];
function fits(x,y,w,h,m){
  if(x<WL+10||y<WT+(m>10?10:0)||x+w>WW-WL-10||y+h>WH-WB-10)return false;
  if(Math.abs(x+w/2-WW/2)<w/2+190&&Math.abs(y+h/2-WH/2)<h/2+170)return false;
  for(const r of rects)if(x<r.x+r.w+m&&x+w+m>r.x&&y<r.y+r.h+m&&y+h+m>r.y)return false;
  return true;
}
function placeObstacles(){
  rects=[];
  for(const [ki,K] of KINDS.entries()){
    for(let n=0,t=0;n<MAPS[MI].k[ki]&&t<600;t++){
      const s=K.s[(rn()*K.s.length)|0],w=s[0],h=s[1];
      const x=Math.round(rnd(WL+20,WW-WL-20-w)/2)*2,y=K.wall?WT:Math.round(rnd(WT+30,WH-WB-30-h)/2)*2;
      if(!fits(x,y,w,h,K.k==='barrel'?6:56))continue;
      rects.push({x,y,w,h,k:K.k,v:(rn()*3)|0,vert:h>w});n++;
      if(K.k==='barrel'){for(const d of [[40,0],[0,40],[-40,0],[40,40]]){if(rn()<.55&&fits(x+d[0],y+d[1],w,h,2))rects.push({x:x+d[0],y:y+d[1],w,h,k:'barrel',v:(rn()*3)|0,vert:0})}}
    }
  }
}
function paintFloor(f){const m=MAPS[MI];
  for(let ty=0;ty<FH;ty+=16)for(let tx=0;tx<FW;tx+=16){
    R(f,tx,ty,16,16,((tx+ty)>>4)&1?m.f[0]:m.f[1]);
    if(rn()<.4){f.fillStyle='rgba(0,0,0,'+(rn()*.16)+')';f.fillRect(tx,ty,16,16)}
    if(rn()<.08){f.fillStyle='rgba(190,210,200,.06)';f.fillRect(tx,ty,16,16)}
    R(f,tx,ty,16,1,m.gl);R(f,tx,ty,1,16,m.gl);R(f,tx+1,ty+1,15,1,'rgba(255,255,255,.045)');
  }
  for(let i=0;i<5200;i++){f.fillStyle=rn()<.5?'rgba(0,0,0,.2)':'rgba(255,255,255,.05)';f.fillRect((rn()*FW)|0,(rn()*FH)|0,1,1)}
  for(let i=0;i<90;i++)ell(f,(rn()*FW)|0,(rn()*FH)|0,6+(rn()*16|0),4+(rn()*10|0),'rgba(8,12,10,.14)');
  f.fillStyle='#1b221f';
  for(let i=0;i<40;i++){let x=rn()*FW,y=rn()*FH,a=rn()*6.28;for(let s=0,n=14+rn()*40;s<n;s++){a+=rnd(-.5,.5);x+=Math.cos(a);y+=Math.sin(a);f.fillRect(x|0,y|0,1,1)}}
  for(let i=0;i<34;i++){const x=(rn()*FW)|0,y=(rn()*FH)|0,r=3+(rn()*10|0);ell(f,x,y,r,Math.max(2,r*.7|0),'rgba('+m.st+',.6)');ell(f,x,y,r-2,Math.max(1,(r*.7|0)-2),'rgba('+m.st+',.7)');for(let k=0;k<8;k++)R(f,x+rnd(-r*2,r*2),y+rnd(-r*2,r*2),1+(rn()*2|0),1,'rgba('+m.st+',.6)');if(rn()<.5){let dx=rnd(-1,1),dy=rnd(-1,1),px=x,py=y;for(let s=0;s<20;s++){px+=dx;py+=dy;R(f,px,py,2,1,'rgba(80,10,10,.55)')}}}
  for(let i=0;i<80;i++){const x=(rn()*FW)|0,y=(rn()*FH)|0;R(f,x,y,3,2,'rgba(190,188,170,.75)');R(f,x,y,3,1,'rgba(230,228,210,.6)')}
  for(let i=0;i<6;i++){const hz=rn()<.5,p=rnd(60,hz?FH-80:FW-80),q=rnd(60,hz?FW-80:FH-80);for(let s=0;s<40;s++){if(hz)R(f,q+s*10,p,6,1,'rgba(180,150,40,.5)');else R(f,p,q+s*10,1,6,'rgba(180,150,40,.5)')}}
  for(let i=0;i<7;i++){const x=(rn()*(FW-80)+40)|0,y=(rn()*(FH-120)+60)|0;R(f,x,y,10,10,'#1a201e');R(f,x+1,y+1,8,8,'#0d1110');for(let k=2;k<9;k+=2){R(f,x+k,y+1,1,8,'#2a312e')}}
  for(let i=0;i<30;i++){const x=(rn()*FW)|0,y=(rn()*FH)|0;R(f,x,y,2,2,'#6a6a60');R(f,x+1,y,1,1,'#8a8a7e')}
}
function paintWalls(f){
  lamps=[];const m=MAPS[MI];
  /* top wall */
  R(f,0,0,FW,47,m.w[0]);R(f,0,0,FW,16,m.w[1]);
  for(let x=0;x<FW;x+=6){R(f,x,16,1,31,'rgba(0,0,0,.06)')}
  R(f,0,30,FW,17,m.w[2]);R(f,0,30,FW,1,m.w[3]);R(f,0,44,FW,3,m.w[4]);R(f,0,43,FW,1,m.w[5]);
  for(let i=0;i<6;i++){
    const px=40+i*150;
    R(f,px,0,10,47,m.pil);R(f,px,0,1,47,'#2f4a3f');R(f,px+9,0,1,47,'#111a16');R(f,px-2,40,14,5,'#14201a');
    const cx=px+10+70-22;
    if(i%2===0){ /* window with curtains */
      R(f,cx,6,44,28,'#101a16');R(f,cx+2,8,40,24,m.glass);
      for(let y=8;y<32;y+=2)R(f,cx+2,y,40,1,'rgba(40,70,140,'+(.5-(y-8)/60)+')');
      disc(f,cx+30,14,3,'#e8e6c8');R(f,cx+2,19,40,1,'#101a16');R(f,cx+21,8,2,24,'#101a16');
      R(f,cx-8,4,60,3,'#2a2a2a');
      for(const s of [-1,1]){const x0=s<0?cx-8:cx+36;R(f,x0,6,16,32,m.curt[0]);for(let k=1;k<16;k+=4){R(f,x0+k,6,1,32,m.curt[1]);R(f,x0+k+2,6,1,32,m.curt[2])}R(f,x0,36,16,2,m.curt[3])}
    }else if(!m.paint){ /* hazard sign */
      R(f,cx+2,7,40,26,'#1a1a1a');for(let k=0;k<36;k+=8)R(f,cx+4+k,9,4,22,'#d9b02a');R(f,cx+2,7,40,1,'#555');
    }else{ /* framed painting */
      R(f,cx+2,7,40,26,'#8a6a22');R(f,cx+3,8,38,24,'#c79a38');R(f,cx+5,10,34,20,'#e0b46a');
      ell(f,cx+14,30,14,8,'#6a4a2a');ell(f,cx+32,31,12,7,'#4a3220');disc(f,cx+30,16,3,'#fff0b0');R(f,cx+5,10,34,1,'#f0cc88');
    }
    /* sconce */
    R(f,px+3,10,4,7,'#7a6428');R(f,px+2,12,6,4,'#d9b24a');R(f,px+4,12,2,3,'#fff4b8');
    lamps.push({x:(px+5)*2,y:72,r:300,a:.95,s:rn()*9,col:m.lamp,br:i===2||i===5&&rn()<.7});
  }
  /* side + bottom walls */
  const brick=(x,y,w,h)=>{R(f,x,y,w,h,m.br[0]);for(let yy=y;yy<y+h;yy+=4){R(f,x,yy,w,1,m.br[1]);for(let xx=x+((yy>>2)&1)*4;xx<x+w;xx+=8)R(f,xx,yy,1,4,m.br[1])}};
  brick(0,47,16,FH-47);brick(FW-16,47,16,FH-47);brick(0,FH-16,FW,16);
  R(f,16,47,2,FH-63,'#0e1411');R(f,FW-18,47,2,FH-63,'#0e1411');R(f,16,FH-18,FW-32,2,'#0e1411');
  R(f,0,47,1,FH-47,'#33433c');R(f,FW-1,47,1,FH-47,'#33433c');
  /* ceiling lamps */
  const L=[[420,420],[900,380],[1380,440],[300,820],[780,760],[1240,830],[1560,780],[560,1130],[1100,1140]];
  L.forEach((p,i)=>lamps.push({x:p[0],y:p[1],r:250,a:.9,s:rn()*9,col:m.lamp,br:i===1||i===6||i===7}));
  lamps.push({x:150,y:1040,r:210,a:.65,s:1,col:[255,40,30],red:1});lamps.push({x:1650,y:330,r:210,a:.65,s:2,col:[255,40,30],red:1});
}
function paintObstacles(c,f){
  for(const o of rects){f.fillStyle='rgba(0,0,0,.4)';f.fillRect(o.x/2+3,o.y/2+4,o.w/2,o.h/2+2)}
  for(const o of rects){
    const x=o.x/2,y=o.y/2,w=o.w/2,h=o.h/2;
    if(o.k==='crate'){
      const cl=[['#7a4e26','#5e3a1c','#946130','#b07a3f'],['#6d5233','#523c24','#85673f','#a07f52'],['#4f5c3e','#3a452d','#66764f','#83966a']][o.v];
      R(c,x,y,w,h,cl[0]);for(let i=8;i<h;i+=8)R(c,x,y+i,w,1,cl[1]);
      R(c,x,y,w,3,cl[2]);R(c,x,y+h-3,w,3,cl[2]);R(c,x,y,3,h,cl[2]);R(c,x+w-3,y,3,h,cl[2]);
      for(let i=0;i<w-6;i++)R(c,x+3+i,y+3+Math.floor(i*(h-6)/(w-6)),2,2,cl[1]);
      R(c,x,y,w,1,cl[3]);R(c,x+1,y+1,1,1,'#d8d2b8');R(c,x+w-2,y+1,1,1,'#d8d2b8');R(c,x+1,y+h-2,1,1,'#d8d2b8');R(c,x+w-2,y+h-2,1,1,'#d8d2b8');
      if(o.v===2){R(c,x+w/2-5,y+h/2-1,10,1,'#d9d2a0');R(c,x+w/2-5,y+h/2+2,6,1,'#d9d2a0')}
      R(c,x,y+h,w,3,'#26180c');
    }else if(o.k==='barrel'){
      const cx=x+9,cy=y+9,bc=[['#3f7a4a','#2d5a36','#68b078'],['#8a4524','#64301a','#b8683c'],['#2f55a0','#223e78','#5a84d0']][o.v];
      disc(c,cx,cy+2,9,'#14100c');disc(c,cx,cy,9,'#5a6068');disc(c,cx,cy,7,bc[0]);disc(c,cx,cy,5,bc[1]);disc(c,cx,cy,4,bc[0]);R(c,cx-6,cy-6,3,1,'#ffffff88');R(c,cx-1,cy-1,2,2,'#14100c');
      if(o.v===0){R(c,cx+3,cy+2,3,1,'#d9c030');R(c,cx+4,cy+3,1,1,'#d9c030')}
    }else if(o.k==='bed'){
      R(c,x,y,w,h,'#9aa4a8');R(c,x+1,y+1,w-2,h-2,'#cfd7da');
      if(!o.vert){R(c,x+4,y+4,13,h-8,'#f0f3f5');R(c,x+4,y+h-6,13,2,'#c4ccd0');R(c,x+22,y+2,w-24,h-4,'#3f6aa0');for(let i=26;i<w-4;i+=6)R(c,x+i,y+2,1,h-4,'#5a88c4');R(c,x+22,y+2,w-24,1,'#6f9cd4');
        R(c,x+w-12,y+6,6,5,'#7a1414');R(c,x+w-20,y+12,4,3,'#6a1010');R(c,x+30,y+h-8,3,3,'#7a1414')}
      else{R(c,x+4,y+4,w-8,13,'#f0f3f5');R(c,x+4,y+16,w-8,2,'#c4ccd0');R(c,x+2,y+22,w-4,h-24,'#3f6aa0');for(let i=26;i<h-4;i+=6)R(c,x+2,y+i,w-4,1,'#5a88c4');R(c,x+2,y+22,1,h-24,'#6f9cd4');
        R(c,x+6,y+h-14,6,5,'#7a1414');R(c,x+w-14,y+h-24,4,3,'#6a1010');R(c,x+w-12,y+30,3,3,'#7a1414')}
      R(c,x,y,w,1,'#e8eef0');R(c,x,y+h,w,3,'#3a4246');
    }else if(o.k==='table'){
      R(c,x,y,w,h,'#5e686e');R(c,x+2,y+2,w-4,h-4,'#9aa5aa');R(c,x+2,y+2,w-4,1,'#cdd6da');
      for(let i=0;i<6;i++)R(c,x+6+i*(o.vert?2:7),y+6+i*(o.vert?9:2),(o.vert?7:5),2,'#d4dadc');
      R(c,x+w/2-1,y+h/2-3,4,6,'#7a1414');R(c,x+w/2+3,y+h/2,3,3,'#6a1010');
      R(c,x+w-12,y+4,8,6,'#e6eaec');R(c,x+w-9,y+5,2,4,'#d62828');R(c,x+w-11,y+6,6,2,'#d62828');
      R(c,x,y+h,w,3,'#30383c');
    }else{
      R(c,x,y,w,h,'#4b5d69');R(c,x,y,w,1,'#7a919f');
      for(let i=0;i<w;i+=14){R(c,x+i,y,1,h,'#2a3842');for(let v=0;v<3;v++)R(c,x+i+3,y+5+v*3,8,1,'#1d2a32');R(c,x+i+10,y+h/2,1,3,'#c9a84a')}
      for(let i=0;i<5;i++)R(c,x+((rn()*(w-4))|0),y+((rn()*(h-4))|0),3,2,'#7a4a2a');
      R(c,x,y+h,w,3,'#222e35');
    }
  }
}
function genWorld(){
  placeObstacles();
  fc=mkc(FW,FH);fx=fc.getContext('2d');bl=mkc(FW,FH);bx=bl.getContext('2d');oc=mkc(FW,FH);ox=oc.getContext('2d');
  paintFloor(fx);paintObstacles(ox,fx);paintWalls(fx);
}
function pushOut(o,r){
  for(const q of rects){
    const cx=clamp(o.x,q.x,q.x+q.w),cy=clamp(o.y,q.y,q.y+q.h),dx=o.x-cx,dy=o.y-cy,d2=dx*dx+dy*dy;
    if(d2<r*r){if(d2>1e-4){const d=Math.sqrt(d2);o.x+=dx/d*(r-d);o.y+=dy/d*(r-d)}else o.y-=r}
  }
  o.x=clamp(o.x,r+WL,WW-r-WL);o.y=clamp(o.y,r+WT,WH-r-WB);
}
const inRect=(x,y)=>{for(const q of rects)if(x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h)return true;return false};
function stamp(x,y,s,col){if(inRect(x,y))return;bx.fillStyle=col;bx.fillRect(Math.floor(x/2),Math.floor(y/2),s,s)}


/* ---------- extra sprites: coins, UI icons, turret, new pickups ---------- */
function pix(rows,pal){
  const w=Math.max(...rows.map(r=>r.length)),h=rows.length,cn=mkc(w+2,h+2),c=cn.getContext('2d');
  rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const ch=r[x];if(ch!=='.'&&pal[ch])R(c,x+1,y+1,1,1,pal[ch])}});
  return outline(cn,'#050605');
}
function mkCoin(p,r,f){
  const sz=r*2+3,cn=mkc(sz,sz),c=cn.getContext('2d'),m=r+1,rx=[r,Math.max(2,Math.round(r*.6)),1,Math.max(2,Math.round(r*.6))][f];
  ell(c,m,m,rx,r,p[1]);
  if(rx>1){ell(c,m,m,rx-1,r-1,p[0]);R(c,m-rx+1,m-r+2,1,2,p[2]);if(rx>=3){R(c,m,m-r+2,1,r*2-3,p[1]);R(c,m-1,m-1,3,3,p[0]);R(c,m-1,m-1,1,1,p[2])}}
  else R(c,m,m-r+1,1,r*2-1,p[2]);
  return outline(cn,'#0a0704');
}
function mkTurret(){
  const cn=mkc(36,26),c=cn.getContext('2d'),cx=12,cy=13;cn.cx=cx;cn.cy=cy;
  disc(c,cx,cy,10,'#1c2024');disc(c,cx,cy,9,'#4a525c');disc(c,cx,cy,7,'#363c44');disc(c,cx-1,cy-1,5,'#5c6670');
  R(c,cx+2,cy-3,17,6,'#1c1f24');R(c,cx+2,cy-3,17,2,'#59626d');R(c,cx+17,cy-4,3,8,'#2a2e34');R(c,cx+19,cy-2,1,4,'#07080a');
  R(c,cx-6,cy-1,3,3,'#ff3a2a');R(c,cx-6,cy-1,1,1,'#ffb0a0');
  return outline(cn,'#07090a');
}
function buildSprites2(){
  const CP={b:['#c47a30','#8a531c','#f0b060'],s:['#cdd5db','#8a949c','#f6fbff'],g:['#f6c935','#b8860b','#fff3a8']};
  S.coin={b:[0,1,2,3].map(f=>mkCoin(CP.b,4,f)),s:[0,1,2,3].map(f=>mkCoin(CP.s,4,f)),g:[0,1,2,3].map(f=>mkCoin(CP.g,5,f))};
  S.turret=mkTurret();
  const U=S.ui={};
  U.heart=pix(['..RRR..RRR..','.RWWRR.RRRR.','RWWRRRRRRRRD','RWRRRRRRRRRD','RRRRRRRRRRRD','.RRRRRRRRRD.','..RRRRRRRD..','...RRRRRD...','....RRRD....','.....RD.....'],{R:'#e03a3a',W:'#ff9a8a',D:'#8a1414'});
  U.boot=pix(['..BBBBB.....','..BHHHB.....','..BHHBB.....','..BBBBB.....','..BBBBB.....','..BBBBBBB...','..BBBBBBBBB.','.BBBBBBBBBBB','.BHHHHHHHHHB','.DDDDDDDDDDD'],{B:'#a8703a',H:'#d09a5a',D:'#3a2a1a'});
  U.bullet=pix(['...OO...','..OOOO..','..OOWO..','.OOOWOO.','.OOOOOO.','.OOOOOO.','.GGGGGG.','.GWGGGG.','.GWGGGG.','.GGGGGG.','.GGGGGG.','.DDDDDD.','.DDDDDD.'],{O:'#d98a3a',W:'#ffe0a0',G:'#e0b840',D:'#8a6a1a'});
  U.bolt=pix(['......YY..','.....YYY..','....YYY...','...YYYY...','..YYYYYYY.','.....YYY..','....YYY...','...YY.....','..YY......','..Y.......'],{Y:'#ffd83a'});
  U.magnet=pix(['WW.......WW','RR.......BB','RR.......BB','RR.......BB','RRR.....BBB','.RRR...BBB.','..RRR.BBB..','...RRRBB...','....RBB....'],{W:'#e6eaec',R:'#d62828',B:'#3a6ad0'});
  U.coins=pix(['..YYYYYY..','.YHHHHHHY.','.YYYYYYYY.','..DDDDDD..','.YYYYYYYY.','.YHHHHHHY.','.YYYYYYYY.','..DDDDDD..'],{Y:'#f2c230',H:'#fff0a0',D:'#9a6a10'});
  U.plus=pix(['..GGG..','..GLG..','GGGLGGG','GLLLLLG','GGGLGGG','..GLG..','..GGG..'],{G:'#3ac85a',L:'#a8ffb8'});
  U.clover=pix(['..GG...GG..','.GLGG.GGLG.','.GGGGGGGGG.','..GGGGGGG..','...GGGGG...','.GGGGGGGGG.','.GLGG.GGLG.','..GG.S.GG..','.....S.....','....S......'],{G:'#3ac85a',L:'#a8ffb8',S:'#1e7a30'});
  U.shield=pix(['.SSSSSSSSSS.','SLLLLLMMMMMS','SLLLLLMMMMMS','SLLLLLMMMMMS','SLLLLLMMMMMS','SLLLLLMMMMMS','.SLLLMMMMMS.','.SLLLMMMMMS.','..SLLMMMMS..','...SLMMMS...','....SMMS....','.....SS.....'],{S:'#1d3a66',L:'#7ab8f8',M:'#3f78c8'});
  U.crate=pix(['DDDDDDDDDDDDD','DCCCCCCCCCCCD','DCCCYYYYYCCCD','DCCYCCCCCYCCD','DCCCCCCCCYCCD','DCCCCCYYYCCCD','DCCCCCYCCCCCD','DCCCCCCCCCCCD','DCCCCCYCCCCCD','DCCCCCCCCCCCD','DDDDDDDDDDDDD'],{D:'#4a3018',C:'#a8742e',Y:'#ffe06a'});
  U.vial=pix(['...WWW...','...GGG...','..GGGGG..','.GGLGGGG.','.GGLGGGG.','.GGGGGGG.','.GGGGGGG.','..GGGGG..'],{W:'#d8dde0',G:'#3ae0a0',L:'#b8ffe8'});
  /* pickups: armor, rifle ammo, rockets */
  let c=(S.pk.arm=mkc(18,16)).getContext('2d');c.drawImage(U.shield,2,0);
  c=(S.pk.rifle=mkc(18,16)).getContext('2d');R(c,1,3,16,11,'#2f4a6e');R(c,1,3,16,1,'#4a6f9e');R(c,1,13,16,1,'#1d3050');R(c,2,5,14,2,'#7ab8f8');for(let i=0;i<5;i++){R(c,3+i*3,8,2,4,'#e0e6ea');R(c,3+i*3,8,2,1,'#ffffff')}R(c,6,1,6,2,'#1d2e48');outline(S.pk.rifle,'#070808');
  c=(S.pk.rocket=mkc(18,16)).getContext('2d');R(c,1,3,16,11,'#5a4a22');R(c,1,3,16,1,'#8a7438');R(c,1,13,16,1,'#3a2e14');for(let i=0;i<3;i++){R(c,3+i*5,5,3,7,'#c8602a');R(c,3+i*5,5,3,2,'#ff9a50')}R(c,6,1,6,2,'#3a2e14');outline(S.pk.rocket,'#070808');
}

/* ---------- state ---------- */
const WEAP={
  pistol:{name:'PISTOL',rate:.3,pel:1,spr:.03,speed:850,life:.7,dmg:1.4,snd:'shot',tip:36},
  smg:{name:'SMG',rate:.085,pel:1,spr:.13,speed:900,life:.65,dmg:1,snd:'shot',tip:48},
  shotgun:{name:'SHOTGUN',rate:.8,pel:7,spr:.4,speed:820,life:.38,dmg:1.2,snd:'shotgun',tip:58},
  rifle:{name:'RIFLE',rate:.17,pel:1,spr:.025,speed:1300,life:.75,dmg:2.3,pierce:2,snd:'rifle',tip:58},
  launcher:{name:'LAUNCHER',rate:1.05,pel:1,spr:.015,speed:560,life:1.15,dmg:0,ex:1,rad:100,exd:7,snd:'launch',tip:54}
};
const ORDER=['pistol','smg','shotgun','rifle','launcher'];
const MAXAM={smg:300,shotgun:60,rifle:150,launcher:20};
const PACK={smg:60,shotgun:14,rifle:45,launcher:6};
const TYPES={
  walker:{hp:3,sp:62,r:14,dmg:10,score:10,coin:[2,4]},
  runner:{hp:2,sp:128,r:12,dmg:8,score:15,coin:[4,6]},
  brute:{hp:11,sp:48,r:23,dmg:22,score:50,coin:[20,30]},
  looter:{hp:6,sp:98,r:14,dmg:6,score:40,coin:[45,70]}
};
let mode='menu',P,Z=[],B=[],PK=[],PT=[],C=[],FT=[],FL=[],TR=[],wave=0,toSpawn=0,spawnT=0,waveBanner=0,score=0,kills=0,best=0,shake=0,hurtFl=0,overT=0,T=0;
let combo=0,comboT=0,clr=0,clrT=0,clrInfo={b:0,fl:0},dispCoins=0,coinPulse=0,coinSndT=0,chain=0,chainT=0,cft=null,cftV=0,bank=0,bankGain=0,bankBack='menu',looterSeen=false;
const META={start:0,hp:0,scav:0,luck:0,kev:0,arm:0,bounty:0,heir:0};
try{best=+localStorage.getItem('dl-best')||0;bank=+localStorage.getItem('dl-bank')||0;const m=JSON.parse(localStorage.getItem('dl-meta')||'{}');for(const k in META)META[k]=m[k]|0}catch(e){}
function saveBank(){try{localStorage.setItem('dl-bank',String(bank));localStorage.setItem('dl-meta',JSON.stringify(META))}catch(e){}}
const cam={x:0,y:0};
function newPlayer(){return{x:WW/2,y:WH/2,r:14,hp:100,max:100,armor:0,ang:0,w:'pistol',have:{pistol:1},ammo:{smg:0,shotgun:0,rifle:0,launcher:0},cd:0,flash:0,ph:0,mv:0,coins:0,earned:0,turrets:0,adr:0,hitWave:false,up:{hp:0,spd:0,dmg:0,rate:0,mag:0,coin:0,regen:0,luck:0}}}
const coinMul=()=>1+.15*P.up.coin+.1*META.scav;
const dmgMul=()=>1+.12*P.up.dmg;
const rateMul=()=>1+.08*P.up.rate+(P.adr>0?.4:0);
const spdMul=()=>1+.06*P.up.spd+(P.adr>0?.3:0);
function addAmmo(w,n){P.ammo[w]=Math.min(MAXAM[w],P.ammo[w]+n)}
function applyMeta(){
  P.coins=META.start*30;P.max=100+META.hp*10;P.hp=P.max;P.armor=META.kev*15;
  if(META.arm>=1){P.have.smg=1;P.ammo.smg=60}
  if(META.arm>=2){P.have.shotgun=1;P.ammo.shotgun=14}
}
function reset(){
  genWorld();P=newPlayer();applyMeta();Z=[];B=[];PK=[];PT=[];C=[];FT=[];FL=[];TR=[];
  revived=false;wave=0;score=0;kills=0;shake=0;hurtFl=0;combo=0;comboT=0;clr=0;cft=null;dispCoins=P.coins;looterSeen=false;startWave();
  cam.x=clamp(P.x-W/2,0,WW-W);cam.y=clamp(P.y-H/2,0,WH-H);
}
function startWave(){wave++;toSpawn=5+wave*4;spawnT=0;waveBanner=2.4;clr=0;P.hitWave=false;if(wave>1){P.hp=Math.min(P.max,P.hp+25);snd.wave()}}
function mkZ(t,x,y){
  const ty=TYPES[t],sc=1+wave*.015,key=t==='walker'?'w'+((rn()*3)|0):t==='runner'?'r'+((rn()*2)|0):t==='looter'?'g':'b';
  return{t,key,x,y,r:ty.r,hp:ty.hp+(t==='brute'?wave*.5:t==='looter'?wave*.4:0),sp:ty.sp*rnd(.9,1.1)*Math.min(1.25,sc),cd:0,ph:rn()*4,kx:0,ky:0,hit:0,a:0,age:0};
}
function spawnZ(){
  for(let i=0;i<20;i++){
    const a=rn()*6.283,d=rnd(520,760),x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
    if(x<WL+30||y<WT+30||x>WW-WL-30||y>WH-WB-30||inRect(x,y))continue;
    let t='walker';const q=rn();
    if(wave>=2&&rn()<.05+Math.min(.05,wave*.004))t='looter';
    else if(wave>=3&&q<Math.min(.25,.04*wave))t='brute';else if(wave>=2&&q<.2+wave*.03)t='runner';
    const z=mkZ(t,x,y);z.a=Math.atan2(P.y-y,P.x-x);Z.push(z);
    if(t==='looter'&&!looterSeen){looterSeen=true;ft(P.x,P.y-50,'GOLDEN LOOTER! CATCH IT!','#ffe066',12)}
    return;
  }
}
function drop(x,y,forced){
  if(!forced&&rn()>.16+.03*P.up.luck+.02*META.luck)return;
  const tb=[['med',30],['arm',12],['smg',20],['shot',20]];if(P.have.rifle)tb.push(['rifle',18]);if(P.have.launcher)tb.push(['rocket',12]);
  let s=0;for(const t of tb)s+=t[1];let r=rn()*s,k='med';for(const t of tb){if((r-=t[1])<0){k=t[0];break}}
  PK.push({k,x,y,t:0});
}
function spawnCoins(x,y,tot){
  while(tot>0){
    const v=tot>=25?25:tot>=5?5:1;tot-=v;const a=rn()*6.283,s=rnd(50,170);
    C.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,z:6,vz:rnd(150,260),v,age:0,fr:rn()*4});
  }
}
function ft(x,y,s,c,sz){const f={x,y,s,c,sz:sz||12,l:1.1,m:1.1};FT.push(f);return f}
function blood(x,y,n,s,dir){for(let i=0;i<n;i++){const a=dir!==undefined?dir+rnd(-.7,.7):rn()*6.283,v=rnd(40,s||220);PT.push({k:'b',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.25,.7),m:.7,c:rn()<.7?'#8a1212':'#b31a1a',s:2+((rn()*2)|0)*2})}}
function corpse(z){
  const px=Math.round(z.x/2),py=Math.round(z.y/2),r=Math.round(z.r/2);
  ell(bx,px,py,r+3,r+1,'rgba(100,12,12,.75)');ell(bx,px,py,r,Math.max(2,r-2),'rgba(70,6,6,.8)');
  const d=S.dead[z.key];bx.save();bx.translate(px,py);bx.rotate(z.a+rnd(-.6,.6));bx.drawImage(d,-d.cx,-d.cy);bx.restore();
  for(let i=0;i<16;i++){const a=rn()*6.28,dd=rnd(r,r*3);R(bx,px+Math.cos(a)*dd,py+Math.sin(a)*dd,1+(rn()*2|0),1+(rn()*2|0),rn()<.5?'rgba(130,16,16,.8)':'rgba(80,8,8,.8)')}
}
function hurt(d){
  if(P.inv>0)return;
  P.hitWave=true;hurtFl=.3;shake=Math.max(shake,8);
  if(P.armor>0){const a=Math.min(P.armor,d);P.armor-=a;d-=a}
  if(d>0){P.hp-=d;snd.hurt()}else snd.clink();
  blood(P.x,P.y,8,180);
  if(INF&&P.hp<1)P.hp=1;
}
function explode(x,y,rad,dmg){
  snd.boom();shake=Math.max(shake,12);FL.push({x,y,r:rad*2.4,l:.4,m:.4});
  for(const z of Z){
    const dx=z.x-x,dy=z.y-y,d=Math.hypot(dx,dy);
    if(d<rad+z.r){const f=1-Math.min(1,d/(rad+z.r))*.55,a=Math.atan2(dy,dx),kb=(z.t==='brute'?170:430)*f;z.hp-=dmg*f;z.hit=.12;z.kx+=Math.cos(a)*kb;z.ky+=Math.sin(a)*kb;blood(z.x,z.y,6,200,a)}
  }
  for(let i=0;i<30;i++){const a=rn()*6.28,v=rnd(60,360);PT.push({k:'sp',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.2,.6),m:.6,c:rn()<.5?'#ffb030':'#ff6a20',s:2})}
  for(let i=0;i<10;i++){const a=rn()*6.28,v=rnd(20,120);PT.push({k:'sm',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.6,1.2),m:1.2,s:2})}
  const px=Math.round(x/2),py=Math.round(y/2),r=Math.round(rad/2);ell(bx,px,py,r*.7,r*.55,'rgba(10,8,6,.5)');ell(bx,px,py,r*.4,r*.3,'rgba(6,4,3,.6)');
}
function beginClear(){
  clr=1;clrT=2.1;
  const b=Math.round((20+wave*10)*(1+.2*META.bounty)),fl=P.hitWave?0:Math.round(b*.5);
  clrInfo={b,fl};P.coins+=b+fl;P.earned+=b+fl;coinPulse=1;snd.clear();
}
function openShop(){
  showAd();mode='shop';shopT=0;shopTab=0;shake=0;hurtFl=0;quote=QUOTES[(rn()*QUOTES.length)|0];adUsed=false;adUsed2=false;adUsed3=false;flashT=0;toastT=0;mouse.down=false;
  for(const k in keys)keys[k]=0;msg('gameplay_stopped');
}
function closeShop(){mode='play';mouse.down=false;startWave();msg('gameplay_started')}
function deployTurret(){
  if(mode!=='play'||P.turrets<=0||TR.length>=2)return;
  P.turrets--;const t={x:P.x+Math.cos(P.ang)*64,y:P.y+Math.sin(P.ang)*64,r:11,ang:P.ang,cd:.3,life:26,tur:1};pushOut(t,12);TR.push(t);
  snd.pick();FL.push({x:t.x,y:t.y,r:80,l:.25,m:.25});
}

/* ---------- input ---------- */
const keys={};let mouse={x:W/2,y:H/2,down:false,seen:false};
const touches=new Map(),stickL={on:false,x:0,y:0,dx:0,dy:0},stickR={on:false,x:0,y:0,dx:0,dy:0};let touchMode=false;
addEventListener('keydown',e=>{
  const c=e.code;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(c))e.preventDefault();/* Tab is reserved by the portal and no longer triggers INF */
  keys[c]=1;audio();
  if(c==='KeyI'){infOn();return}
  if(mode==='menu'){if(c==='Enter'||c==='Space')begin();else if(c==='KeyB')openBank('menu');else if(c==='ArrowLeft')setMap(-1);else if(c==='ArrowRight')setMap(1)}
  else if(mode==='over'&&overT>.7){if(c==='Enter'||c==='Space')begin();else if(c==='KeyB')openBank('over');else if(c==='ArrowLeft')setMap(-1);else if(c==='ArrowRight')setMap(1)}
  else if(mode==='shop')shopKey(c);
  else if(mode==='bank')bankKey(c);
  if(c==='KeyP'||c==='Escape'){if(mode==='play')mode='pause';else if(mode==='pause'&&!platPause)mode='play'}
  if(c==='KeyM')toggleMute();
  if(mode==='play'){for(let i=0;i<ORDER.length;i++)if(c==='Digit'+(i+1))sw(ORDER[i]);if(c==='KeyQ')cycle();if(c==='KeyE')deployTurret()}
});
addEventListener('keyup',e=>{keys[e.code]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;mouse.down=false;if(mode==='play'&&!INF)mode='pause'});
function toggleMute(){muted=!muted;try{localStorage.setItem('dl-mute',muted?'1':'0')}catch(e){}}
function pos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
cv.addEventListener('mousemove',e=>{if(touchMode)return;const p=pos(e);mouse.x=p.x;mouse.y=p.y;mouse.seen=true});
cv.addEventListener('mousedown',e=>{if(touchMode)return;audio();const p=pos(e);mouse.x=p.x;mouse.y=p.y;mouse.down=true;uiTap(p)});
addEventListener('mouseup',()=>{mouse.down=false});
cv.addEventListener('wheel',e=>{if(mode==='play'){e.preventDefault();cycle(e.deltaY>0?1:-1)}},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
let btns=[];
function hit(x,y,w,h,fn){btns.push({x,y,w,h,fn});return !touchMode&&mouse.seen&&mouse.x>=x&&mouse.x<=x+w&&mouse.y>=y&&mouse.y<=y+h}
function uiTap(p){
  if(p.x>W-54&&p.y<54){toggleMute();return}
  if(mode==='menu'||mode==='shop'||mode==='bank'||mode==='revive'||(mode==='over'&&overT>.7)){
    for(let i=btns.length-1;i>=0;i--){const q=btns[i];if(p.x>=q.x&&p.x<=q.x+q.w&&p.y>=q.y&&p.y<=q.y+q.h){q.fn();return}}
    return;
  }
  if(mode==='pause'){
    for(let i=btns.length-1;i>=0;i--){const q=btns[i];if(p.x>=q.x&&p.x<=q.x+q.w&&p.y>=q.y&&p.y<=q.y+q.h){q.fn();return}}
    if(!platPause)mode='play';
  }
  else if(mode==='play'&&touchMode){if(p.x>W-120&&p.x<W-60&&p.y<54)cycle();else if(p.x>W-180&&p.x<W-124&&p.y<54)mode='pause';else if(p.x>W-244&&p.x<W-184&&p.y<54)deployTurret()}
}
cv.addEventListener('touchstart',e=>{
  e.preventDefault();touchMode=true;audio();
  for(const t of e.changedTouches){
    const p=pos(t);
    if(mode!=='play'||p.y<54&&p.x>W-250){uiTap(p);continue}
    const st=p.x<W/2?stickL:stickR;
    if(!st.on){st.on=true;st.x=p.x;st.y=p.y;st.dx=0;st.dy=0;touches.set(t.identifier,st)}
  }
},{passive:false});
cv.addEventListener('touchmove',e=>{
  e.preventDefault();
  for(const t of e.changedTouches){const st=touches.get(t.identifier);if(!st)continue;const p=pos(t);let dx=p.x-st.x,dy=p.y-st.y;const d=Math.hypot(dx,dy),m=60;if(d>m){dx=dx/d*m;dy=dy/d*m}st.dx=dx/m;st.dy=dy/m}
},{passive:false});
const tend=e=>{for(const t of e.changedTouches){const st=touches.get(t.identifier);if(st){st.on=false;st.dx=st.dy=0;touches.delete(t.identifier)}}};
cv.addEventListener('touchend',tend);cv.addEventListener('touchcancel',tend);
function sw(w){if(P.have[w]&&(w==='pistol'||P.ammo[w]>0))P.w=w}
function cycle(d){d=d||1;const n=ORDER.length;let i=ORDER.indexOf(P.w);for(let k=0;k<n;k++){i=(i+d+n)%n;const w=ORDER[i];if(P.have[w]&&(w==='pistol'||P.ammo[w]>0)){P.w=w;return}}}
function begin(){showAd();reset();mode='play';mouse.down=false;audio();msg('gameplay_started')}

/* ---------- update ---------- */
function shoot(){
  const k=P.w,w=WEAP[k];
  if(k!=='pistol'){if(P.ammo[k]<=0){snd.empty();P.w='pistol';return}P.ammo[k]--}
  P.cd=w.rate/rateMul();P.flash=.07;snd[w.snd]();shake=Math.max(shake,k==='shotgun'?7:k==='launcher'?6:2.5);
  const tx=P.x+Math.cos(P.ang)*w.tip,ty=P.y+Math.sin(P.ang)*w.tip,dm=dmgMul()*(k==='pistol'?1+.1*META.heir:1);
  for(let i=0;i<w.pel;i++){const a=P.ang+rnd(-w.spr,w.spr),sp=w.speed*rnd(.92,1.08);B.push({x:tx,y:ty,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:w.life,d:w.dmg*dm,pierce:w.pierce||0,ex:w.ex?dm:0,hs:null})}
  if(k!=='launcher'){const sa=P.ang+Math.PI/2;PT.push({k:'sh',x:P.x+Math.cos(P.ang)*18,y:P.y+Math.sin(P.ang)*18,vx:Math.cos(sa)*rnd(60,130)+Math.cos(P.ang)*-20,vy:Math.sin(sa)*rnd(60,130)+Math.sin(P.ang)*-20,l:rnd(.35,.6),m:.5,c:k==='shotgun'?'#c0392b':'#d9b13f',s:2})}
  for(let i=0;i<(k==='shotgun'?4:k==='launcher'?6:1);i++)PT.push({k:'sm',x:tx,y:ty,vx:Math.cos(P.ang)*rnd(10,60)+rnd(-20,20),vy:Math.sin(P.ang)*rnd(10,60)+rnd(-20,20),l:rnd(.4,.8),m:.8,s:2});
  if(k!=='pistol'&&P.ammo[k]<=0)P.w='pistol';
}
function onKill(z){
  const ty=TYPES[z.t];score+=ty.score;kills++;combo++;comboT=2.4;
  const tot=Math.max(1,Math.round((ty.coin[0]+Math.floor(rn()*(ty.coin[1]-ty.coin[0]+1)))*coinMul()*(1+Math.min(combo,25)*.04)));
  spawnCoins(z.x,z.y,tot);
  blood(z.x,z.y,z.t==='brute'?34:18,280);corpse(z);snd.kill();drop(z.x,z.y,z.t==='brute');shake=Math.max(shake,z.t==='brute'?6:1.5);
  if(z.t==='looter'){ft(z.x,z.y-20,'LOOTER DOWN!','#ffe066',14);for(let i=0;i<24;i++){const a=rn()*6.28,v=rnd(60,240);PT.push({k:'sp',x:z.x,y:z.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.3,.7),m:.7,c:'#ffe066',s:2})}}
}
function update(dt){
  T+=dt;const up=P.up;if(P.inv>0)P.inv-=dt;if(INF&&P.hp<P.max)P.hp=Math.min(P.max,P.hp+6*dt);
  let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),my=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  if(stickL.on){mx=stickL.dx;my=stickL.dy}
  const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
  const spd=205*spdMul();
  P.x+=mx*spd*dt;P.y+=my*spd*dt;pushOut(P,P.r);P.mv=Math.min(1,ml);P.ph+=dt*ml*9;
  let fire=false;
  if(stickR.on&&Math.hypot(stickR.dx,stickR.dy)>.2){P.ang=Math.atan2(stickR.dy,stickR.dx);fire=Math.hypot(stickR.dx,stickR.dy)>.45}
  else if(!touchMode){P.ang=Math.atan2(mouse.y+cam.y-P.y,mouse.x+cam.x-P.x);fire=mouse.down||!!keys.KeyF}
  else if(ml>.2&&!stickR.on)P.ang=Math.atan2(my,mx);
  P.cd-=dt;P.flash-=dt;if(P.adr>0)P.adr-=dt;
  if(fire&&P.cd<=0)shoot();
  if(up.regen&&P.hp<P.max)P.hp=Math.min(P.max,P.hp+.7*up.regen*dt);
  comboT-=dt;if(comboT<=0)combo=0;
  coinSndT-=dt;chainT-=dt;if(chainT<=0)chain=0;coinPulse=Math.max(0,coinPulse-dt*3);
  if(toSpawn>0){spawnT-=dt;if(spawnT<=0&&Z.length<45){spawnZ();toSpawn--;spawnT=Math.max(.25,1.1-wave*.06)}}
  else if(Z.length===0){if(!clr)beginClear();else{clrT-=dt;if(clrT<=0){openShop();return}}}
  if(waveBanner>0&&toSpawn>0)waveBanner-=dt;
  /* bullets */
  for(let i=B.length-1;i>=0;i--){
    const bu=B[i];let dead=false;
    if(bu.ex&&rn()<.7)PT.push({k:'sm',x:bu.x,y:bu.y,vx:rnd(-12,12),vy:rnd(-12,12),l:rnd(.3,.6),m:.6,s:2});
    for(let s=0;s<2&&!dead;s++){
      bu.x+=bu.vx*dt/2;bu.y+=bu.vy*dt/2;
      if(inRect(bu.x,bu.y)||bu.x<WL||bu.y<WT-10||bu.x>WW-WL||bu.y>WH-WB){
        dead=true;if(bu.ex)explode(bu.x,bu.y,WEAP.launcher.rad,WEAP.launcher.exd*bu.ex);
        else for(let k=0;k<4;k++)PT.push({k:'sp',x:bu.x,y:bu.y,vx:-bu.vx*rnd(.05,.25)+rnd(-90,90),vy:-bu.vy*rnd(.05,.25)+rnd(-90,90),l:rnd(.1,.3),m:.3,c:'#ffd070',s:2});
        break;
      }
      for(const z of Z){
        if(z.hp<=0||(bu.hs&&bu.hs.has(z)))continue;
        if(Math.hypot(z.x-bu.x,z.y-bu.y)<z.r+3){
          if(bu.ex){explode(bu.x,bu.y,WEAP.launcher.rad,WEAP.launcher.exd*bu.ex);dead=true;break}
          z.hp-=bu.d;z.hit=.08;const a=Math.atan2(bu.vy,bu.vx),kb=z.t==='brute'?30:80;z.kx+=Math.cos(a)*kb;z.ky+=Math.sin(a)*kb;
          blood(bu.x,bu.y,7,220,a);stamp(bu.x+Math.cos(a)*6,bu.y+Math.sin(a)*6,2,'rgba(120,14,14,.85)');snd.hit();
          if(bu.pierce>0){bu.pierce--;(bu.hs||(bu.hs=new Set())).add(z);bu.d*=.8}else{dead=true;break}
        }
      }
    }
    bu.l-=dt;
    if(!dead&&bu.l<=0&&bu.ex){explode(bu.x,bu.y,WEAP.launcher.rad,WEAP.launcher.exd*bu.ex);dead=true}
    if(dead||bu.l<=0)B.splice(i,1);
  }
  /* sentry turrets */
  for(let i=TR.length-1;i>=0;i--){
    const t=TR[i];t.life-=dt;t.cd-=dt;
    let best2=null,bd=400;for(const z of Z){if(z.hp<=0)continue;const d=Math.hypot(z.x-t.x,z.y-t.y);if(d<bd){bd=d;best2=z}}
    if(best2){
      const ta=Math.atan2(best2.y-t.y,best2.x-t.x);let da=ta-t.ang;da=Math.atan2(Math.sin(da),Math.cos(da));t.ang+=da*Math.min(1,dt*14);
      if(t.cd<=0&&Math.abs(da)<.35){
        t.cd=.2;const a=t.ang+rnd(-.05,.05),tx=t.x+Math.cos(t.ang)*40,ty=t.y+Math.sin(t.ang)*40;
        B.push({x:tx,y:ty,vx:Math.cos(a)*950,vy:Math.sin(a)*950,l:.6,d:1.2*dmgMul(),pierce:0,ex:0,hs:null});snd.tur();FL.push({x:tx,y:ty,r:70,l:.07,m:.07});
        PT.push({k:'sh',x:t.x,y:t.y,vx:rnd(-60,60),vy:rnd(-60,60),l:rnd(.3,.5),m:.4,c:'#d9b13f',s:2});
      }
    }
    if(t.life<=0){for(let k=0;k<16;k++){const a=rn()*6.28,v=rnd(40,200);PT.push({k:'sp',x:t.x,y:t.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.2,.5),m:.5,c:'#ffb030',s:2})}TR.splice(i,1)}
  }
  /* zombies */
  for(let i=Z.length-1;i>=0;i--){
    const z=Z[i];
    if(z.hp<=0){onKill(z);Z.splice(i,1);continue}
    let dx=P.x-z.x,dy=P.y-z.y;const d=Math.hypot(dx,dy)||1;
    let da=Math.atan2(dy,dx)-z.a;da=Math.atan2(Math.sin(da),Math.cos(da));z.a+=da*Math.min(1,dt*9);
    z.ph+=dt*(z.sp/(z.t==='brute'?11:15));z.age+=dt;
    let dirx=dx/d,diry=dy/d;
    if(z.t==='looter'&&z.age<14&&d<340){dirx=-dirx;diry=-diry;z.a=Math.atan2(diry,dirx)+rnd(-.05,.05);if(rn()<.25)PT.push({k:'sp',x:z.x,y:z.y,vx:rnd(-30,30),vy:rnd(-30,30),l:rnd(.3,.6),m:.6,c:'#ffe066',s:2})}
    z.x+=(dirx*z.sp+z.kx)*dt;z.y+=(diry*z.sp+z.ky)*dt;z.kx*=.85;z.ky*=.85;z.hit-=dt;z.cd-=dt;
    for(let j=i-1;j>=0;j--){const o=Z[j],ox2=z.x-o.x,oy2=z.y-o.y,od=Math.hypot(ox2,oy2),mn=z.r+o.r-2;if(od<mn&&od>.01){const f=(mn-od)/2;z.x+=ox2/od*f;z.y+=oy2/od*f;o.x-=ox2/od*f;o.y-=oy2/od*f}}
    pushOut(z,z.r);
    if(d<P.r+z.r+3&&z.cd<=0){
      z.cd=.85;hurt(TYPES[z.t].dmg);
      if(P.hp<=0){onDeath();return}
    }
  }
  /* pickups */
  for(let i=PK.length-1;i>=0;i--){
    const k=PK[i];k.t+=dt;
    if(Math.hypot(k.x-P.x,k.y-P.y)<P.r+18){
      if(k.k==='med'){if(P.hp>=P.max)continue;P.hp=Math.min(P.max,P.hp+35);ft(P.x,P.y-30,'+35 HP','#7aff9a',12)}
      else if(k.k==='arm'){if(P.armor>=100)continue;P.armor=Math.min(100,P.armor+25);ft(P.x,P.y-30,'+25 ARMOR','#7ab8f8',12)}
      else if(k.k==='smg'){P.have.smg=1;addAmmo('smg',70);P.w='smg'}
      else if(k.k==='shot'){P.have.shotgun=1;addAmmo('shotgun',18);P.w='shotgun'}
      else if(k.k==='rifle'){P.have.rifle=1;addAmmo('rifle',45);P.w='rifle'}
      else{P.have.launcher=1;addAmmo('launcher',6);P.w='launcher'}
      snd.pick();PK.splice(i,1);
    }else if(k.t>28)PK.splice(i,1);
  }
  /* coins */
  const mag=70+40*up.mag,vac=clr>0;
  for(let i=C.length-1;i>=0;i--){
    const c=C[i];c.age+=dt;
    if(c.z>0||c.vz>0){c.vz-=620*dt;c.z+=c.vz*dt;if(c.z<=0){c.z=0;if(Math.abs(c.vz)>70)c.vz=-c.vz*.45;else c.vz=0}}
    const dx=P.x-c.x,dy=P.y-c.y,d=Math.hypot(dx,dy)||1;let mg=false;
    if(c.age>.35&&(vac||d<mag)){mg=true;const sp=vac?950:240+(1-d/mag)*520,k=Math.min(1,dt*10);c.vx+=(dx/d*sp-c.vx)*k;c.vy+=(dy/d*sp-c.vy)*k}
    else{const f=Math.pow(.015,dt);c.vx*=f;c.vy*=f}
    c.x+=c.vx*dt;c.y+=c.vy*dt;if(!mg)pushOut(c,5);
    if(d<P.r+12&&c.age>.2){
      P.coins+=c.v;P.earned+=c.v;coinPulse=1;chain++;chainT=.5;
      if(coinSndT<=0){snd.coin(chain);coinSndT=.035}
      for(let k=0;k<(c.v>=25?8:2);k++)PT.push({k:'sp',x:c.x,y:c.y,vx:rnd(-90,90),vy:rnd(-90,90),l:rnd(.15,.35),m:.35,c:c.v>=25?'#fff0a0':'#ffd25a',s:2});
      if(cft&&cft.l>.25){cftV+=c.v;cft.s='+'+cftV;cft.l=.9;cft.m=.9}else{cftV=c.v;cft=ft(P.x,P.y-30,'+'+c.v,'#ffd25a',12)}
      C.splice(i,1);
    }else if(c.age>32)C.splice(i,1);
  }
  if(cft){cft.x=P.x;cft.y=Math.min(cft.y,P.y-26)}
  for(let i=FT.length-1;i>=0;i--){const f=FT[i];f.y-=26*dt;f.l-=dt;if(f.l<=0)FT.splice(i,1)}
  for(let i=FL.length-1;i>=0;i--){FL[i].l-=dt;if(FL[i].l<=0)FL.splice(i,1)}
  for(let i=PT.length-1;i>=0;i--){
    const p=PT[i];p.x+=p.vx*dt;p.y+=p.vy*dt;const f=p.k==='sm'?.96:.9;p.vx*=f;p.vy*=f;p.l-=dt;
    if(p.l<=0){
      if(p.k==='b')stamp(p.x,p.y,p.s>2?2:1,rn()<.5?'rgba(120,14,14,.8)':'rgba(85,8,8,.85)');
      else if(p.k==='sh')stamp(p.x,p.y,1,p.c);
      PT.splice(i,1);
    }
  }
  if(PT.length>420)PT.splice(0,PT.length-420);
  shake*=.86;hurtFl-=dt;
}
function onDeath(){
  if(INF){P.hp=Math.max(P.hp,1);return}
  if(canReward()&&!revived){mode='revive';reviveT=6;mouse.down=false;for(const k in keys)keys[k]=0;msg('gameplay_stopped');return}
  gameOver();
}
function doRevive(){
  revived=true;P.hp=P.max;P.armor=Math.max(P.armor,50);P.inv=3.5;
  for(const z of Z){const dx=z.x-P.x,dy=z.y-P.y,d=Math.hypot(dx,dy)||1;if(d<300){z.kx=dx/d*1100;z.ky=dy/d*1100}}
  burst(W/2,H/2,20);snd.buy();mode='play';mouse.down=false;msg('gameplay_started');
}
function reviveUI(){
  overlay(.72);
  txt('YOU DIED',W/2,128,72,'#d62828');
  txt('WATCH A SHORT AD TO REVIVE',W/2,176,16,'#ffd25a');
  txt('FULL HEALTH + ARMOR + SHIELD',W/2,202,12,'#9fb09f');
  button(W/2-170,236,340,60,'WATCH AD: REVIVE',()=>askReward(doRevive),{pulse:1,bd:'#3a8ad0',sz:22});
  button(W/2-170,310,340,42,'NO THANKS ('+Math.max(0,Math.ceil(reviveT))+')',()=>{if(!adPend)gameOver()},{sz:14});
  muteBtn();
}
function gameOver(){
  mode='over';overT=0;snd.over();bankDbl=false;
  bankGain=Math.floor(P.earned*.4)+(wave-1)*10;bank+=bankGain;saveBank();
  if(score>best){best=score;try{localStorage.setItem('dl-best',String(best))}catch(e){}}
  msg('gameplay_stopped');showAd();
}

/* ---------- lighting ---------- */
const fk=L=>L.red?.7+.3*Math.sin(T*4+L.s):L.br?(Math.sin(T*23+L.s*9)*Math.sin(T*7.3+L.s)>.3?.12:1):1-.06*Math.sin(T*3+L.s*5);
function lighting(sx0,sy0,withFlash){
  lg.globalCompositeOperation='source-over';lg.clearRect(0,0,BW,BH);lg.fillStyle='rgba(2,4,12,.91)';lg.fillRect(0,0,BW,BH);
  lg.globalCompositeOperation='destination-out';
  const rad=(x,y,r,a)=>{const gr=lg.createRadialGradient(x,y,r*.06,x,y,r);gr.addColorStop(0,'rgba(0,0,0,'+a+')');gr.addColorStop(.55,'rgba(0,0,0,'+a*.55+')');gr.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=gr;lg.fillRect(x-r,y-r,r*2,r*2)};
  const vis=[];
  for(const L of lamps){const x=L.x/2-sx0,y=L.y/2-sy0,r=L.r/2;if(x<-r||x>BW+r||y<-r||y>BH+r)continue;const k=fk(L)*L.a;vis.push([L,x,y,r,k]);rad(x,y,r,k)}
  const fls=[];
  for(const f of FL){const x=f.x/2-sx0,y=f.y/2-sy0,r=f.r/2;if(x<-r||x>BW+r||y<-r||y>BH+r)continue;const a=Math.min(1,f.l/f.m*1.4);fls.push([x,y,r,a]);rad(x,y,r,a*.95)}
  for(const t of TR){const x=t.x/2-sx0,y=t.y/2-sy0;if(x<-40||x>BW+40||y<-40||y>BH+40)continue;rad(x,y,34,.55)}
  let px=0,py=0,mx2=0,my2=0;
  if(withFlash){
    px=P.x/2-sx0;py=P.y/2-sy0;const a=P.ang,Rr=235;
    rad(px,py,40,.8);
    for(const [wd,al] of [[.55,.45],[.3,.95]]){const gr=lg.createRadialGradient(px,py,8,px,py,Rr);gr.addColorStop(0,'rgba(0,0,0,'+al+')');gr.addColorStop(.6,'rgba(0,0,0,'+al*.7+')');gr.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=gr;lg.beginPath();lg.moveTo(px,py);lg.arc(px,py,Rr,a-wd,a+wd);lg.closePath();lg.fill()}
    if(P.flash>0){mx2=px+Math.cos(a)*WEAP[P.w].tip/2;my2=py+Math.sin(a)*WEAP[P.w].tip/2;rad(mx2,my2,110,.95)}
  }
  b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='source-over';b.drawImage(lc,0,0);
  b.globalCompositeOperation='lighter';
  const tint=(x,y,r,col,a)=>{const gr=b.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+col[0]+','+col[1]+','+col[2]+','+a+')');gr.addColorStop(1,'rgba('+col[0]+','+col[1]+','+col[2]+',0)');b.fillStyle=gr;b.fillRect(x-r,y-r,r*2,r*2)};
  for(const [L,x,y,r,k] of vis)tint(x,y,r*.9,L.col,.2*k*L.a);
  for(const [x,y,r,a] of fls)tint(x,y,r*.8,[255,170,80],.45*a);
  if(withFlash){
    const gr=b.createRadialGradient(px,py,8,px,py,235);gr.addColorStop(0,'rgba(190,215,255,.13)');gr.addColorStop(1,'rgba(190,215,255,0)');b.fillStyle=gr;b.beginPath();b.moveTo(px,py);b.arc(px,py,235,P.ang-.3,P.ang+.3);b.closePath();b.fill();
    if(P.flash>0)tint(mx2,my2,90,[255,200,120],.5);
  }
  b.globalCompositeOperation='source-over';
}

/* ---------- render ---------- */
function drawScene(withPlayer){
  cam.x+=(clamp(P.x-W/2,0,WW-W)-cam.x)*.25;cam.y+=(clamp(P.y-H/2,0,WH-H)-cam.y)*.25;
  const camX=Math.floor(cam.x/2)*2,camY=Math.floor(cam.y/2)*2,sx0=camX/2,sy0=camY/2;
  b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='source-over';b.imageSmoothingEnabled=false;
  b.drawImage(fc,sx0,sy0,BW,BH,0,0,BW,BH);b.drawImage(bl,sx0,sy0,BW,BH,0,0,BW,BH);b.drawImage(oc,sx0,sy0,BW,BH,0,0,BW,BH);
  b.setTransform(.5,0,0,.5,-sx0,-sy0);
  const ev=(x,y)=>x>camX-80&&x<camX+W+80&&y>camY-80&&y<camY+H+80;
  for(const k of PK){if(!ev(k.x,k.y))continue;const s=S.pk[k.k],bob=Math.sin(k.t*4)>0?0:2;b.fillStyle='rgba(0,0,0,.35)';b.fillRect(Math.round(k.x/2)*2-12,Math.round(k.y/2)*2+10,24,6);b.drawImage(s,Math.round(k.x/2)*2-18,Math.round(k.y/2)*2-16-bob,36,32)}
  const ents=Z.slice();if(withPlayer)ents.push(P);for(const t of TR)ents.push(t);ents.sort((a,c)=>a.y-c.y);
  for(const e of ents){
    if(!ev(e.x,e.y))continue;
    if(e.tur&&e.life<4&&((T*7)|0)%2)continue;
    const x=Math.round(e.x/2)*2,y=Math.round(e.y/2)*2;
    b.fillStyle='rgba(0,0,0,.4)';b.beginPath();b.ellipse(x+3,y+5,e.r*1.05,e.r*.8,0,0,6.283);b.fill();
    let spr;
    if(e===P)spr=S.pl[P.w][(P.ph|0)&1];
    else if(e.tur)spr=S.turret;
    else spr=(e.hit>0?S.white[e.key]:S.z[e.key])[(e.ph|0)&3];
    b.save();b.translate(x,y);b.rotate(e===P?P.ang:e.tur?e.ang:e.a);b.drawImage(spr,-spr.cx*2,-spr.cy*2,spr.width*2,spr.height*2);b.restore();
  }
  for(const p of PT){
    if(p.k==='sm'){const a=Math.max(0,p.l/p.m);b.fillStyle='rgba(190,190,190,'+a*.35+')';const s=2+(1-a)*8;b.fillRect(Math.round(p.x/2)*2,Math.round(p.y/2)*2,s,s)}
    else if(p.k==='sh'){b.fillStyle=p.c;b.fillRect(Math.round(p.x/2)*2,Math.round(p.y/2)*2,2,2)}
  }
  lighting(sx0,sy0,withPlayer);
  /* above darkness */
  b.setTransform(.5,0,0,.5,-sx0,-sy0);
  for(const p of PT){
    if(p.k==='b'){b.fillStyle=p.c;b.fillRect(Math.round(p.x/2)*2,Math.round(p.y/2)*2,p.s,p.s)}
    else if(p.k==='sp'){b.fillStyle=p.c;b.fillRect(Math.round(p.x/2)*2,Math.round(p.y/2)*2,2,2)}
  }
  for(const c of C){
    if(!ev(c.x,c.y))continue;if(c.age>26&&((c.age*8)|0)%2)continue;
    const s=S.coin[c.v>=25?'g':c.v>=5?'s':'b'][((c.age*9+c.fr)|0)&3],sx=Math.round(c.x/2)*2,sy=Math.round(c.y/2)*2,z=Math.round(c.z/2)*2;
    b.fillStyle='rgba(0,0,0,.3)';b.fillRect(sx-8,sy+6,16,5);b.drawImage(s,sx-s.width,sy-s.height-z,s.width*2,s.height*2);
  }
  b.globalCompositeOperation='lighter';
  for(const c of C){
    if(!ev(c.x,c.y))continue;const gold=c.v>=25;
    b.fillStyle=gold?'rgba(255,210,60,.2)':c.v>=5?'rgba(220,230,240,.12)':'rgba(230,150,60,.12)';b.beginPath();b.arc(c.x,c.y-c.z,gold?18:11,0,6.283);b.fill();
    if(((c.age*9+c.fr)|0)%11===0){b.fillStyle='rgba(255,255,255,.8)';b.fillRect(Math.round(c.x/2)*2+4,Math.round((c.y-c.z)/2)*2-8,2,2)}
  }
  for(const z of Z){
    if(!ev(z.x,z.y))continue;
    const c=Math.cos(z.a),s=Math.sin(z.a),isB=z.t==='brute',isL=z.t==='looter',fw=isB?22:z.t==='runner'?16:14,sp=isB?4:3,col=isB?'#7dff4a':isL?'#fff0a0':z.t==='runner'?'#ff3a2a':'#ffd23a',gc=isB?'rgba(125,255,74,.22)':isL?'rgba(255,220,80,.3)':'rgba(255,60,40,.2)';
    for(const sd of [-1,1]){const ex=z.x+c*fw-s*sd*sp,ey=z.y+s*fw+c*sd*sp;b.fillStyle=gc;b.beginPath();b.arc(ex,ey,7,0,6.283);b.fill();b.fillStyle=col;b.fillRect(Math.round(ex/2)*2-1,Math.round(ey/2)*2-1,2,2)}
    if(isL){const gr=b.createRadialGradient(z.x,z.y,4,z.x,z.y,44);gr.addColorStop(0,'rgba(255,210,60,.35)');gr.addColorStop(1,'rgba(255,210,60,0)');b.fillStyle=gr;b.fillRect(z.x-44,z.y-44,88,88)}
  }
  for(const k of PK){if(!ev(k.x,k.y))continue;const col=k.k==='med'?'80,255,120':k.k==='smg'?'255,220,90':k.k==='arm'?'90,170,255':k.k==='rifle'?'120,190,255':k.k==='rocket'?'255,150,60':'255,110,70',gr=b.createRadialGradient(k.x,k.y,2,k.x,k.y,34);gr.addColorStop(0,'rgba('+col+','+(.35+.15*Math.sin(k.t*5))+')');gr.addColorStop(1,'rgba('+col+',0)');b.fillStyle=gr;b.fillRect(k.x-34,k.y-34,68,68)}
  for(const t of TR){if(!ev(t.x,t.y))continue;b.fillStyle='rgba(255,60,40,'+(.5+.4*Math.sin(T*10))+')';b.beginPath();b.arc(t.x-Math.cos(t.ang)*12,t.y-Math.sin(t.ang)*12,6,0,6.283);b.fill()}
  for(const bu of B){
    const ln=Math.hypot(bu.vx,bu.vy)||1,len=bu.ex?14:26,tx=bu.x-bu.vx/ln*len,ty=bu.y-bu.vy/ln*len,gr=b.createLinearGradient(bu.x,bu.y,tx,ty);gr.addColorStop(0,'rgba(255,240,170,.95)');gr.addColorStop(1,'rgba(255,160,40,0)');
    b.strokeStyle=gr;b.lineWidth=bu.ex?6:3;b.beginPath();b.moveTo(bu.x,bu.y);b.lineTo(tx,ty);b.stroke();b.fillStyle=bu.ex?'#ffb040':'#fff';const q=bu.ex?4:2;b.fillRect(Math.round(bu.x/2)*2-q/2,Math.round(bu.y/2)*2-q/2,q,q);
  }
  if(withPlayer&&P.flash>0){
    const tx=P.x+Math.cos(P.ang)*WEAP[P.w].tip,ty=P.y+Math.sin(P.ang)*WEAP[P.w].tip;
    b.save();b.translate(Math.round(tx/2)*2,Math.round(ty/2)*2);b.rotate(P.ang);
    const L=P.w==='shotgun'||P.w==='launcher'?22:P.w==='smg'?14:P.w==='rifle'?20:16,Wd=P.w==='shotgun'||P.w==='launcher'?10:6;
    b.fillStyle='rgba(255,170,50,.9)';b.beginPath();b.moveTo(-2,0);b.lineTo(L*.4,-Wd);b.lineTo(L,0);b.lineTo(L*.4,Wd);b.closePath();b.fill();
    b.fillStyle='#fff6c0';b.beginPath();b.moveTo(0,0);b.lineTo(L*.3,-Wd*.45);b.lineTo(L*.65,0);b.lineTo(L*.3,Wd*.45);b.closePath();b.fill();b.restore();
  }
  b.globalCompositeOperation='source-over';
  b.setTransform(1,0,0,1,0,0);
}

/* ---------- UI helpers ---------- */
function txt(s,x,y,sz,col,al){g.font='bold '+sz+'px '+FONT;g.textAlign=al||'center';g.fillStyle='#000';g.fillText(s,x+2,y+2);g.fillStyle=col||'#fff';g.fillText(s,x,y)}
function tx(s,x,y,sz,col,al){g.font='bold '+sz+'px '+FONT;g.textAlign=al||'left';g.fillStyle='#000';g.fillText(s,x+1,y+1);g.fillStyle=col||'#fff';g.fillText(s,x,y)}
function panel(x,y,w,h){g.fillStyle='rgba(4,6,5,.82)';g.fillRect(x,y,w,h);g.fillStyle='#2b3a32';g.fillRect(x,y,w,2);g.fillRect(x,y+h-2,w,2);g.fillRect(x,y,2,h);g.fillRect(x+w-2,y,2,h);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+2,y+2,w-4,2)}
function overlay(a){g.fillStyle='rgba(0,0,0,'+a+')';g.fillRect(0,0,W,H)}
function wrap(s,mw,sz){g.font='bold '+sz+'px '+FONT;const w=s.split(' '),L=[];let l='';for(const t of w){const n=l?l+' '+t:t;if(g.measureText(n).width>mw&&l){L.push(l);l=t}else l=n}if(l)L.push(l);return L}
function sprite(cn,cx,cy,maxW,maxH){const s=Math.max(1,Math.min(Math.floor(maxW/cn.width),Math.floor(maxH/cn.height)));g.imageSmoothingEnabled=false;g.drawImage(cn,Math.round(cx-cn.width*s/2),Math.round(cy-cn.height*s/2),cn.width*s,cn.height*s)}
function coinIcon(x,y,s){const ic=S.coin.g[0];g.imageSmoothingEnabled=false;g.drawImage(ic,x,y,ic.width*s,ic.height*s)}
function muteBtn(){g.fillStyle='rgba(255,255,255,.12)';g.fillRect(W-50,10,40,34);txt(muted?'MUTE':'SND',W-30,32,9,'#fff')}
function button(x,y,w,h,label,fn,o){
  o=o||{};const hv=hit(x,y,w,h,fn),pl=o.pulse?.5+.5*Math.sin(T*4):0;
  g.fillStyle=hv?'#3a1612':o.bg||'rgba(8,12,10,.94)';g.fillRect(x,y,w,h);
  if(pl&&!hv){g.fillStyle='rgba(214,40,40,'+pl*.14+')';g.fillRect(x,y,w,h)}
  g.fillStyle=hv?'#ffd25a':o.bd||'#4a5a50';g.fillRect(x,y,w,2);g.fillRect(x,y+h-2,w,2);g.fillRect(x,y,2,h);g.fillRect(x+w-2,y,2,h);
  g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+2,y+2,w-4,3);
  const sz=o.sz||16;txt(label,x+w/2,y+h/2+sz*.36,sz,hv?'#ffd25a':o.col||'#fff');
}

/* ---------- shop & bank data ---------- */
let shopTab=0,shopT=0,toastS='',toastT=0,toastC='#ffd25a',flashIt=null,flashT=0,flashK='',UPS=[],quote='',adUsed=false,adPend=false,SHOP=null,BANK=null,revived=false,bankDbl=false,reviveT=0,adUsed2=false,adUsed3=false,menuAds=0,pauseAdW=-1;
const QUOTES=['"COINS TALK. THE DEAD DON\'T."','"NO REFUNDS. NO MERCY."','"YOU LOOK LIKE YOU NEED A BIGGER GUN."','"I SELL, YOU SURVIVE. DEAL?"','"THE LIGHTS ARE DYING. BUY SOMETHING."','"CASH ONLY. THE DEAD DON\'T ACCEPT CARDS."','"WHAT\'S THAT SMELL? ...OH. YOU."','"BUY NOW, DIE LATER."'];
const upCost=(b,l)=>Math.round(b*Math.pow(1.55,l)/5)*5;
const toast=(s,c)=>{toastS=s;toastT=2.2;toastC=c||'#ffd25a'};
function burst(x,y,n){for(let i=0;i<n;i++)UPS.push({x,y,vx:rnd(-200,200),vy:rnd(-300,-60),l:rnd(.5,.95),c:rn()<.5?'#ffd25a':'#fff0a0'})}
const wpn=(w,price,pack,desc)=>({name:WEAP[w].name,desc,ic:()=>S.icon[w],price:()=>price,state:()=>P.have[w]?'OWNED':null,buy:()=>{P.have[w]=1;addAmmo(w,pack);P.w=w;return WEAP[w].name+' EQUIPPED'}});
const ammoI=(w,price,pk)=>({name:WEAP[w].name+' AMMO',desc:()=>'+'+PACK[w]+' ROUNDS. YOU HAVE '+P.ammo[w]+'/'+MAXAM[w],ic:()=>S.pk[pk],price:()=>price,state:()=>!P.have[w]?'NO WEAPON':P.ammo[w]>=MAXAM[w]?'FULL':null,buy:()=>{addAmmo(w,PACK[w]);return '+'+PACK[w]+' '+WEAP[w].name+' AMMO'}});
const upI=(key,name,max,base,ic,desc,fx)=>({name,desc,ic:()=>S.ui[ic],price:()=>upCost(base,P.up[key]),state:()=>P.up[key]>=max?'MAX':null,lv:()=>[P.up[key],max],buy:()=>{P.up[key]++;if(fx)fx();return name+' LEVEL '+P.up[key]}});
const metaI=(key,name,max,base,ic,desc)=>({name,desc,ic:()=>typeof ic==='function'?ic():S.ui[ic],price:()=>Math.round(base*Math.pow(1.7,META[key])/5)*5,state:()=>META[key]>=max?'MAX':null,lv:()=>[META[key],max],buy:()=>{META[key]++;return name+' LEVEL '+META[key]}});
function crate(){
  const r=rn(),own=ORDER.filter(w=>w!=='pistol'&&P.have[w]);snd.crate();
  if(r<.14)return ['JUST DUST... BETTER LUCK NEXT TIME','#9fb09f'];
  if(r<.40){if(!own.length){P.coins+=60;return ['FOUND 60 COINS','#ffd25a']}for(const w of own)addAmmo(w,PACK[w]*2);return ['AMMO FOR ALL YOUR GUNS!','#7aff9a']}
  if(r<.58){P.hp=P.max;return ['FULL HEAL!','#7aff9a']}
  if(r<.72){P.armor=Math.min(100,P.armor+50);return ['+50 ARMOR!','#7ab8f8']}
  if(r<.86){P.coins+=180;return ['JACKPOT! +180 COINS','#ffd25a']}
  if(r<.95){P.turrets=Math.min(3,P.turrets+1);return ['FREE SENTRY TURRET!','#ffd25a']}
  P.coins+=500;return ['MEGA JACKPOT!! +500 COINS','#fff0a0'];
}
function buildShop(){
  const ownedAmmo=()=>ORDER.filter(w=>w!=='pistol'&&P.have[w]);
  SHOP=[
    [wpn('smg',120,120,'RAPID FIRE SPRAYER. 120 ROUNDS INCLUDED.'),wpn('shotgun',220,24,'DEVASTATING UP CLOSE. 24 SHELLS INCLUDED.'),wpn('rifle',380,90,'FAST PIERCING ROUNDS HIT UP TO 3 ZOMBIES. 90 INCLUDED.'),wpn('launcher',600,12,'ROCKETS WITH BIG AREA DAMAGE. 12 INCLUDED.'),
     {name:'SENTRY TURRET',desc:()=>'AUTO-GUN FIGHTS FOR 26 SEC. PRESS E TO DEPLOY. HELD '+P.turrets+'/3',ic:()=>S.turret,price:()=>250,state:()=>P.turrets>=3?'MAX':null,buy:()=>{P.turrets++;return 'SENTRY READY - PRESS E TO DEPLOY'}},
     {name:'MYSTERY CRATE',desc:'FEELING LUCKY? COULD BE SUPPLIES, COINS... OR DUST.',ic:()=>S.ui.crate,price:()=>100,state:()=>null,buy:crate},
     {name:'ADRENALINE',desc:'25 SEC OF +30% SPEED AND +40% FIRE RATE.',ic:()=>S.ui.vial,price:()=>90,state:()=>null,buy:()=>{P.adr=25;return 'ADRENALINE RUSHING!'}}],
    [{name:'MEDKIT',desc:()=>'RESTORE 50 HEALTH. YOU HAVE '+Math.ceil(P.hp)+'/'+P.max,ic:()=>S.pk.med,price:()=>50,state:()=>P.hp>=P.max?'FULL':null,buy:()=>{P.hp=Math.min(P.max,P.hp+50);return '+50 HEALTH'}},
     {name:'ARMOR PLATE',desc:()=>'+50 ARMOR. ABSORBS DAMAGE FIRST. HAVE '+Math.ceil(P.armor)+'/100',ic:()=>S.ui.shield,price:()=>70,state:()=>P.armor>=100?'FULL':null,buy:()=>{P.armor=Math.min(100,P.armor+50);return '+50 ARMOR'}},
     ammoI('smg',35,'smg'),ammoI('shotgun',40,'shot'),ammoI('rifle',55,'rifle'),ammoI('launcher',75,'rocket'),
     {name:'AMMO CRATE',desc:'REFILLS EVERY WEAPON YOU OWN TO THE BRIM.',ic:()=>S.ui.bullet,price:()=>140,state:()=>{const o=ownedAmmo();return !o.length?'NO WEAPON':o.every(w=>P.ammo[w]>=MAXAM[w])?'FULL':null},buy:()=>{for(const w of ownedAmmo())P.ammo[w]=MAXAM[w];return 'ALL WEAPONS TOPPED UP'}},
     {name:'FIELD HOSPITAL',desc:'FULL HEALTH AND +50 ARMOR. THE WORKS.',ic:()=>S.ui.heart,price:()=>160,state:()=>P.hp>=P.max&&P.armor>=50?'FULL':null,buy:()=>{P.hp=P.max;P.armor=Math.max(P.armor,Math.min(100,P.armor+50));return 'PATCHED UP LIKE NEW'}}],
    [upI('hp','TOUGHNESS',6,80,'heart',()=>'+20 MAX HEALTH AND HEAL 20. NOW '+P.max,()=>{P.max+=20;P.hp=Math.min(P.max,P.hp+20)}),
     upI('spd','SPRINT',5,70,'boot',()=>'+6% MOVE SPEED. NOW +'+P.up.spd*6+'%'),
     upI('dmg','FIREPOWER',6,120,'bullet',()=>'+12% DAMAGE WITH EVERY WEAPON. NOW +'+P.up.dmg*12+'%'),
     upI('rate','TRIGGER HAPPY',5,110,'bolt',()=>'+8% FIRE RATE. NOW +'+P.up.rate*8+'%'),
     upI('mag','MAGNET',4,50,'magnet',()=>'COINS FLY TO YOU FROM '+(70+40*P.up.mag)+' PX. +40 PER LEVEL'),
     upI('coin','GREED',5,100,'coins',()=>'+15% COINS FROM KILLS. NOW +'+P.up.coin*15+'%'),
     upI('regen','REGEN',4,90,'plus',()=>'HEAL +0.7 HP PER SEC PER LEVEL. NOW '+(P.up.regen*.7).toFixed(1)),
     upI('luck','LUCKY STAR',5,60,'clover',()=>'+3% CHANCE ZOMBIES DROP SUPPLIES. NOW +'+P.up.luck*3+'%')]
  ];
  BANK=[
    metaI('start','STARTING CASH',5,40,'coins','START EVERY RUN WITH +30 COINS PER LEVEL'),
    metaI('hp','TOUGH SKIN',5,50,'heart','+10 MAX HEALTH AT THE START OF EVERY RUN'),
    metaI('kev','KEVLAR VEST',4,60,'shield','START EVERY RUN WITH +15 ARMOR PER LEVEL'),
    metaI('arm','STARTER ARMORY',2,150,()=>S.icon.smg,'LV1: START WITH AN SMG. LV2: ADD A SHOTGUN TOO'),
    metaI('scav','SCAVENGER',5,45,'magnet','+10% COINS DROPPED BY ZOMBIES PER LEVEL'),
    metaI('bounty','BOUNTY HUNTER',5,55,()=>S.coin.g[0],'+20% WAVE CLEAR BONUS PER LEVEL'),
    metaI('luck','LUCKY CHARM',5,40,'clover','+2% SUPPLY DROP CHANCE PER LEVEL'),
    metaI('heir','HEIRLOOM PISTOL',5,45,()=>S.icon.pistol,'+10% PISTOL DAMAGE PER LEVEL')
  ];
}
function buyItem(it,cur,spend,cx,cy){
  const st=it.state();
  if(st){snd.deny();toast(st==='OWNED'?'YOU ALREADY OWN THAT':st==='MAX'?'ALREADY MAXED OUT':st==='NO WEAPON'?'YOU NEED THAT WEAPON FIRST':'ALREADY FULL','#c8a8a0');flashIt=it;flashT=.25;flashK='deny';return}
  const pr=it.price();
  if(cur()<pr){snd.deny();toast('NOT ENOUGH '+(cur===bankCur?'BANK':'COINS')+' - NEED '+(pr-cur())+' MORE','#ff6a5a');flashIt=it;flashT=.25;flashK='deny';return}
  spend(pr);let m=it.buy(),c='#7aff9a';if(Array.isArray(m)){c=m[1];m=m[0]}
  if(cur===bankCur)saveBank();
  snd.buy();toast(m,c);flashIt=it;flashT=.3;flashK='buy';burst(cx,cy,16);
}
const bankCur=()=>bank;
const coinCur=()=>P.coins;
function drawCard(it,x,y,w,h,idx,cur,spend){
  const st=it.state(),pr=it.price(),can=!st&&cur()>=pr,cx0=x,cy0=y;
  const hv=hit(x,y,w,h,()=>buyItem(it,cur,spend,cx0+w/2,cy0+h/2));
  if(flashIt===it&&flashT>0&&flashK==='deny')x+=Math.sin(flashT*70)*4*(flashT/.25);
  const fb=flashIt===it&&flashT>0&&flashK==='buy';
  g.fillStyle='rgba(6,9,8,.94)';g.fillRect(x,y,w,h);
  if(hv){g.fillStyle='rgba(255,210,90,.07)';g.fillRect(x,y,w,h)}
  if(fb){g.fillStyle='rgba(255,255,255,'+flashT*1.6+')';g.fillRect(x,y,w,h)}
  const bd=fb?'#ffffff':hv?'#ffd25a':st==='OWNED'||st==='MAX'?'#3a6a8a':st?'#26302a':can?'#5a8a44':'#4a2a2a';
  g.fillStyle=bd;g.fillRect(x,y,w,2);g.fillRect(x,y+h-2,w,2);g.fillRect(x,y,2,h);g.fillRect(x+w-2,y,2,h);
  g.fillStyle='#0b100d';g.fillRect(x+10,y+12,72,50);g.fillStyle='#1c2822';g.fillRect(x+10,y+12,72,1);g.fillRect(x+10,y+61,72,1);
  g.globalAlpha=st&&st!=='OWNED'&&st!=='MAX'?.35:can||st?1:.6;
  const ic=it.ic();sprite(ic,x+46,y+37,66,44);g.globalAlpha=1;
  const nm=it.name;tx(nm,x+90,y+28,nm.length>11?10:12,can?'#ffd25a':st==='OWNED'||st==='MAX'?'#8ac0e8':'#9fb09f');
  const lv=it.lv&&it.lv();if(lv)tx('LEVEL '+lv[0]+'/'+lv[1],x+90,y+46,9,'#7a8a7e');
  else if(st==='OWNED')tx('EQUIPPED KIT',x+90,y+46,9,'#7a8a7e');
  g.fillStyle='#1a231e';g.fillRect(x+w-26,y+8,18,16);tx(String(idx+1),x+w-17,y+20,10,'#9fb09f','center');
  const ds=typeof it.desc==='function'?it.desc():it.desc,L=wrap(ds,w-22,9);
  for(let i=0;i<Math.min(3,L.length);i++)tx(L[i],x+11,y+80+i*12,9,st&&st!=='OWNED'&&st!=='MAX'?'#5a6a5e':'#b8c8b8');
  if(lv){for(let i=0;i<lv[1];i++){g.fillStyle=i<lv[0]?'#ffd25a':'#1e2a24';g.fillRect(x+11+i*(Math.min(22,(w-24)/lv[1]))-0,y+h-34,Math.min(22,(w-24)/lv[1])-3,5)}}
  g.fillStyle='#0b100d';g.fillRect(x+6,y+h-26,w-12,20);
  if(st){tx(st,x+w/2,y+h-12,11,st==='OWNED'||st==='MAX'?'#8ac0e8':'#5a6a5e','center')}
  else{
    const bk=cur===bankCur;
    if(bk){g.fillStyle='#4aa8ff';g.fillRect(x+12,y+h-20,8,8);g.fillStyle='#bfe0ff';g.fillRect(x+13,y+h-19,3,3)}else coinIcon(x+11,y+h-24,1);
    tx(String(pr),x+30,y+h-12,12,can?'#ffd25a':'#ff6a5a');
    tx(can?'BUY':'NEED '+(pr-cur()),x+w-12,y+h-12,11,can?(hv?'#fff':'#7aff9a'):'#7a4a44','right');
  }
}
function cardGrid(items,cur,spend){
  const cw=221,ch=148,gp=12,x0=20,y0=108;
  items.forEach((it,i)=>{const c=i%4,r=(i/4)|0;drawCard(it,x0+c*(cw+gp),y0+r*(ch+10),cw,ch,i,cur,spend)});
}
function drawUPS(){for(const p of UPS){g.fillStyle=p.c;g.globalAlpha=Math.min(1,p.l*2);g.fillRect(Math.round(p.x),Math.round(p.y),4,4)}g.globalAlpha=1}
function toastLine(){if(toastT>0){g.globalAlpha=Math.min(1,toastT*2);txt(toastS,W/2,438,14,toastC);g.globalAlpha=1}}
function shopUI(){
  overlay(.86);
  txt('BLACK MARKET',24,50,30,'#d62828','left');tx(quote,26,68,9,'#8a9a8a');
  panel(W-318,12,250,48);coinIcon(W-308,24,2);tx('COINS',W-272,32,9,'#9fb09f');
  const bump=coinPulse>0?1:0;txt(String(Math.round(dispCoins)),W-80,52,22,bump?'#ffffff':'#ffd25a','right');
  ['ARMORY','SUPPLIES','UPGRADES'].forEach((n,i)=>{
    const x=24+i*172,y=76,w=164,h=26,act=i===shopTab,hv=hit(x,y,w,h,()=>{shopTab=i;snd.tab()});
    g.fillStyle=act?'#2a1210':hv?'#18201c':'#0c120f';g.fillRect(x,y,w,h);g.fillStyle=act?'#d62828':hv?'#ffd25a':'#2b3a32';g.fillRect(x,y+h-3,w,3);g.fillRect(x,y,w,1);g.fillRect(x,y,1,h);g.fillRect(x+w-1,y,1,h);
    tx(n,x+w/2,y+18,12,act?'#ffd25a':'#9fb09f','center');
    if(SHOP[i].some(it=>!it.state()&&P.coins>=it.price())){g.fillStyle=Math.sin(T*6)>0?'#ffd25a':'#b8921a';g.fillRect(x+w-14,y+7,7,7)}
  });
  tx('A/D: SWITCH TAB',24+3*172,y2(),9,'#566657');
  cardGrid(SHOP[shopTab],coinCur,n=>{P.coins-=n});
  toastLine();
  button(W/2-160,450,320,46,'START WAVE '+(wave+1)+'  >',closeShop,{pulse:1,bd:'#d62828',sz:18});
  tx('HEALTH '+Math.ceil(P.hp)+'/'+P.max,24,470,11,'#e03a2a');tx('ARMOR  '+Math.ceil(P.armor)+'/100',24,488,11,'#7ab8f8');tx('WEAPON '+WEAP[P.w].name,24,506,11,'#ffd25a');
  if(canReward()&&!adUsed)button(W-250,440,230,30,'WATCH AD: +100 COINS',()=>askReward(()=>{adUsed=true;P.coins+=100;coinPulse=1;snd.buy();toast('+100 COINS - THANKS!','#ffd25a');burst(W-130,470,16)}),{sz:11,bd:'#3a8ad0'});
  if(canReward()&&!adUsed2)button(W-250,476,230,30,'WATCH AD: FULL HEAL',()=>askReward(()=>{adUsed2=true;P.hp=P.max;P.armor=100;snd.buy();toast('HEALTH + ARMOR RESTORED','#7ab8f8');burst(W-130,490,16)}),{sz:11,bd:'#3a8ad0'});
  if(canReward()&&!adUsed3)button(24,430,210,26,'WATCH AD: +1 SENTRY',()=>askReward(()=>{adUsed3=true;P.turrets++;snd.buy();toast('+1 SENTRY TURRET (E)','#ffd25a');burst(120,444,16)}),{sz:10,bd:'#3a8ad0'});
  tx('1-8: BUY   A/D: TABS   ENTER: START WAVE',W/2,524,9,'#566657','center');
  muteBtn();drawUPS();
}
const y2=()=>96;
function shopKey(c){
  if(shopT<.25)return;
  if(c==='Enter'||c==='Space')closeShop();
  else if(c==='ArrowLeft'||c==='KeyA'||c==='KeyQ'){shopTab=(shopTab+2)%3;snd.tab()}
  else if(c==='ArrowRight'||c==='KeyD'||c==='KeyE'||c==='Tab'){shopTab=(shopTab+1)%3;snd.tab()}
  else if(/^Digit[1-8]$/.test(c)){const it=SHOP[shopTab][+c[5]-1];if(it){const col=(+c[5]-1)%4,row=((+c[5]-1)/4)|0;buyItem(it,coinCur,n=>{P.coins-=n},20+col*233+110,108+row*158+74)}}
}
function openBank(from){bankBack=from;mode='bank';toastT=0;flashT=0;snd.tab()}
function closeBank(){mode=bankBack;snd.tab();showAd()}
function bankKey(c){
  if(c==='Escape'||c==='Backspace'||c==='Enter'||c==='Space'||c==='KeyB')closeBank();
  else if(/^Digit[1-8]$/.test(c)){const i=+c[5]-1,it=BANK[i];if(it){const col=i%4,row=(i/4)|0;buyItem(it,bankCur,n=>{bank-=n},20+col*233+110,108+row*158+74)}}
}
function bankUI(){
  overlay(.8);
  txt('THE BANK',24,50,30,'#4aa8ff','left');tx('PERMANENT UPGRADES. EVERY RUN BANKS A SHARE OF THE COINS YOU EARN.',26,68,9,'#8a9a8a');
  panel(W-318,12,250,48);g.fillStyle='#4aa8ff';g.fillRect(W-304,28,16,16);g.fillStyle='#bfe0ff';g.fillRect(W-302,30,6,6);tx('BANK',W-272,32,9,'#9fb09f');txt(String(bank),W-80,52,22,'#bfe0ff','right');
  tx('UPGRADES APPLY FROM THE NEXT RUN',24,98,10,'#7a8a7e');
  cardGrid(BANK,bankCur,n=>{bank-=n});
  toastLine();
  button(W/2-120,450,240,46,'BACK',closeBank,{bd:'#4aa8ff',sz:18});
  tx('1-8: BUY   ESC / ENTER: BACK',W/2,524,9,'#566657','center');
  muteBtn();drawUPS();
}

/* ---------- HUD ---------- */
function blit(){
  g.imageSmoothingEnabled=false;g.fillStyle='#000';g.fillRect(0,0,W,H);
  const sx=shake>.5?Math.round(rnd(-shake,shake)/2)*2:0,sy=shake>.5?Math.round(rnd(-shake,shake)/2)*2:0;
  g.drawImage(buf,sx,sy,W,H);
  g.fillStyle='rgba(0,0,0,.07)';for(let y=1;y<H;y+=2)g.fillRect(0,y,W,1);
  const vg=g.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*1.05);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H);
}
function hud(){
  panel(14,12,264,40);
  g.fillStyle='#d62828';g.fillRect(24,29,16,6);g.fillRect(29,24,6,16);g.fillStyle='#ff7a6a';g.fillRect(29,24,6,2);
  txt('HEALTH',52,27,10,'#9fb09f','left');tx(String(Math.max(0,Math.ceil(P.hp))),270,27,10,'#cfd8cf','right');
  const segs=20,on=Math.ceil(Math.max(0,P.hp)/P.max*segs),low=P.hp<35,pulse=low&&Math.sin(T*10)>0;
  for(let i=0;i<segs;i++){g.fillStyle=i<on?(pulse?'#ff8a7a':i<7?'#e03a2a':'#c92424'):'#2a0e0e';g.fillRect(52+i*10.4,32,9,10);if(i<on){g.fillStyle='rgba(255,255,255,.22)';g.fillRect(52+i*10.4,32,9,3)}}
  if(P.armor>0){const as=Math.ceil(P.armor/10);for(let i=0;i<10;i++){g.fillStyle=i<as?'#5aa0f0':'#10182a';g.fillRect(52+i*20.8,44,19,4)}}
  panel(14,58,150,52);txt('WAVE '+wave,24,80,16,'#ffd25a','left');txt('SCORE '+score,24,100,12,'#ffffff','left');
  /* coins */
  panel(170,58,108,52);const pu=1+coinPulse*.25;
  g.save();g.translate(184,84);g.scale(pu,pu);coinIcon(-13,-13,2);g.restore();
  tx('COINS',204,76,8,'#9fb09f');txt(String(Math.round(dispCoins)),204,98,16,coinPulse>0?'#ffffff':'#ffd25a','left');
  txt('ZOMBIES '+(Z.length+toSpawn),W/2,32,14,'#cfd8cf');
  if(combo>=2){const m=Math.round(Math.min(combo,25)*4);txt('COMBO x'+combo+'  +'+m+'% COINS',W/2,54,11,'#ffd25a');g.fillStyle='#2a2410';g.fillRect(W/2-70,60,140,4);g.fillStyle='#ffd25a';g.fillRect(W/2-70,60,140*Math.max(0,comboT)/2.4,4)}
  if(P.adr>0)txt('ADRENALINE '+Math.ceil(P.adr)+'S',W/2,78,10,'#3ae0a0');
  /* weapon */
  const w=WEAP[P.w];panel(W/2-150,H-66,330,52);
  const ic=S.icon[P.w];g.drawImage(ic,W/2-140,H-58,ic.width*3,ic.height*3);
  txt(w.name,W/2-30,H-38,13,'#ffd25a','left');txt(P.w==='pistol'?'AMMO  INF':'AMMO  '+P.ammo[P.w],W/2-30,H-22,11,'#ffffff','left');
  ORDER.forEach((k,i)=>{const x=W/2+82+i*18;g.fillStyle=P.have[k]?(P.w===k?'#ffd25a':'#566657'):'#1c231e';g.fillRect(x,H-56,14,14);txt(String(i+1),x+7,H-45,9,P.have[k]?'#000':'#3a463d')});
  if(P.turrets>0||TR.length){panel(W/2-230,H-66,72,52);sprite(S.turret,W/2-210,H-42,28,24);txt('x'+P.turrets,W/2-176,H-34,13,'#ffd25a','left');txt('[E]',W/2-196,H-18,9,'#9fb09f')}
  /* buttons */
  muteBtn();
  if(touchMode){g.fillStyle='rgba(255,255,255,.12)';g.fillRect(W-116,10,56,34);g.fillRect(W-176,10,52,34);txt('SWAP',W-88,32,10);txt('II',W-150,33,14);if(P.turrets>0){g.fillStyle='rgba(255,255,255,.12)';g.fillRect(W-240,10,56,34);txt('TURRET',W-212,32,8)}}
  /* minimap */
  const mw=150,mh=108,mx0=W-166,my0=56,sc=mw/WW;
  panel(mx0-4,my0-4,mw+8,mh+8);g.fillStyle='#0a0f0c';g.fillRect(mx0,my0,mw,mh);
  g.fillStyle='#26332c';for(const o of rects)g.fillRect(mx0+o.x*sc,my0+o.y*sc,Math.max(2,o.w*sc),Math.max(2,o.h*sc));
  g.fillStyle='#4aff7a';for(const k of PK)g.fillRect(mx0+k.x*sc-1,my0+k.y*sc-1,3,3);
  g.fillStyle='#d9a82a';for(const c of C)g.fillRect(mx0+c.x*sc,my0+c.y*sc,2,2);
  for(const z of Z){g.fillStyle=z.t==='looter'?'#ffe066':'#ff3a2a';const s=z.t==='brute'||z.t==='looter'?4:3;g.fillRect(mx0+z.x*sc-1,my0+z.y*sc-1,s,s)}
  g.fillStyle='#4aa8ff';for(const t of TR)g.fillRect(mx0+t.x*sc-2,my0+t.y*sc-2,4,4);
  g.strokeStyle='rgba(255,255,255,.35)';g.strokeRect(mx0+cam.x*sc,my0+cam.y*sc,W*sc,H*sc);
  g.fillStyle=Math.sin(T*8)>0?'#ffffff':'#7ab8ff';g.fillRect(mx0+P.x*sc-2,my0+P.y*sc-2,5,5);
  if(waveBanner>0&&toSpawn>0&&wave>0){const a=Math.min(1,waveBanner);g.globalAlpha=a;txt('WAVE '+wave,W/2,H/2-90,58,'#e03a2a');g.globalAlpha=1}
  else if(toSpawn===0&&Z.length===0){txt('WAVE '+wave+' CLEARED',W/2,H/2-90,38,'#7ddc7d');if(clr){txt('+'+clrInfo.b+' COINS',W/2,H/2-56,18,'#ffd25a');if(clrInfo.fl)txt('FLAWLESS BONUS +'+clrInfo.fl,W/2,H/2-32,14,'#7aff9a');txt('COLLECTING COINS...',W/2,H/2-10,10,'#9fb09f')}}
  /* floating text */
  const camX=Math.floor(cam.x/2)*2,camY=Math.floor(cam.y/2)*2;
  for(const f of FT){g.globalAlpha=Math.max(0,Math.min(1,f.l/.4));txt(f.s,f.x-camX,f.y-camY,f.sz,f.c);g.globalAlpha=1}
  if(touchMode)for(const st of [stickL,stickR])if(st.on){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;g.beginPath();g.arc(st.x,st.y,60,0,6.283);g.stroke();g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.arc(st.x+st.dx*60,st.y+st.dy*60,26,0,6.283);g.fill()}
  if(touchMode&&!stickL.on&&!stickR.on&&wave===1)txt('LEFT: MOVE   RIGHT: AIM + SHOOT',W/2,H-82,11,'rgba(255,255,255,.7)');
  if(hurtFl>0||low){const a=Math.max(hurtFl*1.4,low?.18+.12*Math.sin(T*8):0),rg=g.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.95);rg.addColorStop(0,'rgba(160,0,0,0)');rg.addColorStop(1,'rgba(200,0,0,'+Math.min(.7,a)+')');g.fillStyle=rg;g.fillRect(0,0,W,H)}
  if(!touchMode&&mouse.seen&&mode==='play'){const x=Math.round(mouse.x),y=Math.round(mouse.y);g.fillStyle='#000';for(const [dx,dy,w2,h2] of [[-14,-1,9,3],[6,-1,9,3],[-1,-14,3,9],[-1,6,3,9]])g.fillRect(x+dx-1,y+dy-1,w2+2,h2+2);g.fillStyle='#ff4a3a';for(const [dx,dy,w2,h2] of [[-14,-1,9,3],[6,-1,9,3],[-1,-14,3,9],[-1,6,3,9]])g.fillRect(x+dx,y+dy,w2,h2);g.fillStyle='#fff';g.fillRect(x-1,y-1,3,3)}
}

/* ---------- menu scene ---------- */
let menuZ=[];
function menuInit(){
  P=newPlayer();P.hidden=true;P.x=900;P.y=600;Z=[];B=[];PK=[];PT=[];C=[];FT=[];FL=[];TR=[];wave=5;
  menuZ=[];for(let i=0;i<7;i++){const t=i%5===0?'brute':i%3===0?'runner':'walker',z=mkZ(t,rnd(WL+80,WW-WL-80),rnd(WT+80,WH-WB-80));z.a=rn()*6.28;z.sp*=.8;Z.push(z)}
}
function menuTick(dt){
  T+=dt;P.ang=T*.4;P.x=WW/2+Math.cos(T*.12)*420;P.y=WH/2+Math.sin(T*.17)*260;
  for(const z of Z){let dx=P.x-z.x,dy=P.y-z.y,d=Math.hypot(dx,dy)||1;if(d<120){z.x=clamp(P.x+Math.cos(z.a+3)*900,WL+60,WW-WL-60);z.y=clamp(P.y+Math.sin(z.a+3)*600,WT+60,WH-WB-60)}
    let da=Math.atan2(dy,dx)-z.a;da=Math.atan2(Math.sin(da),Math.cos(da));z.a+=da*dt*3;z.ph+=dt*z.sp/16;z.x+=dx/d*z.sp*dt;z.y+=dy/d*z.sp*dt;pushOut(z,z.r)}
}
function menu(){
  drawScene(false);blit();overlay(.4);
  txt('DEAD LIGHTS',W/2+3,166,96,'#3a0505');txt('DEAD LIGHTS',W/2,162,96,'#d62828');
  g.fillStyle='#a31616';for(let i=0;i<9;i++){const x=W/2-330+i*74+((i*37)%30),len=10+((Math.sin(T*.6+i*1.7)+1)*14);g.fillRect(x,168,5,len);g.fillRect(x-1,168+len,7,5)}
  txt('TOP-DOWN ZOMBIE SURVIVAL',W/2,224,16,'#cfd8cf');
  mapSel(234);
  button(W/2-150,262,300,54,touchMode?'TAP TO START':'START GAME',begin,{pulse:1,bd:'#d62828',sz:22});
  button(W/2-150,326,300,40,'BANK UPGRADES',()=>openBank('menu'),{bd:'#4aa8ff',sz:14});
  g.fillStyle='#4aa8ff';g.fillRect(W/2-52,382,10,10);g.fillStyle='#bfe0ff';g.fillRect(W/2-51,383,4,4);
  txt('BANK '+bank,W/2-34,392,14,'#bfe0ff','left');
  if(best)txt('BEST '+best,W/2+60,392,14,'#fff','left');
  if(canReward()&&menuAds<3)button(W/2-150,402,300,28,'WATCH AD: +50 BANK',()=>askReward(()=>{menuAds++;bank+=50;saveBank();snd.buy();burst(W/2,416,14)}),{sz:11,bd:'#3a8ad0'});
  txt('WASD MOVE  -  MOUSE AIM + SHOOT  -  1-5 WEAPONS  -  E SENTRY  -  P PAUSE  -  M MUTE',W/2,440,11,'#9fb09f');
  txt('KILL ZOMBIES FOR COINS  -  SPEND THEM IN THE BLACK MARKET BETWEEN WAVES',W/2,462,11,'#ffd25a');
  txt('TOUCH: LEFT STICK MOVES, RIGHT STICK AIMS + SHOOTS',W/2,484,11,'#9fb09f');
  txt('I: INF MODE  -  CAN\'T DIE, 1 AD / 50S',W/2,506,10,'#7ab8f8');
  muteBtn();
}
function setMap(d){MI=(MI+d+MAPS.length)%MAPS.length;try{localStorage.setItem('dl-map',MI)}catch(e){}snd.tab();genWorld();if(mode==='menu')menuInit()}
function mapSel(y){button(W/2-150,y,34,24,'<',()=>setMap(-1),{sz:14});button(W/2+116,y,34,24,'>',()=>setMap(1),{sz:14});txt('MAP: '+MAPS[MI].n,W/2,y+17,12,'#ffd25a')}
function overUI(){
  overlay(.76);
  txt('YOU DIED',W/2,112,80,'#d62828');
  txt('WAVE '+wave+'   SCORE '+score+'   KILLS '+kills,W/2,152,16,'#fff');
  txt(score>=best&&score>0?'NEW BEST!':'BEST '+best,W/2,178,13,'#ffd25a');
  panel(W/2-180,194,360,100);
  coinIcon(W/2-164,206,2);tx('COINS EARNED',W/2-130,224,12,'#9fb09f');tx(String(P.earned),W/2+164,224,16,'#ffd25a','right');
  g.fillStyle='#4aa8ff';g.fillRect(W/2-162,246,14,14);g.fillStyle='#bfe0ff';g.fillRect(W/2-160,248,5,5);tx('BANKED THIS RUN',W/2-130,258,12,'#9fb09f');tx('+'+bankGain,W/2+164,258,16,'#bfe0ff','right');
  tx('TOTAL IN BANK',W/2-130,282,10,'#7a8a7e');tx(String(bank),W/2+164,282,12,'#bfe0ff','right');
  if(overT>.7){
    if(canReward()&&!bankDbl&&bankGain>0)button(W/2-150,302,300,34,'WATCH AD: DOUBLE BANK (+'+bankGain+')',()=>askReward(()=>{bankDbl=true;bank+=bankGain;bankGain*=2;saveBank();snd.buy();burst(W/2,320,18)}),{sz:11,bd:'#3a8ad0'});
    button(W/2-150,344,300,48,touchMode?'TAP TO TRY AGAIN':'TRY AGAIN',begin,{pulse:1,bd:'#d62828',sz:20});
    button(W/2-150,400,300,36,'BANK UPGRADES',()=>openBank('over'),{bd:'#4aa8ff',sz:14});
    mapSel(444);
    txt('ENTER: RETRY   B: BANK   <>: MAP',W/2,492,10,'#566657');
  }
  muteBtn();
}
function frame(now){
  cv.style.cursor=(mode==='play'&&!touchMode)?'none':'default';
  {const wb=!INF&&(mode==='menu'||mode==='over'||mode==='bank'||mode==='shop'||mode==='pause');if(adsReady&&wb!==bannerOn)setBanner(wb)}
  const dt=Math.min(.033,(now-(frame.l||now))/1000);frame.l=now;btns=[];
  if(mode==='menu'||(mode==='bank'&&bankBack==='menu')){
    menuTick(dt);
    for(let i=UPS.length-1;i>=0;i--){const p=UPS[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=800*dt;p.l-=dt;if(p.l<=0)UPS.splice(i,1)}
    flashT-=dt;toastT-=dt;
    if(mode==='menu')menu();else{drawScene(false);blit();bankUI()}
  }else{
    if(mode==='play'&&!adOpen&&!platPause)update(dt);else T+=mode==='pause'?0:dt;
    if(mode==='over'||(mode==='bank'&&bankBack==='over'))overT+=dt;
    if(mode==='shop')shopT+=dt;
    dispCoins+=(P.coins-dispCoins)*Math.min(1,dt*9);if(Math.abs(P.coins-dispCoins)<.6)dispCoins=P.coins;
    if(mode!=='play'&&coinPulse>0)coinPulse=Math.max(0,coinPulse-dt*3);
    for(let i=UPS.length-1;i>=0;i--){const p=UPS[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=800*dt;p.l-=dt;if(p.l<=0)UPS.splice(i,1)}
    flashT-=dt;toastT-=dt;
    drawScene(true);blit();
    if(mode==='play'||mode==='pause')hud();
    if(mode==='pause'){overlay(.6);txt('PAUSED',W/2,H/2-10,64,'#fff');txt(touchMode?'TAP TO RESUME':'PRESS P OR CLICK',W/2,H/2+34,16,'#ffd25a');
      if(INF)button(W/2-130,H/2+58,260,34,'LEAVE INF MODE',infLeave,{sz:12,bd:'#d62828'});
      if(canReward()&&pauseAdW!==wave&&P.hp<P.max)button(W/2-130,H/2+58,260,34,'WATCH AD: +50 HP',()=>askReward(()=>{pauseAdW=wave;P.hp=Math.min(P.max,P.hp+50);snd.buy();burst(W/2,H/2+75,14)}),{sz:12,bd:'#3a8ad0'})}
    if(mode==='revive'){if(!adOpen&&!adPend){reviveT-=dt;if(reviveT<=0)gameOver()}if(mode==='revive')reviveUI()}
    if(mode==='play'&&P.inv>0&&Math.sin(T*18)>0)txt('SHIELD',W/2,H-24,12,'#7ab8f8');
    if(mode==='shop')shopUI();
    if(mode==='over')overUI();
    if(mode==='bank'){if(bankBack==='over'){overlay(0)}bankUI()}
  }
  infTick();infMsgT-=dt;
  if(INF){tx('INF MODE',W/2,12,9,'#7ab8f8','center');if(infMsgT>0){g.globalAlpha=Math.min(1,infMsgT);txt('INF MODE ON',W/2,84,22,'#7ab8f8');g.globalAlpha=1}}
  requestAnimationFrame(frame);
}
buildSprites();buildSprites2();genWorld();menuInit();buildShop();adInit();
requestAnimationFrame(frame);
globalThis.__dl={start:()=>begin(),mode:()=>mode,st:()=>[P&&P.hp,wave,score,Z&&Z.length],dbg:{P:()=>P,Z:()=>Z,C:()=>C,META,bank:()=>bank,addBank:n=>{bank+=n},clear:()=>{for(const z of Z)z.hp=0;toSpawn=0},shop:()=>SHOP,openShop:()=>{if(mode==='play')openShop()},ft:()=>FT.length,mk:(t,x,y)=>{const z=mkZ(t,x,y);Z.push(z);return z},TR:()=>TR,combo:()=>combo}};
})();
