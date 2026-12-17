import * as THREE from 'three';

const T = THREE, S = {battery:true,sports:false};
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch-device');

const K={};
var st={bat:100,hp:100,spd:0,alt:0,hdg:Math.PI,vx:0,vy:0,vz:0,crashed:false,crashVy:0};

const sc = new T.Scene();
sc.background = new T.Color(0x87b8d9);
sc.fog = new T.Fog(0x87b8d9,180,850);

const cam = new T.PerspectiveCamera(70, innerWidth/innerHeight, 0.1, 2000);
cam.position.set(0,20,30);
const ren = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
ren.setSize(innerWidth,innerHeight);
ren.setPixelRatio(Math.min(devicePixelRatio,2));
ren.toneMapping = T.ACESFilmicToneMapping;
ren.toneMappingExposure = 1.1;
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
document.body.insertBefore(ren.domElement, document.body.firstChild);

const amb = new T.AmbientLight(0x8899aa,0.5); sc.add(amb);
const hemi = new T.HemisphereLight(0x87ceeb,0x3a2a1a,0.6); sc.add(hemi);
const sun = new T.DirectionalLight(0xffeedd,1.6);
sun.position.set(80,120,50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left = -200;
sun.shadow.camera.right = 200;
sun.shadow.camera.top = 200;
sun.shadow.camera.bottom = -200;
sun.shadow.camera.far = 400;
sun.shadow.bias = -0.001;
sc.add(sun); sc.add(sun.target);
const fill = new T.DirectionalLight(0x88ccff,0.3);
fill.position.set(-50,30,-60); sc.add(fill);

(function(){
  const c=document.createElement('canvas');c.width=4;c.height=512;
  const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#1a3a6a');g.addColorStop(0.3,'#5b96d0');
  g.addColorStop(0.55,'#a8cde6');g.addColorStop(0.75,'#dcedf2');
  g.addColorStop(0.87,'#f2f3e4');g.addColorStop(1,'#eef6e0');
  ctx.fillStyle=g;ctx.fillRect(0,0,4,512);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const skyMat=new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false});
  window.__SKYMAT=skyMat;
  sc.add(new T.Mesh(new T.SphereGeometry(700,32,20),skyMat));
})();

(function(){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const ctx=c.getContext('2d');
  for(let i=0;i<12;i++){const x=40+Math.random()*176,y=50+Math.random()*40,r=22+Math.random()*30;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(255,255,255,0.95)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  const tex=new T.CanvasTexture(c);const C=[];
  for(let i=0;i<30;i++){const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:0.8,depthWrite:false,fog:false}));
    const a=Math.random()*Math.PI*2,r=60+Math.random()*350;
    s.position.set(Math.cos(a)*r,20+Math.random()*40,Math.sin(a)*r);
    const sc2=30+Math.random()*60;s.scale.set(sc2,sc2*0.5,1);sc.add(s);C.push(s);}
  window.__C=C;
})();

function th(x,z){
  const d=Math.sqrt(x*x+z*z);
  let h=Math.sin(x*0.03)*Math.cos(z*0.035)*4+Math.sin(x*0.08+z*0.1)*6+Math.cos(x*0.02-z*0.025)*2.5;
  const f=Math.min(1,Math.max(0,(d-20)/30));h*=f;
  if(z<-150)h+=Math.min(0,(-z-150)/80)*-3;
  return h;
}

const dummy=new T.Object3D();

(function(){
  const geo=new T.PlaneGeometry(1000,1000,150,150);
  const pa=geo.attributes.position;
  for(let i=0;i<pa.count;i++)pa.setZ(i,th(pa.getX(i),pa.getY(i)));
  geo.computeVertexNormals();
  (()=>{const c=document.createElement('canvas');c.width=512;c.height=512;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#4f7f2f';ctx.fillRect(0,0,512,512);
    for(let i=0;i<20;i++){const x=Math.random()*512,y=Math.random()*512,r=30+Math.random()*80;
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,Math.random()>0.5?'rgba(60,85,35,0.4)':'rgba(120,140,70,0.3)');
      g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    for(let i=0;i<12000;i++){const x=Math.random()*512,y=Math.random()*512,sh=30+Math.random()*70;
      ctx.fillStyle=`rgba(${55+sh*0.3},${100+sh*0.55},${35+sh*0.2},0.45)`;ctx.fillRect(x,y,1.4,1.4);}
    const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(40,40);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:0.95,metalness:0}));
    m.rotation.x=-Math.PI/2;m.receiveShadow=true;sc.add(m);})();
})();

(function(){
  const c=document.createElement('canvas');c.width=256;c.height=256;
  const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'#1a6a9a');g.addColorStop(0.5,'#2a8aba');g.addColorStop(1,'#3a9aba');
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
  for(let i=0;i<400;i++){ctx.fillStyle=`rgba(180,220,240,${0.05+Math.random()*0.1})`;ctx.fillRect(Math.random()*256,Math.random()*256,2+Math.random()*4,1);}
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(10,10);
  const w=new T.Mesh(new T.PlaneGeometry(600,350),new T.MeshStandardMaterial({map:tex,color:0x2a8aba,roughness:0.2,metalness:0.4,transparent:true,opacity:0.92}));
  w.rotation.x=-Math.PI/2;w.position.set(0,-2.5,-300);sc.add(w);
})();

const COL=[],COL2=[];
function addCol(p,r){COL.push({pos:p.clone(),rad:r});COL2.push(p.clone());}

(function(){
  const c=document.createElement('canvas');c.width=256;c.height=256;
  const ctx=c.getContext('2d');ctx.fillStyle='#d4c495';ctx.fillRect(0,0,256,256);
  for(let i=0;i<2000;i++){const sh=180+Math.random()*50;
    ctx.fillStyle=`rgba(${sh},${sh-20},${sh-60},0.3)`;ctx.fillRect(Math.random()*256,Math.random()*256,1,1);}
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(6,6);tex.colorSpace=T.SRGBColorSpace;
  const s=new T.Mesh(new T.PlaneGeometry(400,200),new T.MeshStandardMaterial({map:tex,roughness:0.95,metalness:0}));
  s.rotation.x=-Math.PI/2;s.position.set(0,-0.3,-380);s.receiveShadow=true;sc.add(s);
})();

(function palms(){
  function bp(){const g=new T.Group();
    const tr=new T.Mesh(new T.CylinderGeometry(0.15,0.25,3+Math.random()*2,8),new T.MeshStandardMaterial({color:0x6b4a2a,roughness:0.9}));
    tr.position.y=1.5+Math.random();tr.castShadow=true;g.add(tr);
    const fm=new T.MeshStandardMaterial({color:0x2a6a1a,roughness:0.8});
    for(let i=0;i<8;i++){const a=(i/8)*Math.PI*2+Math.random()*0.3;
      const f=new T.Mesh(new T.ConeGeometry(0.08,1.8+Math.random()*0.6,4),fm);
      f.position.set(0,3.5+Math.random()*0.8,0);f.rotation.x=0.8+Math.random()*0.5;f.rotation.z=a;f.castShadow=true;g.add(f);}
    return g;}
  for(let i=0;i<40;i++){const a=Math.random()*Math.PI*2,r=30+Math.random()*260;
    const x=Math.cos(a)*r*0.8,z=-320+Math.sin(a)*r*0.6;
    if(z>-140||z<-450||Math.abs(x)>180)continue;
    const p=bp(),s=0.6+Math.random()*0.8;p.scale.setScalar(s);
    p.position.set(x,th(x,z),z);sc.add(p);addCol(new T.Vector3(x,th(x,z)+1.5*s,z),1.2*s);}
})();

function makeB(w,d,h,c,r){const g=new T.Group();
  const m=new T.MeshStandardMaterial({color:c||0x8a9aaa,roughness:0.4,metalness:0.1});
  const wl=new T.Mesh(new T.BoxGeometry(w,h,d),m);wl.position.y=h/2;wl.castShadow=true;wl.receiveShadow=true;g.add(wl);
  if(r!==false){const rm=new T.Mesh(new T.BoxGeometry(w,0.3,d),new T.MeshStandardMaterial({color:0x4a4a4a,roughness:0.6}));
    rm.position.y=h+0.15;g.add(rm);}
  const wm=new T.MeshStandardMaterial({color:0xffffcc,emissive:0xffff88,emissiveIntensity:0.05});
  for(let i=0;i<Math.floor(h/2.5);i++)for(let j=-1;j<=1;j+=2)if(Math.random()>0.5){
    const wn=new T.Mesh(new T.PlaneGeometry(0.5,0.7),wm);
    wn.position.set(j*w*0.25,1.5+i*2.5,d/2+0.01);g.add(wn);}
  return g;}

(function city(){
  for(let gx=-10;gx<=10;gx++)for(let gz=-10;gz<=10;gz++){
    const cx=gx*30,cz=gz*30;
    if(Math.abs(cx)>280||Math.abs(cz)>280)continue;
    if(Math.abs(cx)<20&&Math.abs(cz)<20)continue;
    if(Math.random()<0.08)continue;
    const w=3+Math.random()*8,d=3+Math.random()*8,h=4+Math.random()*18;
    const c2=new T.Color().setHSL(0.55+Math.random()*0.15,0.1+Math.random()*0.2,0.5+Math.random()*0.3);
    const b=makeB(w,d,h,c2.getHex(),h<8);const gy=th(cx,cz);
    b.position.set(cx,gy,cz);sc.add(b);
    addCol(new T.Vector3(cx,gy+h/2,cz),Math.max(w,d,h)*0.4);}
  for(let i=0;i<20;i++){const a=Math.random()*Math.PI*2,r=30+Math.random()*120;
    const car=new T.Mesh(new T.BoxGeometry(0.6,0.25,1.2),new T.MeshStandardMaterial({color:new T.Color().setHSL(Math.random(),0.7,0.4).getHex(),roughness:0.4,metalness:0.3}));
    car.position.set(Math.cos(a)*r,th(Math.cos(a)*r,Math.sin(a)*r)+0.12,Math.sin(a)*r);
    car.rotation.y=a+Math.PI/2;sc.add(car);}
})();

(function town(){
  for(let gx=-6;gx<=6;gx++)for(let gz=-6;gz<=6;gz++){
    if(Math.random()<0.15)continue;
    const cx=350+gx*25,cz=350+gz*25;
    if(Math.random()<0.2)continue;
    const w=5+Math.random()*6,d=5+Math.random()*6,h=Math.random()<0.3?8+Math.random()*10:3+Math.random()*5;
    const c2=new T.Color().setHSL(0.5+Math.random()*0.2,0.1+Math.random()*0.2,0.5+Math.random()*0.3);
    const b=makeB(w,d,h,c2.getHex(),h<8);const gy=th(cx,cz);
    b.position.set(cx,gy,cz);sc.add(b);
    addCol(new T.Vector3(cx,gy+h/2,cz),Math.max(w,d,h)*0.35);}
})();

(function village(){
  const cl=[0xe8ddd0,0xd4c8b8,0xf0e8d8,0xc8b8a8,0xe0d0c0],rf=[0x8a3a1a,0x6a2a0a,0x5a3a2a,0x7a4a2a,0x9a4a2a];
  for(let i=0;i<20;i++){const a=Math.random()*Math.PI*2,r=15+Math.random()*130;
    const x=-350+Math.cos(a)*r,z=350+Math.sin(a)*r,h=2+Math.random()*1.5;
    const hg=new T.Group();
    const wl=new T.Mesh(new T.BoxGeometry(2.5+Math.random()*1.5,h,2.5+Math.random()*1.5),new T.MeshStandardMaterial({color:cl[Math.floor(Math.random()*cl.length)],roughness:0.7}));
    wl.position.y=h/2;wl.castShadow=true;wl.receiveShadow=true;hg.add(wl);
    const rf2=new T.Mesh(new T.ConeGeometry(2.8,1.5,4),new T.MeshStandardMaterial({color:rf[Math.floor(Math.random()*rf.length)],roughness:0.8}));
    rf2.position.y=h+0.75;rf2.rotation.y=Math.PI/4;rf2.castShadow=true;hg.add(rf2);
    const s=0.7+Math.random()*0.6;hg.scale.setScalar(s);
    hg.position.set(x,th(x,z),z);hg.rotation.y=Math.random()*Math.PI*2;sc.add(hg);
    addCol(new T.Vector3(x,th(x,z)+1.2*s,z),2*s);}
})();

(function roads(){
  const rm=new T.MeshStandardMaterial({color:0x3a3a3a,roughness:0.9});
  function rd(x1,z1,x2,z2,w){const mx=(x1+x2)/2,mz=(z1+z2)/2;
    const dx=x2-x1,dz=z2-z1,l=Math.sqrt(dx*dx+dz*dz);
    const r=new T.Mesh(new T.PlaneGeometry(w,l),rm);
    r.rotation.x=-Math.PI/2;r.position.set(mx,th(mx,mz)+0.03,mz);
    r.rotation.z=-Math.atan2(dx,dz);r.receiveShadow=true;sc.add(r);}
  rd(0,0,350,350,4);rd(0,0,-350,350,4);rd(0,0,0,-320,5);
  rd(0,0,380,-80,3);rd(0,0,80,380,3);rd(0,0,-380,80,3);
  rd(0,0,-350,-350,3);rd(0,0,350,-350,3);
  const rr=new T.Mesh(new T.RingGeometry(185,188,48),rm);
  rr.rotation.x=-Math.PI/2;rr.position.set(0,th(0,0),0);rr.receiveShadow=true;sc.add(rr);
})();

(function trees(){
  const tm=new T.MeshStandardMaterial({color:0x3f6b2a,roughness:0.85});
  const tkm=new T.MeshStandardMaterial({color:0x5b4028,roughness:0.9});
  const lg=new T.ConeGeometry(2.5,5,8),tg=new T.CylinderGeometry(0.2,0.35,3.5,8);
  const TN=2500;const lt=new T.InstancedMesh(lg,tm,TN),tt=new T.InstancedMesh(tg,tkm,TN);
  lt.castShadow=true;lt.receiveShadow=true;tt.castShadow=true;tt.receiveShadow=true;
  let pl=0,at=0;
  while(pl<TN&&at<TN*8){at++;const x=(Math.random()-0.5)*880,z=(Math.random()-0.5)*880;
    if(Math.sqrt(x*x+z*z)<195)continue;
    if(z<-140&&z>-450&&Math.abs(x)<180)continue;
    if(Math.sqrt((x+350)**2+(z-350)**2)<150)continue;
    if(Math.sqrt((x-350)**2+(z-350)**2)<130)continue;
    const y=th(x,z),s=0.4+Math.random()*0.8;
    dummy.position.set(x,y+4*s,z);dummy.scale.setScalar(s);dummy.rotation.y=Math.random()*Math.PI*2;
    dummy.updateMatrix();lt.setMatrixAt(pl,dummy.matrix);
    dummy.position.set(x,y+0.1,z);dummy.scale.setScalar(s);dummy.updateMatrix();tt.setMatrixAt(pl,dummy.matrix);
    addCol(new T.Vector3(x,y+2*s,z),1.5*s);pl++;}
  lt.count=pl;tt.count=pl;lt.instanceMatrix.needsUpdate=true;tt.instanceMatrix.needsUpdate=true;
  sc.add(lt,tt);
  const rkm=new T.MeshStandardMaterial({color:0x8b8d87,roughness:0.95});
  const rkg=new T.DodecahedronGeometry(0.8,0);const RN=1000;
  const rm2=new T.InstancedMesh(rkg,rkm,RN);rm2.castShadow=true;rm2.receiveShadow=true;
  for(let i=0;i<RN;i++){const x=(Math.random()-0.5)*880,z=(Math.random()-0.5)*880;
    if(Math.sqrt(x*x+z*z)<190)continue;
    if(z<-140&&z>-450&&Math.abs(x)<180)continue;
    const y=th(x,z),s=0.2+Math.random()*1.2;
    dummy.position.set(x,y+s*0.4,z);dummy.scale.setScalar(s);
    dummy.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
    dummy.updateMatrix();rm2.setMatrixAt(i,dummy.matrix);
    addCol(new T.Vector3(x,y+s*0.4,z),s*0.5);}
  sc.add(rm2);
})();

(function bushes(){
  const bm=new T.MeshStandardMaterial({color:0x3a6a2a,roughness:0.85});
  const bg=new T.SphereGeometry(0.3,5,5);bg.scale(1,0.5,1);
  const BN=3000;const bm2=new T.InstancedMesh(bg,bm,BN);
  bm2.castShadow=true;bm2.receiveShadow=true;let pl=0;
  for(let i=0;i<BN;i++){const x=(Math.random()-0.5)*880,z=(Math.random()-0.5)*880;
    if(Math.sqrt(x*x+z*z)<195)continue;
    if(z<-140&&z>-450&&Math.abs(x)<180)continue;
    if(Math.sqrt((x+350)**2+(z-350)**2)<150)continue;
    if(Math.sqrt((x-350)**2+(z-350)**2)<130)continue;
    const y=th(x,z),s=0.3+Math.random()*0.6;
    dummy.position.set(x,y+s*0.2,z);dummy.scale.setScalar(s);
    dummy.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
    dummy.updateMatrix();bm2.setMatrixAt(pl,dummy.matrix);
    addCol(new T.Vector3(x,y+s*0.2,z),s*0.3);pl++;}
  bm2.count=pl;bm2.instanceMatrix.needsUpdate=true;sc.add(bm2);
})();

(function ind(){
  function sb(x,z){return th(x,z);}
  function sf(cx,cz){const g=new T.Group();
    const pm=new T.MeshStandardMaterial({color:0x14213a,roughness:0.25,metalness:0.5});
    const fm2=new T.MeshStandardMaterial({color:0xb9bdb2,roughness:0.5,metalness:0.3});
    const pg=new T.BoxGeometry(2.5,0.08,1.5);
    for(let r=0;r<10;r++)for(let c=0;c<12;c++){const x=cx+c*3.8,z=cz+r*3.8,y=sb(x,z);
      const leg=new T.Mesh(new T.CylinderGeometry(0.04,0.04,0.8,6),fm2);
      leg.position.set(x,y+0.4,z);leg.castShadow=true;g.add(leg);
      const pn=new T.Mesh(pg,pm);pn.position.set(x,y+0.85,z);pn.rotation.x=-0.3;pn.castShadow=true;g.add(pn);}
    return g;}
  function fm(cx,cz){const g=new T.Group();
    const fmat=new T.MeshStandardMaterial({color:0xcdb35c,roughness:0.9});
    const fg=new T.Mesh(new T.CircleGeometry(40,32),fmat);
    fg.rotation.x=-Math.PI/2;fg.position.set(cx,sb(cx,cz)+0.03,cz);fg.receiveShadow=true;g.add(fg);
    const am1=new T.MeshStandardMaterial({color:0xf4f1e8,roughness:0.8}),am2=new T.MeshStandardMaterial({color:0x2a2723,roughness:0.8});
    for(let i=0;i<8;i++){const a=Math.random()*Math.PI*2,r=Math.random()*30;
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,y=sb(x,z);
      const an=new T.Group();const bd=new T.Mesh(new T.CapsuleGeometry(0.35,0.6,4,8),am1);
      bd.rotation.z=Math.PI/2;bd.position.y=0.4;bd.castShadow=true;an.add(bd);
      const hd=new T.Mesh(new T.SphereGeometry(0.15,8,8),am1);hd.position.set(0.4,0.5,0);an.add(hd);
      const lg=new T.CylinderGeometry(0.04,0.04,0.35,6);
      [[-0.2,0.15],[0.2,0.15],[-0.2,-0.15],[0.2,-0.15]].forEach(([lx,lz]) => {const l=new T.Mesh(lg,am2);l.position.set(lx,0.17,lz);an.add(l);});
      an.rotation.y=Math.random()*Math.PI*2;an.position.set(x,y,z);an.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.add(an);}
    return g;}
  function of(cx,cz){const g=new T.Group();
    const sm=new T.MeshStandardMaterial({color:0x3b3f3a,roughness:0.5,metalness:0.5});
    const rm2=new T.MeshStandardMaterial({color:0x8a2e1f,roughness:0.5,metalness:0.3});
    const dm=new T.MeshStandardMaterial({color:0x8a6a45,roughness:0.95});
    const patch=new T.Mesh(new T.CircleGeometry(45,32),dm);
    patch.rotation.x=-Math.PI/2;patch.position.set(cx,sb(cx,cz)+0.03,cz);patch.receiveShadow=true;g.add(patch);
    for(let i=0;i<7;i++){const a=(i/7)*Math.PI*2,x=cx+Math.cos(a)*28,z=cz+Math.sin(a)*28,y=sb(x,z);
      const base=new T.Group();const st=new T.Mesh(new T.BoxGeometry(0.35,2,0.35),sm);
      st.position.set(0,1,0);st.castShadow=true;base.add(st);
      const beam=new T.Group();beam.position.set(0,2,0);
      const arm=new T.Mesh(new T.BoxGeometry(3.2,0.2,0.2),rm2);arm.position.set(0.7,0,0);arm.castShadow=true;beam.add(arm);
      const cnt=new T.Mesh(new T.SphereGeometry(0.35,8,8),sm);cnt.position.set(-1.5,0,0);beam.add(cnt);
      base.add(beam);const hd=new T.Mesh(new T.CylinderGeometry(0.06,0.06,1.5,8),sm);
      hd.position.set(2.2,1.25,0);base.add(hd);base.position.set(x,y,z);base.userData={beam:beam,phase:Math.random()*Math.PI*2};
      g.add(base);addCol(new T.Vector3(x,y+1.5,z),2);}
    return g;}
  function mn(cx,cz){const g=new T.Group();
    const dm=new T.MeshStandardMaterial({color:0xa85a3a,roughness:0.95});
    for(let r=0;r<3;r++){const rr=45-r*10;
      const str=new T.Mesh(new T.CylinderGeometry(rr,rr+5,2,32),dm);
      str.position.set(cx,sb(cx,cz)-r*2,cz);str.receiveShadow=true;str.castShadow=true;g.add(str);}
    const tm2=new T.MeshStandardMaterial({color:0xe0a72c,roughness:0.5,metalness:0.2});
    for(let i=0;i<5;i++){const a=Math.random()*Math.PI*2,x=cx+Math.cos(a)*28,z=cz+Math.sin(a)*28;
      const tk=new T.Mesh(new T.BoxGeometry(2.5,1.2,1.2),tm2);
      tk.position.set(x,sb(cx,cz)-4+0.6,z);tk.rotation.y=Math.random()*Math.PI*2;tk.castShadow=true;g.add(tk);}
    return g;}
  function h2(cx,cz){const g=new T.Group();
    const pm2=new T.MeshStandardMaterial({color:0xcfd0c8,roughness:0.85});
    const pad=new T.Mesh(new T.CircleGeometry(35,32),pm2);
    pad.rotation.x=-Math.PI/2;pad.position.set(cx,sb(cx,cz)+0.02,cz);pad.receiveShadow=true;g.add(pad);
    const tm3=new T.MeshStandardMaterial({color:0xf2f4ee,roughness:0.3,metalness:0.3});
    [[-12,-10],[-4,-13],[6,-10],[14,-13],[20,-5]].forEach(([dx,dz]) => {
      const x=cx+dx,z=cz+dz,y=sb(x,z);
      const tk=new T.Mesh(new T.CylinderGeometry(2.5,2.5,8,16),tm3);
      tk.position.set(x,y+4,z);tk.castShadow=true;g.add(tk);
      const cp=new T.Mesh(new T.SphereGeometry(2.5,16,10,0,Math.PI*2,0,Math.PI/2),tm3);
      cp.position.set(x,y+8,z);g.add(cp);});
    return g;}
  sc.add(sf(380,-80));sc.add(fm(80,380));sc.add(of(-380,80));sc.add(mn(-350,-350));sc.add(h2(350,-350));
})();

(function pads(){
  const bm=new T.MeshStandardMaterial({color:0x1c2a14,roughness:0.5,metalness:0.3});
  const gm=new T.MeshStandardMaterial({color:0xa3e05b,roughness:0.4,emissive:0x6fae2e,emissiveIntensity:1.2});
  for(let i=0;i<15;i++){const a=Math.random()*Math.PI*2,r=60+Math.random()*350;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.sqrt(x*x+z*z)<210||z<-140&&z>-450&&Math.abs(x)<180||
      Math.sqrt((x+350)**2+(z-350)**2)<150||Math.sqrt((x-350)**2+(z-350)**2)<130)continue;
    const y=th(x,z);
    const base=new T.Mesh(new T.CylinderGeometry(1.8,2,0.12,20),bm);
    base.position.set(x,y+0.06,z);base.receiveShadow=true;sc.add(base);
    const glow=new T.Mesh(new T.RingGeometry(1.3,1.6,20),gm);
    glow.rotation.x=-Math.PI/2;glow.position.set(x,y+0.12,z);sc.add(glow);}
})();

(function repairCenter(){
  const g=new T.Group();
  const m1=new T.MeshStandardMaterial({color:0x1c2a14,roughness:0.5,metalness:0.3});
  const m2=new T.MeshStandardMaterial({color:0xa3e05b,roughness:0.4,emissive:0x6fae2e,emissiveIntensity:2.0});
  const m3=new T.MeshStandardMaterial({color:0x3a5e2a,roughness:0.3,emissive:0x4a8e1a,emissiveIntensity:1.0});
  const m4=new T.MeshStandardMaterial({color:0x6a8a5a,roughness:0.5,metalness:0.2});
  const pad=new T.Mesh(new T.CylinderGeometry(14,17,0.4,48),m1);
  pad.position.set(0,-0.12,0);pad.receiveShadow=true;g.add(pad);
  const ring=new T.Mesh(new T.RingGeometry(11,14,48),m2);
  ring.rotation.x=-Math.PI/2;ring.position.y=0.04;g.add(ring);
  const glow=new T.Mesh(new T.RingGeometry(10.5,11,48),m3);
  glow.rotation.x=-Math.PI/2;glow.position.y=0.05;g.add(glow);
  const cross=new T.Mesh(new T.BoxGeometry(4,0.15,0.5),new T.MeshStandardMaterial({color:0xcc3333,emissive:0xff2222,emissiveIntensity:0.5}));
  cross.position.y=0.1;g.add(cross);
  const cross2=new T.Mesh(new T.BoxGeometry(0.5,0.15,4),new T.MeshStandardMaterial({color:0xcc3333,emissive:0xff2222,emissiveIntensity:0.5}));
  cross2.position.y=0.1;g.add(cross2);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,cx=Math.cos(a)*14,cz=Math.sin(a)*14;
    const tw=new T.Mesh(new T.CylinderGeometry(0.3,0.5,10,12),m4);
    tw.position.set(cx,5,cz);tw.castShadow=true;g.add(tw);
    for(let j=0;j<3;j++){const ag=new T.Mesh(new T.BoxGeometry(2.5,0.15,0.15),m4);
      ag.position.set(cx+Math.cos(a)*(j+1)*1.8,9+j*1.2,cz+Math.sin(a)*(j+1)*1.8);g.add(ag);}
    const lt2=new T.Mesh(new T.SphereGeometry(0.6,12,12),m2);
    lt2.position.set(cx+Math.cos(a)*6,10.5,cz+Math.sin(a)*6);g.add(lt2);}
  for(let i=0;i<12;i++){const a=(i/12)*Math.PI*2;
    const pl2=new T.Mesh(new T.CylinderGeometry(0.08,0.12,3.5,8),m4);
    pl2.position.set(Math.cos(a)*13,1.75,Math.sin(a)*13);pl2.castShadow=true;g.add(pl2);
    const tp=new T.Mesh(new T.SphereGeometry(0.18,8,8),m2);
    tp.position.set(Math.cos(a)*13,3.5,Math.sin(a)*13);g.add(tp);}
  const bcn=new T.Mesh(new T.CylinderGeometry(0.2,0.35,16,12),m4);
  bcn.position.set(0,8,0);bcn.castShadow=true;g.add(bcn);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;
    const pn2=new T.Mesh(new T.BoxGeometry(2,3,0.08),new T.MeshStandardMaterial({color:0x14213a,roughness:0.25,metalness:0.5}));
    pn2.position.set(Math.cos(a)*2.5,11,Math.sin(a)*2.5);pn2.rotation.y=-a;g.add(pn2);}
  const bg2=new T.Mesh(new T.SphereGeometry(1.2,16,16),m2);bg2.position.set(0,17,0);g.add(bg2);
  g.position.set(0,th(0,0),0);sc.add(g);
  addCol(new T.Vector3(0,th(0,0)+5,0),16);
  window.__RZ={x:0,z:0,rad:18};
})();

(function npcDrones(){
  const dg=new T.Group();
  const bm=new T.MeshStandardMaterial({color:0xcccccc,roughness:0.4,metalness:0.1});
  const am2=new T.MeshStandardMaterial({color:0xaaaacc,roughness:0.4,metalness:0.1});
  const bm2=new T.MeshStandardMaterial({color:0x444444,roughness:0.4,metalness:0.1,side:T.DoubleSide});
  const bdG=new T.SphereGeometry(0.35,10,10);bdG.scale(1,0.5,1.2);
  const bd=new T.Mesh(bdG,bm);bd.position.y=0.18;dg.add(bd);
  [[0.5,0.4],[-0.5,0.4],[0.5,-0.4],[-0.5,-0.4]].forEach(([x,z])=>{
    const a2=new T.Mesh(new T.CylinderGeometry(0.025,0.04,Math.sqrt(x*x+z*z)*0.7,8),am2);
    a2.position.set(x*0.4,0.22,z*0.4);a2.lookAt(new T.Vector3(x,0.22,z));a2.rotateY(Math.PI/2);dg.add(a2);
    const mo=new T.Mesh(new T.CylinderGeometry(0.05,0.07,0.06,10),am2);
    mo.position.set(x,0.25,z);dg.add(mo);
    const b1=new T.Mesh(new T.BoxGeometry(0.18,0.003,0.06),bm2);
    b1.position.set(x,0.28,z);dg.add(b1);
    const b2=b1.clone();b2.rotation.y=Math.PI/2;b2.position.set(x,0.28,z);dg.add(b2);});
  const ND=[];
  for(let i=0;i<8;i++){const d=dg.clone();
    const a=Math.random()*Math.PI*2,r=50+Math.random()*300;
    d.position.set(Math.cos(a)*r,8+Math.random()*25,Math.sin(a)*r);
    d.userData={yaw:Math.random()*Math.PI*2,speed:5+Math.random()*15,alt:8+Math.random()*25,phase:Math.random()*100};
    d.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    sc.add(d);ND.push(d);}
  window.__ND=ND;
})();

const {drone:PD,rotors:ROT}=function(){
  const d=new T.Group();
  const sm=new T.MeshStandardMaterial({color:0xe9e9e4,roughness:0.38,metalness:0.06});
  const sd=new T.MeshStandardMaterial({color:0xc7c8c2,roughness:0.42,metalness:0.08});
  const tm=new T.MeshStandardMaterial({color:0x2b2c2a,roughness:0.4,metalness:0.25});
  const am3=new T.MeshStandardMaterial({color:0xa3e05b,roughness:0.3,metalness:0.15});
  const am4=new T.MeshStandardMaterial({color:0xd8d9d3,roughness:0.4,metalness:0.1});
  const mm=new T.MeshStandardMaterial({color:0x8b8d87,roughness:0.28,metalness:0.5});
  const bm3=new T.MeshStandardMaterial({color:0x3a3b38,roughness:0.4,metalness:0.15,side:T.DoubleSide});
  const blm=new T.MeshStandardMaterial({color:0xe9e9e4,roughness:0.6,metalness:0,transparent:true,opacity:0.16,side:T.DoubleSide});
  const m1=new T.Mesh(new T.SphereGeometry(0.1,28,20),sm);m1.geometry.scale(1,0.62,1.7);m1.position.set(0,0.14,-0.01);d.add(m1);
  const m2=new T.Mesh(new T.SphereGeometry(0.095,28,14,0,Math.PI*2,Math.PI/2,Math.PI/2.3),sd);m2.geometry.scale(1,0.5,1.6);m2.position.set(0,0.1,-0.01);d.add(m2);
  const m3=new T.Mesh(new T.BoxGeometry(0.1,0.018,0.02),tm);m3.position.set(0,0.145,0.145);d.add(m3);
  [-0.028,0.028].forEach(sx=>{const l=new T.Mesh(new T.CylinderGeometry(0.007,0.007,0.012,16),new T.MeshStandardMaterial({color:0x14161a,roughness:0.15,metalness:0.3}));l.rotation.x=Math.PI/2;l.position.set(sx,0.145,0.153);d.add(l);});
  const m4=new T.Mesh(new T.BoxGeometry(0.03,0.006,0.12),am3);m4.position.set(0,0.195,-0.02);d.add(m4);
  [{x:-0.09,z:-0.14,c:0xd6402f},{x:0.09,z:-0.14,c:0xa3e05b}].forEach(l=>{const led=new T.Mesh(new T.SphereGeometry(0.007,10,10),new T.MeshStandardMaterial({color:l.c,roughness:0.3,emissive:l.c,emissiveIntensity:1.5}));led.position.set(l.x,0.13,l.z);d.add(led);});
  [[0.08,0.09],[-0.08,0.09],[0.08,-0.1],[-0.08,-0.1]].forEach(([x,z])=>{const leg=new T.Group();const strut=new T.Mesh(new T.CylinderGeometry(0.009,0.009,0.09,8),am4);strut.rotation.z=(Math.PI/9)*(x>0?1:-1);strut.position.set(x*0.018,0.02,0);leg.add(strut);const foot=new T.Mesh(new T.BoxGeometry(0.045,0.009,0.045),tm);foot.position.set(0,-0.028,0);leg.add(foot);leg.position.set(x,0.04,z);d.add(leg);});
  const ROT=[];
  [{x:0.19,z:0.16},{x:-0.19,z:0.16},{x:0.19,z:-0.17},{x:-0.19,z:-0.17}].forEach(({x,z})=>{const a2=new T.Mesh(new T.CylinderGeometry(0.011,0.016,Math.sqrt(x*x+z*z)*0.92,12),am4);a2.position.set(x*0.46,0.155,z*0.46);a2.lookAt(new T.Vector3(x,0.155,z));a2.rotateY(Math.PI/2);d.add(a2);
    const motorMesh=new T.Mesh(new T.CylinderGeometry(0.023,0.027,0.03,20),mm);motorMesh.position.set(x,0.165,z);d.add(motorMesh);
    const r2=new T.Group();r2.position.set(x,0.183,z);r2.add(new T.Mesh(new T.CylinderGeometry(0.009,0.009,0.014,12),am3));
    for(let j=0;j<2;j++){const sh=new T.Shape();sh.moveTo(0,-0.008);sh.quadraticCurveTo(0.05,-0.012,0.09,-0.003);sh.quadraticCurveTo(0.098,0,0.09,0.003);sh.quadraticCurveTo(0.05,0.012,0,0.008);sh.closePath();
      r2.add(new T.Mesh(new T.ExtrudeGeometry(sh,{depth:0.003,bevelEnabled:false}),bm3).rotateY(j*Math.PI).rotateX(Math.PI/2));}
    r2.add(new T.Mesh(new T.CircleGeometry(0.095,28),blm).rotateX(-Math.PI/2));d.add(r2);ROT.push(r2);});
  d.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return{drone:d,rotors:ROT};
}();

PD.scale.setScalar(1.4);
const rig=new T.Group(),tilt2=new T.Group();
tilt2.add(PD);rig.add(tilt2);sc.add(rig);
rig.position.set(0,th(0,0)+0.35,0);

const debrisMat=new T.MeshStandardMaterial({color:0x2a2723,roughness:0.8});
const fireMat=new T.MeshStandardMaterial({color:0xff7a1a,emissive:0xff5500,emissiveIntensity:2.2,roughness:0.4,transparent:true,opacity:1});
const smokeMat=new T.MeshStandardMaterial({color:0x3a3a38,roughness:1,transparent:true,opacity:0.85});
let expParts=[];
const flash=new T.PointLight(0xffaa55,0,40,2);sc.add(flash);

function spawnExplosion(pos){
  expParts.forEach(p=>sc.remove(p.mesh));expParts=[];
  for(let i=0;i<24;i++){const isF=i<14;
    const g=isF?new T.SphereGeometry(0.1+Math.random()*0.1,8,8):new T.SphereGeometry(0.15+Math.random()*0.18,8,8);
    const m=new T.Mesh(g,(isF?fireMat:smokeMat).clone());m.position.copy(pos);sc.add(m);
    const a=Math.random()*Math.PI*2,u=Math.random()*0.9+0.3,sp=2+Math.random()*3.5;
    expParts.push({mesh:m,vel:new T.Vector3(Math.cos(a)*sp,u*sp,Math.sin(a)*sp),life:0,maxL:isF?0.6+Math.random()*0.4:1.2+Math.random()*0.5,isF});}
  for(let i=0;i<6;i++){const m=new T.Mesh(new T.BoxGeometry(0.06+Math.random()*0.08,0.03,0.03),debrisMat);m.position.copy(pos);sc.add(m);
    const a=Math.random()*Math.PI*2,sp=2.5+Math.random()*4;
    expParts.push({mesh:m,vel:new T.Vector3(Math.cos(a)*sp,1.5+Math.random()*3,Math.sin(a)*sp),spin:new T.Vector3(Math.random()*8,Math.random()*8,Math.random()*8),life:0,maxL:1.4+Math.random()*0.5,isDebris:true});}
  flash.position.copy(pos);flash.intensity=5;
  try{sfxExplosion();}catch(e){}}

function updateExplosion(dt){
  flash.intensity=Math.max(0,flash.intensity-dt*12);
  for(let i=expParts.length-1;i>=0;i--){const p=expParts[i];p.life+=dt;const t=p.life/p.maxL;
    if(t>=1){sc.remove(p.mesh);expParts.splice(i,1);continue;}
    p.vel.y-=9.8*dt*(p.isDebris?1:0.3);p.mesh.position.addScaledVector(p.vel,dt);
    if(p.mesh.position.y<0.02){p.mesh.position.y=0.02;p.vel.y*=-0.3;p.vel.x*=0.8;p.vel.z*=0.8;}
    if(p.spin)p.mesh.rotation.set(p.mesh.rotation.x+p.spin.x*dt,p.mesh.rotation.y+p.spin.y*dt,p.mesh.rotation.z+p.spin.z*dt);
    if(p.isF){const s=1+t*2;p.mesh.scale.setScalar(s);p.mesh.material.opacity=1-t;}
    else if(!p.isDebris){const s=1+t*2.5;p.mesh.scale.setScalar(s);p.mesh.material.opacity=0.85*(1-t);}}}

document.onkeydown=e=>{if(!e.repeat)K[e.code]=true;};
document.onkeyup=e=>{K[e.code]=false;};

const TI={mx:0,my:0,lx:0,ly:0,boost:false};
function makeJoy(zone,knob,onChange){const M=36;let id=null;
  function upd(cx,cy){const r=zone.getBoundingClientRect(),rx=r.left+r.width/2,ry=r.top+r.height/2;
    let dx=cx-rx,dy=cy-ry;const d=Math.hypot(dx,dy);
    if(d>M){dx=(dx/d)*M;dy=(dy/d)*M;}
    knob.style.transform=`translate(${dx}px,${dy}px)`;onChange(dx/M,dy/M);}
  function rel(){id=null;knob.style.transform='translate(0,0)';onChange(0,0);}
  zone.addEventListener('touchstart',e=>{const t=e.changedTouches[0];id=t.identifier;upd(t.clientX,t.clientY);e.preventDefault();},{passive:false});
  zone.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===id){upd(t.clientX,t.clientY);break;}}e.preventDefault();},{passive:false});
  zone.addEventListener('touchend',e=>{for(const t of e.changedTouches){if(t.identifier===id){rel();break;}}});
  zone.addEventListener('touchcancel',e=>{for(const t of e.changedTouches){if(t.identifier===id){rel();break;}}});}
if(isTouch){
  makeJoy(document.getElementById('stickLeft'),document.getElementById('stickLeftKnob'),(x,y)=>{TI.mx=x;TI.my=-y;});
  makeJoy(document.getElementById('stickRight'),document.getElementById('stickRightKnob'),(x,y)=>{TI.lx=x;TI.ly=-y;});
  const bb=document.getElementById('boostBtn');
  bb.addEventListener('touchstart',e=>{TI.boost=true;bb.classList.add('active');e.preventDefault();},{passive:false});
  bb.addEventListener('touchend',()=>{TI.boost=false;bb.classList.remove('active');});
  bb.addEventListener('touchcancel',()=>{TI.boost=false;bb.classList.remove('active');});}

let crashReason='';
const droneR=0.55;

function resetFlight(){
  st={bat:100,hp:100,spd:0,alt:0,hdg:Math.PI,vx:0,vy:0,vz:0,crashed:false,crashVy:0};
  rig.position.set(0,th(0,0)+0.35,0);tilt2.rotation.set(0,0,0);
  PD.visible=true;expParts.forEach(p=>sc.remove(p.mesh));expParts=[];
  document.getElementById('crashScreen').classList.remove('show');
  document.getElementById('restartRaceBtn').style.display='none';
  if(R.active){R.active=false;document.getElementById('raceUI').style.display='none';}
  try{score=0;Mission.cancel();Coins.collected=0;
    for(const c of Coins.list){c.got=false;c.m.visible=true;}
    Game.paused=false;document.getElementById('pauseOverlay').classList.remove('show');}catch(e){}}
window.__restartSim=resetFlight;

(function settingsUI(){
  let settingsOpen=false;
  document.getElementById('settingsBtn').onclick=()=>{
    settingsOpen=!settingsOpen;
    document.getElementById('settingsPanel').classList.toggle('open',settingsOpen);};
  document.getElementById('toggleBattery').onclick=function(){
    S.battery=!S.battery;this.classList.toggle('on',S.battery);};
  document.getElementById('toggleSports').onclick=function(){
    S.sports=!S.sports;this.classList.toggle('on',S.sports);};
  document.addEventListener('click',e=>{
    const sp=document.getElementById('settingsPanel');
    if(settingsOpen&&!sp.contains(e.target)&&e.target.id!=='settingsBtn'){settingsOpen=false;sp.classList.remove('open');}});
})();

var R={active:false,cp:0,ncp:9,time:0,fin:false,pos:0,npcCP:[],npcTimes:[],msg:''};

(function buildCheckpoints(){
  const rt=new T.MeshStandardMaterial({color:0xffdd44,roughness:0.3,emissive:0xffaa00,emissiveIntensity:2.0,transparent:true,opacity:0.9,side:T.DoubleSide});
  R.cpPos=[];
  const pts=[[0,3,0],[50,5,50],[110,7,110],[180,9,180],[260,11,260],[330,12,330],[350,9,370],[280,10,320],[180,8,220],[80,6,120],[0,3,0]];
  R.ncp=pts.length;
  pts.forEach((p,i)=>{
    const ring=new T.Mesh(new T.TorusGeometry(3,0.4,12,24),rt.clone());
    ring.position.set(p[0],th(p[0],p[2])+p[1],p[2]);
    ring.rotation.x=Math.PI/2;sc.add(ring);
    if(i>0){const beam=new T.Mesh(new T.CylinderGeometry(0.05,0.05,4,6),new T.MeshStandardMaterial({color:0xffdd44,emissive:0xffaa00,emissiveIntensity:0.5}));
      beam.position.set(p[0],th(p[0],p[2])+p[1]-2,p[2]);sc.add(beam);}
    R.cpPos.push(p);});
  R.totalCP=R.ncp;
})();

(function buildRaceDrones(){
  const colors=[0xff4444,0x4488ff,0xffaa00,0xff44ff,0x44ffaa];
  const RD=[];
  const bm=new T.MeshStandardMaterial({color:0xcccccc,roughness:0.4,metalness:0.1});
  const am2=new T.MeshStandardMaterial({color:0xaaaacc,roughness:0.4,metalness:0.1});
  const bm2=new T.MeshStandardMaterial({color:0x444444,roughness:0.4,metalness:0.1,side:T.DoubleSide});
  colors.forEach((col,idx)=>{
    const dg=new T.Group();
    const bdG=new T.SphereGeometry(0.3,8,8);bdG.scale(1,0.5,1.2);
    const bd=new T.Mesh(bdG,new T.MeshStandardMaterial({color:col,roughness:0.4,metalness:0.1}));
    bd.position.y=0.15;dg.add(bd);
    [[0.4,0.35],[-0.4,0.35],[0.4,-0.35],[-0.4,-0.35]].forEach(([x,z])=>{
      const a2=new T.Mesh(new T.CylinderGeometry(0.02,0.035,Math.sqrt(x*x+z*z)*0.7,6),am2);
      a2.position.set(x*0.4,0.18,z*0.4);a2.lookAt(new T.Vector3(x,0.18,z));a2.rotateY(Math.PI/2);dg.add(a2);
      const mo=new T.Mesh(new T.CylinderGeometry(0.04,0.06,0.05,8),am2);
      mo.position.set(x,0.2,z);dg.add(mo);
      const b1=new T.Mesh(new T.BoxGeometry(0.15,0.003,0.05),bm2);
      b1.position.set(x,0.23,z);dg.add(b1);
      const b2=b1.clone();b2.rotation.y=Math.PI/2;b2.position.set(x,0.23,z);dg.add(b2);});
    const d=dg.clone();
    const spd=12+Math.random()*8;
    d.position.set(0,th(0,0)+3,0);
    d.userData={spd:spd,cp:0,state:'ready'};
    d.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    sc.add(d);
    RD.push(d);
    R.npcCP.push(0);R.npcTimes.push(0);});
  window.__RD=RD;
})();

function startRace(){
  R.active=true;R.cp=0;R.time=-3.5;R.fin=false;R.msg='';R.countdown=3;
  const RD=window.__RD||[];
  RD.forEach((d,i)=>{d.userData.cp=0;d.userData.state='ready';
    const ang=(i/RD.length)*Math.PI*2;
    d.position.set(Math.cos(ang)*3,th(0,0)+1.5,Math.sin(ang)*3);d.userData.spd=12+Math.random()*8;});
  R.npcCP=R.npcCP.map(()=>0);R.npcTimes=R.npcTimes.map(()=>0);
  document.getElementById('raceUI').style.display='block';
}
window.__startRace=startRace;
window.__startRace=startRace;

document.addEventListener('keydown',e=>{if(e.code==='KeyR'&&!st.crashed){
  if(R.active&&R.fin){startRace();return;}
  if(R.active)return;
  const rz2=window.__RZ||{rad:18};
  if(Math.sqrt(rig.position.x*rig.position.x+rig.position.z*rig.position.z)<rz2.rad)startRace();}});

document.getElementById('loading').style.display='none';

/* ============================================================
   ENHANCEMENTS — audio, day/night, weather, cameras, coins,
   missions, achievements, gamepad, boost trail, pause.
   All fully offline (procedural WebAudio + localStorage).
   ============================================================ */

const $=id=>document.getElementById(id);

/* ---------- persistence ---------- */
const SAVE_KEY='droneWorld_v3';
function loadSave(){try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{};}catch(e){return {};}}
const SAVE=loadSave();
SAVE.highScore=SAVE.highScore||0; SAVE.bestRace=SAVE.bestRace||0;
SAVE.ach=SAVE.ach||{}; SAVE.opts=SAVE.opts||{}; SAVE.coinsAllTime=SAVE.coinsAllTime||0;
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE));}catch(e){}}

/* ---------- toast / notifications ---------- */
let toastT=0;
function toast(title,desc){const el=$('toast');$('toastTitle').textContent=title;$('toastDesc').textContent=desc;
  el.classList.add('show');toastT=2.6;}
function updateToast(dt){if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').classList.remove('show');}}

/* ---------- procedural audio (WebAudio) ---------- */
const Audio2={ctx:null,master:null,motor:null,motorOsc:[],motorFilt:null,wind:null,windGain:null,
  on:SAVE.opts.audio!==false,vol:SAVE.opts.vol!=null?SAVE.opts.vol:0.65,started:false};
function audioInit(){
  if(Audio2.started)return; Audio2.started=true;
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
  const ctx=new AC(); Audio2.ctx=ctx;
  const master=ctx.createGain(); master.gain.value=Audio2.on?Audio2.vol:0; master.connect(ctx.destination); Audio2.master=master;
  // motor: two detuned oscillators + sub, through lowpass
  const mg=ctx.createGain(); mg.gain.value=0.0; const filt=ctx.createBiquadFilter();
  filt.type='lowpass'; filt.frequency.value=900; mg.connect(filt); filt.connect(master);
  Audio2.motor=mg; Audio2.motorFilt=filt;
  [90,92,180].forEach((f,i)=>{const o=ctx.createOscillator(); o.type=i<2?'sawtooth':'triangle'; o.frequency.value=f;
    const g=ctx.createGain(); g.gain.value=i<2?0.5:0.35; o.connect(g); g.connect(mg); o.start(); Audio2.motorOsc.push(o);});
  // wind: filtered noise
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate); const d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const noise=ctx.createBufferSource(); noise.buffer=buf; noise.loop=true;
  const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=500; bp.Q.value=0.7;
  const wg=ctx.createGain(); wg.gain.value=0; noise.connect(bp); bp.connect(wg); wg.connect(master);
  noise.start(); Audio2.wind=bp; Audio2.windGain=wg;
}
function audioResume(){if(Audio2.ctx&&Audio2.ctx.state==='suspended')Audio2.ctx.resume();}
function setMotor(throttle,pitch){ // throttle 0..1, pitch multiplier
  if(!Audio2.ctx)return; const t=Audio2.ctx.currentTime;
  const base=80+throttle*70; Audio2.motorOsc.forEach((o,i)=>{const f=(i<2?base*(1+i*0.03):base*2);
    o.frequency.setTargetAtTime(f*pitch,t,0.06);});
  Audio2.motor.gain.setTargetAtTime(0.12+throttle*0.22,t,0.08);
  Audio2.motorFilt.frequency.setTargetAtTime(600+throttle*2600,t,0.1);
}
function setWind(amt){if(!Audio2.windGain)return;Audio2.windGain.gain.setTargetAtTime(Math.min(0.28,amt),Audio2.ctx.currentTime,0.15);}
function sfx(freq,dur,type,vol,glide){if(!Audio2.ctx||!Audio2.on)return;const ctx=Audio2.ctx,t=ctx.currentTime;
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type||'sine';o.frequency.value=freq;
  if(glide)o.frequency.exponentialRampToValueAtTime(glide,t+dur);
  g.gain.value=0;g.gain.linearRampToValueAtTime((vol||0.3),t+0.01);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  o.connect(g);g.connect(Audio2.master);o.start(t);o.stop(t+dur+0.02);}
function sfxCoin(){sfx(880,0.09,'square',0.22);setTimeout(()=>sfx(1320,0.12,'square',0.22),70);}
function sfxCheckpoint(){sfx(660,0.12,'triangle',0.3);setTimeout(()=>sfx(990,0.16,'triangle',0.3),90);}
function sfxFanfare(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sfx(f,0.28,'triangle',0.28),i*120));}
function sfxMission(){sfx(740,0.1,'sine',0.28);setTimeout(()=>sfx(1108,0.18,'sine',0.28),90);}
function sfxAlert(){sfx(340,0.14,'sawtooth',0.2,180);}
function sfxExplosion(){if(!Audio2.ctx||!Audio2.on)return;const ctx=Audio2.ctx,t=ctx.currentTime;
  const buf=ctx.createBuffer(1,ctx.sampleRate*0.7,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
  const n=ctx.createBufferSource();n.buffer=buf;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1200;
  const g=ctx.createGain();g.gain.value=0.7;n.connect(lp);lp.connect(g);g.connect(Audio2.master);n.start();
  sfx(70,0.5,'sawtooth',0.35,30);}
function sfxThunder(){if(!Audio2.ctx||!Audio2.on)return;const ctx=Audio2.ctx;
  const buf=ctx.createBuffer(1,ctx.sampleRate*1.2,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.5);
  const n=ctx.createBufferSource();n.buffer=buf;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;
  const g=ctx.createGain();g.gain.value=0.5;n.connect(lp);lp.connect(g);g.connect(Audio2.master);n.start();}
function audioApply(){if(Audio2.master)Audio2.master.gain.setTargetAtTime(Audio2.on?Audio2.vol:0,Audio2.ctx.currentTime,0.05);}
['pointerdown','keydown','touchstart'].forEach(ev=>window.addEventListener(ev,()=>{audioInit();audioResume();},{once:false}));

/* ---------- day / night ---------- */
const DayNight={hour:SAVE.opts.hour!=null?SAVE.opts.hour:13,auto:SAVE.opts.auto!==false,
  night:0,flash:0,skyBase:new T.Color()};
(function buildStars(){
  const g=new T.BufferGeometry();const N=1400,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++){const a=Math.random()*Math.PI*2,ph=Math.acos(Math.random()*0.9+0.02),rr=680;
    pos[i*3]=Math.sin(ph)*Math.cos(a)*rr;pos[i*3+1]=Math.cos(ph)*rr*0.9+40;pos[i*3+2]=Math.sin(ph)*Math.sin(a)*rr;}
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  const m=new T.PointsMaterial({color:0xffffff,size:2.4,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
  const stars=new T.Points(g,m);stars.renderOrder=-1;sc.add(stars);DayNight.stars=stars;
})();
const moon=new T.Mesh(new T.SphereGeometry(18,16,16),new T.MeshBasicMaterial({color:0xf0f0e0,fog:false}));
moon.visible=false;sc.add(moon);DayNight.moon=moon;
const cDay=new T.Color(0x87b8d9),cNight=new T.Color(0x0a1430),cDusk=new T.Color(0xffa060),
      fDay=new T.Color(0x87b8d9),fNight=new T.Color(0x0a1024);
DayNight.update=function(dt){
  if(this.auto&&!Game.paused)this.hour=(this.hour+dt*0.12)%24;
  const h=this.hour, elev=Math.sin((h-6)/12*Math.PI); // -1..1
  const day=Math.max(0,Math.min(1,(elev+0.15)/0.5));
  const dusk=Math.max(0,1-Math.abs(elev)/0.28)*(h>4&&h<20?1:0.4);
  this.night=1-day;
  // sun position
  const az=(h/24)*Math.PI*2;
  sun.position.set(Math.cos(az)*160,Math.max(-40,elev*180),Math.sin(az)*120);
  sun.intensity=(0.15+day*1.5)*(Weather.sunMul||1);
  sun.color.setRGB(1,0.93-dusk*0.25,0.87-dusk*0.4);
  amb.intensity=0.18+day*0.4; hemi.intensity=0.15+day*0.55; fill.intensity=0.08+day*0.28;
  // sky + fog
  const sky=this.skyBase.copy(cNight).lerp(cDay,day); sky.lerp(cDusk,dusk*0.5*Weather.clear);
  sky.lerp(Weather.tint,Weather.gloom);
  if(this.flash>0)sky.lerp(new T.Color(0xdfe6ff),Math.min(1,this.flash));
  sc.background.copy(sky);
  if(window.__SKYMAT)window.__SKYMAT.color.copy(sky).multiplyScalar(1.15);
  const fog=fNight.clone().lerp(fDay,day).lerp(Weather.tint,Weather.gloom);
  sc.fog.color.copy(fog);
  sc.fog.near=Weather.fogNear; sc.fog.far=Weather.fogFar;
  ren.toneMappingExposure=(0.55+day*0.65)*(1+this.flash*0.6);
  // stars & moon
  this.stars.material.opacity=Math.max(0,this.night-0.25)*1.3*Weather.clear;
  this.moon.visible=this.night>0.35;
  if(this.moon.visible)this.moon.position.set(-Math.cos(az)*300,Math.max(20,-elev*260+60),-Math.sin(az)*220).add(rig.position);
  this.stars.position.copy(rig.position);
  if(this.flash>0)this.flash=Math.max(0,this.flash-dt*3);
};

/* ---------- weather ---------- */
const Weather={mode:SAVE.opts.weather||'clear',clear:1,gloom:0,sunMul:1,fogNear:180,fogFar:850,
  tint:new T.Color(0x9aa6b0),wind:SAVE.opts.wind||false,windV:new T.Vector3(),t:0};
(function buildRain(){
  const N=1800,g=new T.BufferGeometry(),pos=new Float32Array(N*3),vel=new Float32Array(N);
  for(let i=0;i<N;i++){pos[i*3]=(Math.random()-0.5)*120;pos[i*3+1]=Math.random()*80;pos[i*3+2]=(Math.random()-0.5)*120;vel[i]=40+Math.random()*40;}
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  const m=new T.PointsMaterial({color:0x9fb4c8,size:0.5,transparent:true,opacity:0.55,fog:true,depthWrite:false});
  const rain=new T.Points(g,m);rain.visible=false;rain.renderOrder=2;sc.add(rain);
  Weather.rain=rain;Weather.rainVel=vel;
})();
Weather.set=function(mode){this.mode=mode;SAVE.opts.weather=mode;persist();
  const cfg={clear:{clear:1,gloom:0,sunMul:1,near:180,far:850,rain:0},
    cloudy:{clear:0.35,gloom:0.35,sunMul:0.6,near:150,far:650,rain:0},
    rain:{clear:0.1,gloom:0.7,sunMul:0.4,near:90,far:380,rain:1},
    storm:{clear:0.05,gloom:0.85,sunMul:0.25,near:60,far:280,rain:1.6}}[mode]||{};
  this.clear=cfg.clear;this.gloom=cfg.gloom;this.sunMul=cfg.sunMul;this.fogNear=cfg.near;this.fogFar=cfg.far;
  this.rainOn=cfg.rain;this.rain.visible=cfg.rain>0;
};
Weather.update=function(dt){
  this.t+=dt;
  // wind vector
  const wm=(this.wind?1:0)*(0.6+this.gloom*2.2);
  this.windV.set(Math.sin(this.t*0.3)*wm+Math.sin(this.t*1.7)*wm*0.4,0,Math.cos(this.t*0.23)*wm);
  // rain follow camera
  if(this.rainOn){const p=this.rain.geometry.attributes.position,a=p.array;
    for(let i=0;i<this.rainVel.length;i++){a[i*3+1]-=this.rainVel[i]*this.rainOn*dt;
      if(a[i*3+1]<0){a[i*3+1]=80+Math.random()*20;a[i*3]=(Math.random()-0.5)*120;a[i*3+2]=(Math.random()-0.5)*120;}
      a[i*3]+=this.windV.x*dt*2;}
    p.needsUpdate=true;this.rain.position.set(cam.position.x,0,cam.position.z);}
  // storm lightning
  if(this.mode==='storm'&&!Game.paused){this.lt=(this.lt||3)-dt;if(this.lt<=0){this.lt=4+Math.random()*8;
    DayNight.flash=1;sfxThunder();}}
};
Weather.set(Weather.mode);

/* ---------- boost trail ---------- */
const Trail={pool:[],i:0,on:SAVE.opts.trail!==false};
(function(){const m=new T.MeshBasicMaterial({color:0xa3e05b,transparent:true,opacity:0.7,fog:false,depthWrite:false});
  for(let i=0;i<26;i++){const s=new T.Mesh(new T.SphereGeometry(0.12,6,6),m.clone());s.visible=false;sc.add(s);Trail.pool.push({m:s,life:0});}})();
Trail.spawn=function(){if(!this.on)return;const p=this.pool[this.i];this.i=(this.i+1)%this.pool.length;
  p.m.position.copy(rig.position).y-=0.05;p.m.visible=true;p.m.scale.setScalar(1);p.life=0.5;
  p.m.material.color.setHSL(0.28+Math.random()*0.1,0.7,0.55);};
Trail.update=function(dt,boosting){
  if(boosting&&!st.crashed)this.spawn();
  for(const p of this.pool){if(p.life>0){p.life-=dt;const t=p.life/0.5;p.m.material.opacity=0.7*t;p.m.scale.setScalar(0.3+t*1.1);
    p.m.position.y+=dt*0.4;if(p.life<=0)p.m.visible=false;}}
};

/* ---------- collectible coins ---------- */
const Coins={list:[],score:0,total:0};
(function(){
  const gm=new T.MeshStandardMaterial({color:0xffd23a,emissive:0xffaa00,emissiveIntensity:0.9,roughness:0.25,metalness:0.7});
  const geo=new T.TorusGeometry(0.45,0.16,10,20);
  for(let i=0;i<44;i++){
    let x,z,ok=false,tries=0;
    do{const a=Math.random()*Math.PI*2,r=40+Math.random()*380;x=Math.cos(a)*r;z=Math.sin(a)*r;
      ok=!(z<-140&&z>-450&&Math.abs(x)<180)&&Math.hypot(x,z)>22;tries++;}while(!ok&&tries<20);
    const m=new T.Mesh(geo,gm);const gy=th(x,z);
    m.position.set(x,gy+3+Math.random()*22,z);m.rotation.x=Math.PI/2;
    m.castShadow=true;sc.add(m);Coins.list.push({m:m,got:false,baseY:m.position.y});}
  Coins.total=Coins.list.length;
})();
Coins.update=function(dt){
  let remaining=0;
  for(const c of Coins.list){if(c.got)continue;remaining++;
    c.m.rotation.z+=dt*2.2;c.m.position.y=c.baseY+Math.sin(Weather.t*2+c.baseY)*0.4;
    if(!st.crashed){const dx=rig.position.x-c.m.position.x,dy=rig.position.y-c.m.position.y,dz=rig.position.z-c.m.position.z;
      if(dx*dx+dy*dy+dz*dz<3.2*3.2){c.got=true;c.m.visible=false;Coins.score+=10;Coins.collected=(Coins.collected||0)+1;
        SAVE.coinsAllTime++;sfxCoin();addScore(10);
        if(Coins.score%50===0){addScore(25);toast('COIN STREAK','+25 bonus');}}}}
  if(remaining===0&&!Coins.respawning){Coins.respawning=1.5;toast('ALL COINS COLLECTED','+100 — respawning');addScore(100);}
  if(Coins.respawning){Coins.respawning-=dt;if(Coins.respawning<=0){Coins.respawning=0;
    for(const c of Coins.list){c.got=false;c.m.visible=true;}}}
};

/* ---------- scoring ---------- */
let score=0;
function addScore(n){score+=n;if(score>SAVE.highScore){SAVE.highScore=score;persist();}}

/* ---------- delivery missions ---------- */
const Mission={state:'none',dist:0};
const mkMarker=(col)=>{const g=new T.Group();
  const beam=new T.Mesh(new T.CylinderGeometry(0.6,0.6,60,12,1,true),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0.28,fog:false,side:T.DoubleSide,depthWrite:false}));
  beam.position.y=30;g.add(beam);
  const ring=new T.Mesh(new T.TorusGeometry(2.6,0.25,10,24),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.4}));
  ring.rotation.x=Math.PI/2;ring.position.y=1.5;g.add(ring);g.userData.ring=ring;g.visible=false;sc.add(g);return g;};
Mission.pickupM=mkMarker(0x44aaff); Mission.dropM=mkMarker(0x66ff88);
Mission.pkg=new T.Mesh(new T.BoxGeometry(0.5,0.5,0.5),new T.MeshStandardMaterial({color:0xb5651d,roughness:0.8}));
Mission.pkg.visible=false;tilt2.add(Mission.pkg);Mission.pkg.position.set(0,-0.5,0);
Mission.sites=[[0,0],[120,120],[-140,90],[200,-60],[-200,-180],[350,350],[-350,350],[380,-80],[80,380],[-380,80],[260,260],[-120,-260]];
Mission.pick=function(){const s=Mission.sites;return s[Math.floor(Math.random()*s.length)];};
Mission.start=function(){
  if(st.crashed)return;
  let a=this.pick(),b=this.pick(),tr=0;while((Math.hypot(a[0]-b[0],a[1]-b[1])<120)&&tr++<10)b=this.pick();
  this.from=a;this.to=b;this.state='toPickup';
  this.pickupM.position.set(a[0],th(a[0],a[1]),a[1]);this.pickupM.visible=true;
  this.dropM.position.set(b[0],th(b[0],b[1]),b[1]);this.dropM.visible=false;
  this.pkg.visible=false;sfxMission();this.startTime=score;
  $('missionBanner').classList.add('show');toast('NEW DELIVERY','Fly to the blue marker');
};
Mission.cancel=function(){this.state='none';this.pickupM.visible=false;this.dropM.visible=false;this.pkg.visible=false;
  $('missionBanner').classList.remove('show');};
Mission.update=function(dt){
  this.pickupM.userData.ring.rotation.z+=dt*1.5;this.dropM.userData.ring.rotation.z-=dt*1.5;
  if(this.state==='none'||st.crashed)return;
  const tgt=this.state==='toPickup'?this.from:this.to;
  const d=Math.hypot(rig.position.x-tgt[0],rig.position.z-tgt[1]);this.dist=d;
  const alt=rig.position.y-th(rig.position.x,rig.position.z);
  if(this.state==='toPickup'){
    $('missionTitle').textContent='PICKUP';$('missionDesc').textContent=Math.round(d)+' m to package';
    if(d<6&&alt<10){this.state='toDropoff';this.pkg.visible=true;this.pickupM.visible=false;this.dropM.visible=true;
      sfxCheckpoint();toast('PACKAGE LOADED','Deliver to the green marker');}
  }else{
    $('missionTitle').textContent='DELIVER';$('missionDesc').textContent=Math.round(d)+' m to drop-off';
    if(d<6&&alt<12){const rew=150+Math.round(Math.hypot(this.from[0]-this.to[0],this.from[1]-this.to[1]));
      addScore(rew);Mission.done=(Mission.done||0)+1;sfxFanfare();
      this.cancel();toast('DELIVERED','+'+rew+' points');}
  }
};

/* ---------- achievements ---------- */
const ACH=[
  {id:'firstCoin',name:'First Coin',t:()=>Coins.collected>=1},
  {id:'coin25',name:'Coin Hoarder',t:()=>SAVE.coinsAllTime>=25},
  {id:'coin100',name:'Gold Rush',t:()=>SAVE.coinsAllTime>=100},
  {id:'high',name:'Sky High',t:()=>rig.position.y-th(rig.position.x,rig.position.z)>90},
  {id:'fast',name:'Need for Speed',t:()=>st.spd>45},
  {id:'deliver',name:'Courier',t:()=>Mission.done>=1},
  {id:'deliver5',name:'Logistics Pro',t:()=>Mission.done>=5},
  {id:'racer',name:'Finish Line',t:()=>Mission.racedFinish},
  {id:'score1k',name:'High Roller',t:()=>score>=1000},
  {id:'night',name:'Night Owl',t:()=>DayNight.night>0.7},
  {id:'storm',name:'Storm Chaser',t:()=>Weather.mode==='storm'&&rig.position.y-th(rig.position.x,rig.position.z)>40},
];
function checkAch(){for(const a of ACH){if(!SAVE.ach[a.id]&&a.t()){SAVE.ach[a.id]=1;persist();
  toast('ACHIEVEMENT',a.name);sfx(1046,0.3,'triangle',0.25);}}}

/* ---------- cameras ---------- */
const Cam={modes:['CHASE','FPV','ORBIT','CINEMATIC','TOP-DOWN'],i:0,orbit:0};
Cam.cycle=function(){this.i=(this.i+1)%this.modes.length;$('camMode').textContent=this.modes[this.i]+' CAM';
  toast('CAMERA',this.modes[this.i]);};
const _cv=new T.Vector3(),_cl=new T.Vector3();
Cam.update=function(dt,camD,camH,lerpF){
  const m=this.modes[this.i];const gy=th(rig.position.x,rig.position.z);
  if(m==='FPV'){
    _cv.set(Math.sin(st.hdg)*0.35,0.18,Math.cos(st.hdg)*0.35).add(rig.position);
    cam.position.lerp(_cv,1-Math.pow(0.0000001,dt));
    _cl.set(Math.sin(st.hdg)*10,0.18-tilt2.rotation.x*6,Math.cos(st.hdg)*10).add(rig.position);cam.lookAt(_cl);
  }else if(m==='ORBIT'){
    this.orbit+=dt*0.4;const r=6;
    _cv.set(Math.sin(this.orbit)*r,2.2,Math.cos(this.orbit)*r).add(rig.position);
    cam.position.lerp(_cv,1-Math.pow(0.0003,dt));cam.lookAt(rig.position.x,rig.position.y+0.3,rig.position.z);
  }else if(m==='CINEMATIC'){
    _cv.set(-Math.sin(st.hdg)*camD*3.2,camH+2.5,-Math.cos(st.hdg)*camD*3.2).add(rig.position);
    cam.position.lerp(_cv,1-Math.pow(0.02,dt));cam.lookAt(rig.position.x,rig.position.y+0.4,rig.position.z);
  }else if(m==='TOP-DOWN'){
    _cv.set(rig.position.x,Math.max(gy+20,rig.position.y+16),rig.position.z-0.01);
    cam.position.lerp(_cv,1-Math.pow(0.001,dt));cam.lookAt(rig.position.x,rig.position.y,rig.position.z);
  }else{ // CHASE
    _cv.set(-Math.sin(st.hdg)*camD,camH,-Math.cos(st.hdg)*camD).add(rig.position);
    cam.position.lerp(_cv,1-Math.pow(lerpF,dt));
    _cl.set(0,0.4,0).add(rig.position);cam.lookAt(_cl);
  }
  if(cam.position.y<gy+0.4)cam.position.y=gy+0.4;
};

/* ---------- artificial horizon ---------- */
function drawHorizon(){
  const c=$('horizon');if(!c)return;const ctx=c.getContext('2d'),w=132,h=132,R2=58;
  ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
  ctx.beginPath();ctx.arc(0,0,R2,0,Math.PI*2);ctx.clip();
  ctx.save();ctx.rotate(-tilt2.rotation.z);
  const pitch=tilt2.rotation.x*90;
  ctx.translate(0,pitch*1.4);
  ctx.fillStyle='#6ab0e0';ctx.fillRect(-90,-160,180,160);
  ctx.fillStyle='#8a6a3a';ctx.fillRect(-90,0,180,160);
  ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-90,0);ctx.lineTo(90,0);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.5)';ctx.lineWidth=1;
  for(let p=-60;p<=60;p+=20){if(p===0)continue;const y=-p*1.4;ctx.beginPath();ctx.moveTo(-16,y);ctx.lineTo(16,y);ctx.stroke();}
  ctx.restore();
  // fixed aircraft marker
  ctx.strokeStyle='#a3e05b';ctx.lineWidth=2.5;ctx.beginPath();
  ctx.moveTo(-22,0);ctx.lineTo(-8,0);ctx.moveTo(8,0);ctx.lineTo(22,0);ctx.moveTo(0,-5);ctx.lineTo(0,4);ctx.stroke();
  ctx.restore();
  ctx.strokeStyle='rgba(238,243,229,0.6)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(w/2,h/2,R2,0,Math.PI*2);ctx.stroke();
}

/* ---------- gamepad ---------- */
function pollGamepad(){
  const gps=navigator.getGamepads?navigator.getGamepads():[];let g=null;
  for(const p of gps)if(p){g=p;break;}if(!g)return;
  const dz=v=>Math.abs(v)<0.14?0:v;
  TI.mx=dz(g.axes[0]||0);TI.my=-dz(g.axes[1]||0);
  TI.lx=dz(g.axes[2]||0);TI.ly=-dz(g.axes[3]||0);
  TI.boost=(g.buttons[6]&&g.buttons[6].value>0.3)||(g.buttons[0]&&g.buttons[0].pressed)||false;
  const now=performance.now();Cam._gt=Cam._gt||0;
  if(g.buttons[3]&&g.buttons[3].pressed&&now-Cam._gt>300){Cam._gt=now;Cam.cycle();}
  if(g.buttons[1]&&g.buttons[1].pressed&&now-(Cam._gt2||0)>400){Cam._gt2=now;Mission.start();}
}

/* ---------- pause ---------- */
const Game={paused:false};
function togglePause(){Game.paused=!Game.paused;$('pauseOverlay').classList.toggle('show',Game.paused);
  if(Game.paused){$('pauseStats').innerHTML='Score <b>'+score+'</b> &nbsp; High <b>'+SAVE.highScore+'</b><br>'+
    'Coins <b>'+(Coins.collected||0)+'</b> &nbsp; Deliveries <b>'+(Mission.done||0)+'</b><br>'+
    'Best Race <b>'+(SAVE.bestRace?SAVE.bestRace.toFixed(1)+'s':'—')+'</b>';
    setMotor(0,1);}
  else last=performance.now();}
$('resumeBtn').onclick=togglePause;

/* ---------- extra key bindings ---------- */
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyC')Cam.cycle();
  else if(e.code==='KeyP'||e.code==='Escape')togglePause();
  else if(e.code==='KeyM')Mission.start();
  else if(e.code==='KeyH')respawn();
});
function respawn(){if(st.crashed)return;
  rig.position.set(0,th(0,0)+8,0);st.vx=st.vy=st.vz=0;st.hdg=Math.PI;tilt2.rotation.set(0,0,0);
  toast('RESPAWN','Returned to base');}

/* ---------- settings wiring ---------- */
(function wireSettings(){
  const T2=(id,init,fn)=>{const el=$(id);if(!el)return;el.classList.toggle('on',!!init);
    el.onclick=function(){const on=!el.classList.contains('on');el.classList.toggle('on',on);fn(on);};};
  T2('toggleInvert',SAVE.opts.invert,v=>{SAVE.opts.invert=v;persist();});
  T2('toggleDayNight',DayNight.auto,v=>{DayNight.auto=v;SAVE.opts.auto=v;persist();});
  T2('toggleWind',Weather.wind,v=>{Weather.wind=v;SAVE.opts.wind=v;persist();});
  T2('toggleAudio',Audio2.on,v=>{Audio2.on=v;SAVE.opts.audio=v;persist();audioApply();});
  T2('toggleTrail',Trail.on,v=>{Trail.on=v;SAVE.opts.trail=v;persist();});
  T2('toggleFPS',SAVE.opts.fps,v=>{SAVE.opts.fps=v;persist();$('fps').style.display=v?'block':'none';});
  T2('toggleShadows',true,v=>{ren.shadowMap.enabled=v;sc.traverse(o=>{if(o.material)o.material.needsUpdate=true;});});
  const fov=$('fovSlider');if(fov){fov.value=SAVE.opts.fov||70;cam.fov=+fov.value;cam.updateProjectionMatrix();
    fov.oninput=()=>{cam.fov=+fov.value;cam.updateProjectionMatrix();SAVE.opts.fov=+fov.value;persist();};}
  const vol=$('volSlider');if(vol){vol.value=Math.round(Audio2.vol*100);
    vol.oninput=()=>{Audio2.vol=vol.value/100;SAVE.opts.vol=Audio2.vol;persist();audioApply();};}
  const tm=$('timeSlider');if(tm){tm.value=Math.round(DayNight.hour*10);
    tm.oninput=()=>{DayNight.hour=tm.value/10;DayNight.auto=false;$('toggleDayNight').classList.remove('on');SAVE.opts.hour=DayNight.hour;SAVE.opts.auto=false;persist();};}
  const ws=$('weatherSel');if(ws){ws.value=Weather.mode;ws.onchange=()=>{Weather.set(ws.value);toast('WEATHER',ws.value.toUpperCase());};}
  if(SAVE.opts.fps)$('fps').style.display='block';
  const rb=$('raceBtn');if(rb)rb.onclick=()=>{const rz=window.__RZ||{rad:18};
    if(R.active)return;
    if(Math.hypot(rig.position.x,rig.position.z)<rz.rad)window.__startRace&&window.__startRace();
    else toast('RACE','Go to the repair center (map center)');};
  const mb=$('missionBtn');if(mb)mb.onclick=()=>Mission.start();
  const cb=$('camBtn');if(cb)cb.onclick=()=>Cam.cycle();
  const rbm=$('raceBtnMobile');if(rbm)rbm.onclick=()=>{const rz=window.__RZ||{rad:18};
    if(Math.hypot(rig.position.x,rig.position.z)<rz.rad)window.__startRace&&window.__startRace();
    else toast('RACE','Go to the repair center');};
})();

/* ---------- fps meter ---------- */
let fpsAcc=0,fpsN=0,fpsShown=0;
function updateFPS(dt){fpsAcc+=dt;fpsN++;if(fpsAcc>=0.5){fpsShown=Math.round(fpsN/fpsAcc);fpsAcc=0;fpsN=0;
  if(SAVE.opts.fps)$('fps').textContent=fpsShown+' FPS';}}

$('camMode').textContent='CHASE CAM';

const _v3=new T.Vector3(),_v4=new T.Vector3();

function drawMinimap(cp){
  const mc=document.getElementById('minimap');
  if(!mc)return;
  const ctx=mc.getContext('2d'),w=160,h=160,cx=w/2,cz=h/2,scale=0.08;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.translate(cx,cz);
  ctx.fillStyle='rgba(163,224,91,0.35)';ctx.beginPath();ctx.arc(0,0,18*scale,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(255,100,80,0.25)';ctx.beginPath();ctx.arc(350*scale,-350*scale,130*scale,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(100,160,60,0.2)';ctx.beginPath();ctx.arc(-350*scale,-350*scale,150*scale,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(200,180,100,0.2)';ctx.fillRect(-380*scale,320*scale-80*scale,260*scale,160*scale);
  ctx.fillStyle='rgba(50,100,180,0.3)';ctx.fillRect(-180*scale,450*scale-40*scale,360*scale,80*scale);
  if(R.active&&R.cpPos){
    for(let i=0;i<R.cpPos.length;i++){
      const p=R.cpPos[i];
      if(!p)continue;
      ctx.fillStyle=i<=cp?'#ffdd44':'rgba(255,221,68,0.3)';
      ctx.beginPath();ctx.arc(p[0]*scale,-p[2]*scale,3,0,Math.PI*2);ctx.fill();}
    const ncp=R.cpPos[Math.min(cp,R.cpPos.length-1)];
    if(ncp){
      ctx.fillStyle='#a3e05b';ctx.beginPath();ctx.arc(ncp[0]*scale,-ncp[2]*scale,5,0,Math.PI*2);ctx.fill();}}
  ctx.fillStyle='#eef3e5';ctx.beginPath();ctx.arc(rig.position.x*scale,-rig.position.z*scale,3,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(238,243,229,0.15)';ctx.lineWidth=0.5;
  for(let i=-400;i<=400;i+=200){ctx.beginPath();ctx.moveTo(i*scale,-400*scale);ctx.lineTo(i*scale,400*scale);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-400*scale,i*scale);ctx.lineTo(400*scale,i*scale);ctx.stroke();}
  ctx.restore();
}
let last=performance.now();
function animate(now){
  const dt=Math.min((now-last)/1000,0.05);last=now;
  if(Game.paused){ren.render(sc,cam);requestAnimationFrame(animate);return;}
  pollGamepad();
  DayNight.update(dt);
  Weather.update(dt);
  Coins.update(dt);
  Mission.update(dt);
  updateToast(dt);
  updateFPS(dt);
  drawHorizon();
  checkAch();
  if(st.crashed){
    setMotor(0,1);setWind(0);Trail.update(dt,false);
    updateExplosion(dt);
    if(PD.visible){st.crashVy-=9.8*dt;rig.position.y+=st.crashVy*dt;
      tilt2.rotation.x+=dt*3;tilt2.rotation.z+=dt*2;
      const gy=th(rig.position.x,rig.position.z)+0.1;
      if(rig.position.y<=gy){rig.position.y=gy;PD.visible=false;
        _v3.set(0,0.15,0).add(rig.position);spawnExplosion(_v3);
        document.getElementById('crashMsg').textContent=R.active?'RACE ABORTED':'DRONE DESTROYED';
        document.getElementById('crashDesc').textContent=R.active?crashReason+' — Race ended':crashReason;
        document.getElementById('crashScreen').classList.add('show');
        const rb=document.getElementById('restartRaceBtn');
        if(R.active){R.active=false;document.getElementById('raceUI').style.display='none';rb.style.display='inline-block';}
        else rb.style.display='none';}}
    _v3.set(-Math.sin(st.hdg)*4,1.8,-Math.cos(st.hdg)*4).add(rig.position);
    cam.position.lerp(_v3,1-Math.pow(0.0005,dt));
    _v4.set(0,0.5,0).add(rig.position);cam.lookAt(_v4);
    ren.render(sc,cam);requestAnimationFrame(animate);return;}

  const spd=S.sports?50:16,bst=S.sports?90:30,clb=S.sports?15:6,yr=S.sports?2.2:1.6,tf2=S.sports?0.03:0.035;
  const camD=S.sports?2.8:2.0,camH=S.sports?1.5:0.9,lerpF=S.sports?0.0002:0.0001;
  const boost=((K.ShiftLeft||K.ShiftRight||TI.boost)&&(S.battery?st.bat>2:true))?bst:spd;
  const yawIn=((K.KeyA?1:0)-(K.KeyD?1:0)+TI.lx)*(SAVE.opts.invert?-1:1);
  st.hdg+=yawIn*yr*dt;
  const fwd=new T.Vector3(Math.sin(st.hdg),0,Math.cos(st.hdg));
  const right=new T.Vector3(Math.cos(st.hdg),0,-Math.sin(st.hdg));
  let tf=TI.my,ts=TI.mx,tc2=TI.ly;
  if(K.KeyW)tf+=1;if(K.KeyS)tf-=1;
  if(K.KeyE)ts+=1;if(K.KeyQ)ts-=1;
  if(K.ArrowUp)tc2+=1;if(K.ArrowDown)tc2-=1;
  const tVX=(fwd.x*tf+right.x*ts)*boost,tVZ=(fwd.z*tf+right.z*ts)*boost,tVY=tc2*clb*(boost>spd?1.5:1);
  const lr=Math.min(1,8*dt);
  st.vx+=(tVX-st.vx)*lr;st.vz+=(tVZ-st.vz)*lr;st.vy+=(tVY-st.vy)*lr;
  rig.position.x+=st.vx*dt;rig.position.z+=st.vz*dt;rig.position.y+=st.vy*dt;
  if(Weather.wind){rig.position.x+=Weather.windV.x*dt;rig.position.z+=Weather.windV.z*dt;}
  const gy=th(rig.position.x,rig.position.z)+0.35;
  if(rig.position.y<gy){rig.position.y=gy;if(st.vy<-3)st.vy=-st.vy*0.15;else st.vy=Math.max(0,st.vy);}
  if(rig.position.y>120)rig.position.y=120;
  rig.rotation.y=st.hdg;
  st.spd=Math.sqrt(st.vx*st.vx+st.vz*st.vz+st.vy*st.vy);
  const lfs=fwd.x*st.vx+fwd.z*st.vz,lrs=right.x*st.vx+right.z*st.vz;
  tilt2.rotation.x+=(-lfs*tf2-tilt2.rotation.x)*0.12;
  tilt2.rotation.z+=(-lrs*tf2-tilt2.rotation.z)*0.12;
  for(const r of ROT)r.rotation.y+=dt*(14+(st.spd/spd)*30);
  const throttle=Math.min(1,st.spd/bst);
  setMotor(throttle,boost>spd?1.25:1);
  setWind(Math.min(0.28,st.spd/bst*0.3+Weather.gloom*0.06));
  Trail.update(dt,boost>spd&&st.spd>spd*0.55);

  const rz=window.__RZ||{x:0,z:0,rad:18};
  const onRepair=Math.sqrt(rig.position.x*rig.position.x+rig.position.z*rig.position.z)<rz.rad&&(rig.position.y-gy)<4;
  if(S.battery){
    const drain=(boost>spd?2.5:1.0)*dt;
    if(onRepair){st.bat=Math.min(100,st.bat+25*dt);st.hp=Math.min(100,st.hp+25*dt);}
    else st.bat=Math.max(0,st.bat-drain);
    if(st.bat<20&&st.bat>0&&!onRepair){Game.lowBatT=(Game.lowBatT||0)-dt;if(Game.lowBatT<=0){Game.lowBatT=1.1;sfxAlert();}}
    if(st.bat<=0&&!st.crashed){st.crashed=true;st.crashVy=0;crashReason='OUT OF BATTERY';}}
  else if(onRepair)st.hp=Math.min(100,st.hp+25*dt);

  const CC=window.__CC||(window.__CC={});let hit=false;
  for(const co2 of COL){const dx=rig.position.x-co2.pos.x,dz=rig.position.z-co2.pos.z,dy=rig.position.y-co2.pos.y;
    const dSq=dx*dx+dy*dy+dz*dz,minD=co2.rad+droneR;
    if(dSq<minD*minD){const dist=Math.sqrt(dSq);
      const key=co2.pos.x+','+co2.pos.z;const t=CC[key]||0;
      if(now-t<150)continue;CC[key]=now;
      hit=true;const overlap=minD-dist,nx=dx/dist,ny=dy/dist,nz=dz/dist;
      rig.position.x+=nx*overlap;rig.position.y+=Math.max(0,ny)*overlap;rig.position.z+=nz*overlap;
      const relV=Math.abs(st.vx*nx+st.vy*ny+st.vz*nz);
      if(relV>2)st.hp=Math.max(0,st.hp-Math.min(relV*1.8,25));
      st.vx*=0.5;st.vy*=0.5;st.vz*=0.5;}}
  if(hit&&st.hp<=0&&!st.crashed){st.crashed=true;st.crashVy=0;crashReason='COLLISION — DRONE DESTROYED';}

  const ND=window.__ND||[];
  for(const n of ND){n.userData.phase+=dt*0.3;
    const r=150+Math.sin(n.userData.phase)*80,a2=n.userData.phase*0.2;
    n.position.x+=(Math.cos(a2)*r-n.position.x)*0.02;n.position.z+=(Math.sin(a2)*r-n.position.z)*0.02;
    n.position.y=n.userData.alt+Math.sin(n.userData.phase*1.3)*10;
    n.rotation.y=Math.atan2(-st.vz||1,-st.vx||0)+Math.PI;}

  const CL=window.__C||[];
  for(const c2 of CL)c2.position.x+=dt*0.8;

  if(R.active){
    R.time+=dt;
    const RD=window.__RD||[];
    if(R.time<0){
      const ct=Math.ceil(-R.time);
      if(ct!==R.countdown){R.countdown=ct;}
      if(R.time>=-0.5&&R.time<0){if(R.countdown>0){R.countdown=0;const RD2=window.__RD||[];RD2.forEach(d=>{d.userData.state='racing';});}}
      for(const d of RD){if(d.userData.state==='racing'){d.userData.state='ready';}}
      const ru=document.getElementById('raceUI');
      if(ru){
        const label=R.time>-0.5?Math.ceil(-R.time):(R.time>-1.3?'GO!':'');
        ru.innerHTML='<div style="font-size:60px;font-weight:700;letter-spacing:2px;color:#ffdd44;">'+label+'</div>';}
    }else{
      const spdMul=S.sports?50/16:1;
      for(const d of RD){
        if(d.userData.state!=='racing')continue;
        const tgt=R.cpPos[d.userData.cp];
        if(!tgt){d.userData.state='done';continue;}
        const dx=tgt[0]-d.position.x,dz=tgt[2]-d.position.z,dy=(th(tgt[0],tgt[2])+tgt[1])-d.position.y;
        const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
        if(dist<4){d.userData.cp++;if(d.userData.cp>=R.ncp){d.userData.state='done';const idx=R.npcTimes.findIndex(v=>v===0);if(idx>=0)R.npcTimes[idx]=R.time;}}
        else{
          const spd2=d.userData.spd*spdMul;
          d.position.x+=dx/dist*spd2*dt;d.position.z+=dz/dist*spd2*dt;d.position.y+=dy/dist*spd2*dt;
          d.rotation.y=Math.atan2(dx,dz);}}
      if(!R.fin&&!st.crashed){
        const cp=R.cp;
        if(cp<R.ncp){
          const tgt2=R.cpPos[cp];
          if(tgt2){
            const dx2=tgt2[0]-rig.position.x,dz2=tgt2[2]-rig.position.z,dy2=(th(tgt2[0],tgt2[2])+tgt2[1])-rig.position.y;
            if(Math.sqrt(dx2*dx2+dy2*dy2+dz2*dz2)<5){R.cp++;sfxCheckpoint();addScore(20);
              if(R.cp>=R.ncp){
                R.fin=true;R.msg='RACE COMPLETE!';Mission.racedFinish=true;
                addScore(300+Math.max(0,Math.round((60-R.time)*5)));sfxFanfare();
                if(!SAVE.bestRace||R.time<SAVE.bestRace){SAVE.bestRace=R.time;persist();toast('NEW LAP RECORD',R.time.toFixed(1)+'s');}}}}}
        R.pos=1;
        for(const d of RD){
          if(d.userData.state==='done')continue;
          const dcp=d.userData.cp;
          if(dcp>R.cp)R.pos++;else if(dcp===R.cp){
            const tgtA=R.cpPos[R.cp];
            if(tgtA){
              const dDist=Math.sqrt(Math.pow(tgtA[0]-d.position.x,2)+Math.pow(tgtA[2]-d.position.z,2)+Math.pow((th(tgtA[0],tgtA[2])+tgtA[1])-d.position.y,2));
              const pDist=Math.sqrt(Math.pow(tgtA[0]-rig.position.x,2)+Math.pow(tgtA[2]-rig.position.z,2)+Math.pow((th(tgtA[0],tgtA[2])+tgtA[1])-rig.position.y,2));
              if(dDist<pDist)R.pos++;}}}
      }
      const ru=document.getElementById('raceUI');
      if(ru){
        if(R.fin){ru.innerHTML='<div style="font-size:32px;font-weight:700;letter-spacing:2px;color:#ffdd44;">RACE COMPLETE</div><div style="font-size:16px;margin-top:6px;color:#a3e05b;">POSITION #'+R.pos+'</div><div style="font-size:13px;margin-top:4px;color:#c8d8b8;">TIME '+R.time.toFixed(1)+'s</div><div style="font-size:11px;margin-top:8px;color:#889988;">Press R at repair center to race again</div>';}
        else{ru.innerHTML='<div style="font-size:28px;font-weight:700;">#'+R.pos+'</div><div style="font-size:14px;color:#a3e05b;">CP '+(R.cp+1)+'/'+R.ncp+'</div><div style="font-size:12px;color:#c8d8b8;">'+R.time.toFixed(1)+'s</div>';}}
    }
  }

  sun.target.position.copy(rig.position);
  Cam.update(dt,camD,camH,lerpF);

  document.getElementById('tAlt').textContent=(gy<0.3?'0.0':(rig.position.y-gy+0.35).toFixed(1))+' m';
  document.getElementById('tSpd').textContent=st.spd.toFixed(1)+' m/s';
  let hdg=((-st.hdg*180/Math.PI)%360+360)%360;
  document.getElementById('tHdg').textContent=String(Math.round(hdg)).padStart(3,'0')+'\u00b0';
  const be=document.getElementById('tBatt');
  if(S.battery){be.textContent=(onRepair?'CHARGING ':'')+Math.round(st.bat)+'%';be.style.color=st.bat<20?'#ff8a70':(onRepair?'#a3e05b':'#eef3e5');}
  else{be.textContent='\u221e';be.style.color='#a3e05b';}
  const he=document.getElementById('tHealth');
  he.textContent=Math.round(st.hp)+'%';he.style.color=st.hp<30?'#ff6b4a':(st.hp<60?'#ffcc44':'#a3e05b');
  const vs=$('tVspeed');if(vs){vs.textContent=(st.vy>=0?'+':'')+st.vy.toFixed(1);vs.style.color=st.vy>0.5?'#a3e05b':(st.vy<-0.5?'#ff8a70':'#eef3e5');}
  const scE=$('tScore');if(scE)scE.textContent=String(score);
  const cE=$('tCoins');if(cE)cE.textContent=(Coins.collected||0)+'/'+Coins.total;

  drawMinimap(R.active?R.cp:0);

  ren.render(sc,cam);requestAnimationFrame(animate);}
requestAnimationFrame(animate);

window.addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight);});
