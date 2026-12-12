const RUN={};
const KEY={ArrowLeft:"L",ArrowRight:"R",ArrowUp:"U",ArrowDown:"D",a:"L",d:"R",w:"U",s:"D"};
const keys=f=>addEventListener("keydown",e=>{const k=KEY[e.key.length==1?e.key.toLowerCase():e.key];if(k){e.preventDefault();f(k)}});
function swipe(el,f){let sx,sy;el.addEventListener("touchstart",e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 el.addEventListener("touchend",e=>{const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;f(Math.abs(dx)>Math.abs(dy)?(dx<0?"L":"R"):(dy<0?"U":"D"))},{passive:true})}

RUN.snake=(el,ui)=>{
 const c=document.createElement("canvas");c.width=c.height=400;el.append(c);
 const x=c.getContext("2d"),V={L:{x:-1,y:0},R:{x:1,y:0},U:{x:0,y:-1},D:{x:0,y:1}};
 let s,d,nd,f,n,over;
 const rnd=()=>Math.random()*20|0;
 function food(){do f={x:rnd(),y:rnd()};while(s.some(p=>p.x==f.x&&p.y==f.y))}
 function reset(){s=[{x:10,y:10},{x:9,y:10},{x:8,y:10}];d=nd=V.R;n=0;over=false;food();ui.score(0);ui.msg("");draw()}
 function turn(k){const v=V[k];if(!(v.x==-d.x&&v.y==-d.y))nd=v}
 function step(){if(over)return;d=nd;const h={x:s[0].x+d.x,y:s[0].y+d.y};
  if(h.x<0||h.y<0||h.x>19||h.y>19||s.some(p=>p.x==h.x&&p.y==h.y)){over=true;ui.msg("Game over. Press Restart to try again.");return}
  s.unshift(h);if(h.x==f.x&&h.y==f.y){ui.score(++n);food()}else s.pop();draw()}
 function draw(){x.fillStyle="#141b4d";x.fillRect(0,0,400,400);x.fillStyle="#ff4b3e";x.fillRect(f.x*20+2,f.y*20+2,16,16);
  s.forEach((p,i)=>{x.fillStyle=i?"#2dbb7f":"#ffc933";x.fillRect(p.x*20+1,p.y*20+1,18,18)})}
 keys(turn);swipe(el,turn);setInterval(step,110);reset();return{restart:reset}};

RUN["2048"]=(el,ui)=>{
 const b=document.createElement("div");b.className="g2048";el.append(b);
 let g,n;
 const add=()=>{const e=[];g.forEach((v,i)=>v||e.push(i));if(e.length)g[e[Math.random()*e.length|0]]=Math.random()<.9?2:4};
 const can=()=>g.includes(0)||g.some((v,i)=>(i%4<3&&v==g[i+1])||(i<12&&v==g[i+4]));
 function draw(){b.innerHTML=g.map(v=>`<i${v?` style="background:hsl(${(Math.log2(v)*34+20)%360} 85% 62%)"`:""}>${v||""}</i>`).join("")}
 function line(a){a=a.filter(Boolean);for(let i=0;i<a.length-1;i++)if(a[i]==a[i+1]){a[i]*=2;n+=a[i];a.splice(i+1,1)}while(a.length<4)a.push(0);return a}
 function move(k){if(!can())return;const o=g.join(),m="LRUD".indexOf(k);
  for(let i=0;i<4;i++){const ix=[0,1,2,3].map(j=>m<2?i*4+j:j*4+i);let a=ix.map(q=>g[q]);if(m%2)a.reverse();a=line(a);if(m%2)a.reverse();ix.forEach((q,j)=>g[q]=a[j])}
  if(g.join()!=o){add();ui.score(n)}draw();if(!can())ui.msg("No moves left. Press Restart.")}
 function reset(){g=Array(16).fill(0);n=0;add();add();ui.score(0);ui.msg("");draw()}
 keys(move);swipe(el,move);reset();return{restart:reset}};

RUN.memory=(el,ui)=>{
 const b=document.createElement("div");b.className="mem";el.append(b);
 let c,ok,fl,mv,lock;
 const up=i=>ok.has(i)||fl.includes(i);
 function draw(){b.innerHTML=c.map((v,i)=>`<button data-i="${i}" aria-label="Card ${i+1}"${up(i)?' class="up"':""}>${up(i)?v:"?"}</button>`).join("")}
 function reset(){const e=["🍎","🚀","🎲","🐱","🌈","⚡","🎧","🍕"];c=[...e,...e].sort(()=>Math.random()-.5);ok=new Set;fl=[];mv=0;lock=false;ui.score(0);ui.msg("Moves: 0");draw()}
 b.onclick=e=>{const i=+e.target.dataset.i;if(lock||isNaN(i)||up(i))return;fl.push(i);draw();
  if(fl.length<2)return;mv++;const[p,q]=fl;
  if(c[p]==c[q]){ok.add(p).add(q);fl=[];draw();ui.msg("Moves: "+mv);if(ok.size==16){ui.score(Math.max(10,200-mv*8));ui.msg("You found every pair in "+mv+" moves!")}}
  else{lock=true;ui.msg("Moves: "+mv);setTimeout(()=>{fl=[];lock=false;draw()},700)}};
 reset();return{restart:reset}};

RUN.tictactoe=(el,ui)=>{
 const b=document.createElement("div");b.className="ttt";el.append(b);
 const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 let g,w=0,over;
 const win=s=>{for(const[p,q,r]of L)if(s[p]&&s[p]==s[q]&&s[p]==s[r])return s[p]};
 function mm(s,p){const v=win(s);if(v)return v=="O"?1:-1;if(!s.includes(""))return 0;let r=p=="O"?-2:2;
  s.forEach((c,i)=>{if(c)return;s[i]=p;const t=mm(s,p=="O"?"X":"O");s[i]="";r=p=="O"?Math.max(r,t):Math.min(r,t)});return r}
 function ai(){const e=[];g.forEach((c,i)=>c||e.push(i));let m=e[Math.random()*e.length|0];
  if(Math.random()>.25){let bs=-2;e.forEach(i=>{g[i]="O";const t=mm(g,"X");g[i]="";if(t>bs){bs=t;m=i}})}g[m]="O"}
 function end(){const v=win(g);if(!v&&g.includes(""))return false;over=true;
  if(v=="X"){ui.score(++w);ui.msg("You win! 🎉")}else ui.msg(v?"The computer wins.":"It is a draw.");return true}
 function draw(){b.innerHTML=g.map((v,i)=>`<button data-i="${i}" aria-label="Square ${i+1}">${v}</button>`).join("")}
 b.onclick=e=>{const i=+e.target.dataset.i;if(over||isNaN(i)||g[i])return;g[i]="X";if(!end()){ai();end()}draw()};
 function reset(){g=Array(9).fill("");over=false;ui.msg("Your move. You are X.");draw()}
 reset();return{restart:reset}};
