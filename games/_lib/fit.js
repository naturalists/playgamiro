/* Shrinks a game that is bigger than its frame, so nothing is cut off. */
(function(){var z=1,t;
function span(){var b=document.body,x0=0,y0=0,x1=innerWidth,y1=innerHeight,e=b.getElementsByTagName("*"),i,r,s;
 for(i=0;i<e.length;i++){s=getComputedStyle(e[i]);if((s.position!=="static"&&s.position!=="relative")||s.visibility==="hidden")continue;
  r=e[i].getBoundingClientRect();if(!r.width||!r.height||r.left>=innerWidth||r.top>=innerHeight*2)continue;
  x0=Math.min(x0,r.left);y0=Math.min(y0,r.top);x1=Math.max(x1,r.right);y1=Math.max(y1,r.bottom)}
 return Math.min(innerWidth/(x1-x0),innerHeight/(y1-y0))}
function step(n){var b=document.body;if(!b||document.documentElement.hasAttribute("data-nofit"))return;var k=span();if(k<.98&&z>.5){z=Math.max(.5,z*k*.99);b.style.zoom=z;b.style.minHeight=(100/z)+"vh";if(n<3)step(n+1)}}
function later(){clearTimeout(t);t=setTimeout(function(){step(0)},250)}
addEventListener("load",function(){later();setTimeout(later,900)});addEventListener("click",later,true);
addEventListener("resize",function(){z=1;document.body.style.zoom="";document.body.style.minHeight="";later()})})();
