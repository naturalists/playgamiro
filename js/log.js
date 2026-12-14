/* Sends errors, warnings and ad debug lines to Discord through /api/log. Load this before every other script. */
(function(){
 if(window.__pgLog)return;window.__pgLog=1;
 var AD_DEBUG=true;          // false = only errors and warnings, no step-by-step ad lines
 var MAX=20;                 // most messages one visitor's tab can send
 var Q=[],seen={},timer=0,start=Date.now(),mem={};
 function store(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){if(v===undefined)return mem[k];mem[k]=v}}
 var sid=store("pg_sid")||Math.random().toString(36).slice(2,8);store("pg_sid",sid);
 function str(a){try{if(a&&a.message)return a.name+": "+a.message+(a.stack?"\n"+a.stack.split("\n").slice(0,4).join("\n"):"");
  return typeof a==="object"?JSON.stringify(a):String(a)}catch(e){return "[unreadable]"}}
 function add(type,args){
  var msg=Array.prototype.map.call(args,str).join(" ").slice(0,500),k=type+msg;
  if(seen[k])return;seen[k]=1;
  Q.push("+"+((Date.now()-start)/1000).toFixed(1)+"s "+type+" "+msg);
  if(!timer)timer=setTimeout(flush,4000)}
 function flush(){
  clearTimeout(timer);timer=0;if(!Q.length)return;
  var n=+store("pg_logn")||0;if(n>=MAX){Q=[];return}store("pg_logn",n+1);
  var lines=Q.shift();while(Q.length&&lines.length+Q[0].length<1500)lines+="\n"+Q.shift();
  try{fetch("/api/log",{method:"POST",keepalive:true,body:JSON.stringify({sid:sid,page:location.pathname+location.search,
   ua:navigator.userAgent,screen:innerWidth+"x"+innerHeight,lines:lines})}).catch(function(){})}catch(e){}
  if(Q.length)timer=setTimeout(flush,4000)}
 ["error","warn","log","info"].forEach(function(n){var orig=console[n];console[n]=function(){
  orig.apply(console,arguments);
  if(n==="error"||n==="warn"||(AD_DEBUG&&/^\[(game-)?ads\]/.test(arguments[0])))add(n.toUpperCase(),arguments)}});
 addEventListener("error",function(e){var t=e.target;
  if(t&&t!==window)add("LOAD-FAIL",[t.tagName+" "+(t.src||t.href||"")]);
  else add("CRASH",[e.message+" at "+e.filename+":"+e.lineno+":"+e.colno,e.error||""])},true);
 addEventListener("unhandledrejection",function(e){add("PROMISE",[e.reason])});
 addEventListener("pagehide",flush);
})();
