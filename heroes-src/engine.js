/* ============================================================
   bsmadeezbyjez · scroll hero engine (shared by all service pages)
   ============================================================ */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const REDUCE=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
let SEED=7; const rnd=()=>(SEED=(SEED*16807)%2147483647)/2147483647;
if(THREE.ColorManagement) THREE.ColorManagement.legacyMode=false;

/* ---------- canvas textures ---------- */
function tex(draw,w=256,h=256,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
let TX=null;
function textures(){
  if(TX) return TX;
  TX={
   galv:tex((g,w,h)=>{g.fillStyle='#9aa3a7';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h,r=6+rnd()*22,v=140+Math.floor(rnd()*40);g.fillStyle=`rgba(${v},${v+6},${v+10},${.12+rnd()*.18})`;g.beginPath();for(let k=0;k<6;k++){const a=k/6*6.283+rnd()*.5;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.fill();}g.fillStyle='rgba(0,0,0,.08)';for(let x=0;x<w;x+=64)g.fillRect(x,0,2,h);},512,512,true),
   spiral:tex((g,w,h)=>{g.fillStyle='#a3abaf';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){const x=rnd()*w,y=rnd()*h,v=150+Math.floor(rnd()*40);g.fillStyle=`rgba(${v},${v+6},${v+10},.2)`;g.fillRect(x,y,8+rnd()*20,6+rnd()*10);}g.strokeStyle='rgba(40,46,50,.55)';g.lineWidth=5;for(let k=-2;k<4;k++){g.beginPath();g.moveTo(0,k*h/2);g.lineTo(w,k*h/2+h/2);g.stroke();}g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(let k=-2;k<4;k++){g.beginPath();g.moveTo(0,k*h/2+5);g.lineTo(w,k*h/2+h/2+5);g.stroke();}},256,256,true),
   panel:tex((g,w,h)=>{g.fillStyle='#c7cbcc';g.fillRect(0,0,w,h);for(let i=0;i<2500;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.03})`;g.fillRect(rnd()*w,rnd()*h,2,2);}g.fillStyle='#8f9597';g.fillRect(0,0,w,5);g.fillRect(0,h-5,w,5);g.fillRect(0,0,5,h);g.fillRect(w-5,0,5,h);},256,256,true),
   door:tex((g,w,h)=>{g.fillStyle='#c3cbcf';g.fillRect(0,0,w,h);g.strokeStyle='#7f8587';g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#2a2f33';[[.86,.22],[.86,.78]].forEach(([x,y])=>{g.fillRect(w*x-6,h*y-18,12,36);});g.fillStyle='#9aa0a2';[[.08,.2],[.08,.8]].forEach(([x,y])=>g.fillRect(w*x-4,h*y-14,8,28));},256,512),
   coil:tex((g,w,h)=>{g.fillStyle='#8f9ca1';g.fillRect(0,0,w,h);g.fillStyle='#6a777c';for(let x=0;x<w;x+=3)g.fillRect(x,0,1,h);g.fillStyle='#b07a4c';for(let y=8;y<h;y+=22)g.fillRect(0,y,w,3);},256,128,true),
   filter:tex((g,w,h)=>{g.fillStyle='#e9e3cf';g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,110,80,.45)';g.lineWidth=3;for(let x=0;x<w;x+=18){g.beginPath();g.moveTo(x,0);g.lineTo(x+9,h);g.stroke();}},256,256,true),
   blade:tex((g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#0c1114';g.beginPath();g.arc(w/2,h/2,w/2-2,0,7);g.fill();for(let k=0;k<7;k++){g.save();g.translate(w/2,h/2);g.rotate(k*Math.PI*2/7);const gr=g.createLinearGradient(0,0,0,-w*.45);gr.addColorStop(0,'#6d858c');gr.addColorStop(1,'#3d4f55');g.fillStyle=gr;g.beginPath();g.ellipse(w*.03,-w*.22,w*.085,w*.23,.4,0,7);g.fill();g.restore();}g.fillStyle='#9fb2b7';g.beginPath();g.arc(w/2,h/2,w*.1,0,7);g.fill();},256,256),
   guard:tex((g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#15191b';g.lineWidth=2.4;for(let r=18;r<w/2;r+=14){g.beginPath();g.arc(w/2,h/2,r,0,7);g.stroke();}for(let k=0;k<8;k++){g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2+Math.cos(k*Math.PI/4)*w/2,h/2+Math.sin(k*Math.PI/4)*h/2);g.stroke();}},256,256),
   louvre:tex((g,w,h)=>{g.fillStyle='#23292d';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){const gr=g.createLinearGradient(0,y,0,y+16);gr.addColorStop(0,'#5d666b');gr.addColorStop(.55,'#3a4247');gr.addColorStop(1,'#12161a');g.fillStyle=gr;g.fillRect(0,y,w,13);}},128,256,true),
   diffuser:tex((g,w,h)=>{g.fillStyle='#eef0ef';g.fillRect(0,0,w,h);g.strokeStyle='#9aa0a2';g.lineWidth=3;for(let k=1;k<6;k++){const m=k*w/13;g.strokeRect(m,m,w-2*m,h-2*m);}g.fillStyle='#2b3033';g.fillRect(w*.42,w*.42,w*.16,w*.16);g.strokeStyle='#c4c8c9';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();},256,256),
   grille:tex((g,w,h)=>{g.fillStyle='#e8eae9';g.fillRect(0,0,w,h);g.fillStyle='#4a5053';for(let x=10;x<w-10;x+=8)g.fillRect(x,10,4,h-20);},256,256),
   tile:tex((g,w,h)=>{g.fillStyle='#e6e7e3';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.05})`;g.fillRect(rnd()*w,rnd()*h,1,1);}g.fillStyle='#b9bcb8';g.fillRect(0,0,w,3);g.fillRect(0,0,3,h);},256,256,true),
   carpet:tex((g,w,h)=>{g.fillStyle='#3a3f44';g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=`rgba(255,255,255,${rnd()*.05})`;g.fillRect(rnd()*w,rnd()*h,1,1);}},256,256,true),
   epoxy:tex((g,w,h)=>{g.fillStyle='#5a6a66';g.fillRect(0,0,w,h);for(let i=0;i<4000;i++){g.fillStyle=`rgba(255,255,255,${rnd()*.04})`;g.fillRect(rnd()*w,rnd()*h,2,2);}for(let i=0;i<40;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.06})`;g.beginPath();g.arc(rnd()*w,rnd()*h,10+rnd()*40,0,7);g.fill();}},512,512,true),
   concrete:tex((g,w,h)=>{g.fillStyle='#6a7074';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=80+Math.floor(rnd()*50);g.fillStyle=`rgba(${v},${v+4},${v+8},${rnd()*.25})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);}},512,512,true),
   block:tex((g,w,h)=>{g.fillStyle='#9ea3a2';g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.06})`;g.fillRect(rnd()*w,rnd()*h,2,2);}g.fillStyle='#868b8a';for(let y=0;y<h;y+=64){g.fillRect(0,y,w,3);const o=(y/64)%2?w/4:0;for(let x=o;x<w+w/2;x+=w/2)g.fillRect(x,y,3,64);}},512,512,true),
   clad:tex((g,w,h)=>{g.fillStyle='#343b40';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x,0,3,h);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+3,0,2,h);}},256,256,true),
   windows:tex((g,w,h)=>{g.fillStyle='#0c1318';g.fillRect(0,0,w,h);const cols=8,rows=1;for(let c=0;c<cols;c++){const x=c*w/cols;const lit=rnd();const gr=g.createLinearGradient(0,0,0,h);if(lit<.7){gr.addColorStop(0,'#ffd9a3');gr.addColorStop(.6,'#f2b977');gr.addColorStop(1,'#a8784a');}else{gr.addColorStop(0,'#1b2a33');gr.addColorStop(1,'#0e161b');}g.fillStyle=gr;g.fillRect(x+4,6,w/cols-8,h-18);g.fillStyle='rgba(0,0,0,.35)';for(let k=0;k<3;k++)g.fillRect(x+8+k*(w/cols-16)/3,h*.55,(w/cols-16)/3-6,h*.35);}g.fillStyle='#20272c';g.fillRect(0,h-12,w,12);},1024,128,true),
   ground:tex((g,w,h)=>{g.fillStyle='#1d241d';g.fillRect(0,0,w,h);for(let i=0;i<8000;i++){g.fillStyle=`rgba(${60+rnd()*40},${70+rnd()*40},${50+rnd()*30},${rnd()*.15})`;g.fillRect(rnd()*w,rnd()*h,2,2);}},512,512,true),
   paving:tex((g,w,h)=>{g.fillStyle='#34383a';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.1})`;g.fillRect(rnd()*w,rnd()*h,2,2);}g.strokeStyle='rgba(20,22,24,.5)';g.lineWidth=2;for(let x=0;x<=w;x+=w/4){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();g.beginPath();g.moveTo(0,x);g.lineTo(w,x);g.stroke();}},256,256,true),
   fins:tex((g,w,h)=>{g.fillStyle='#3a4046';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=6){g.fillStyle='#4c535a';g.fillRect(0,y,w,2);}},64,128,true),
   hpgrille:tex((g,w,h)=>{g.fillStyle='#d9dcdc';g.fillRect(0,0,w,h);g.fillStyle='#1b1f22';for(let y=16;y<h-16;y+=10)g.fillRect(12,y,w-24,5);},256,256),
   screen:tex((g,w,h)=>{g.fillStyle='#07131b';g.fillRect(0,0,w,h);const c=['#5cbbe8','#5ec58c','#e4ae46'];for(let i=0;i<4;i++){g.fillStyle='#0d1f2a';g.fillRect(8+i*(w/4),10,w/4-14,h-20);g.fillStyle=c[i%3];for(let k=0;k<5;k++)g.fillRect(14+i*(w/4),18+k*12,20+rnd()*30,4);}},256,96)
  };
  return TX;
}
const MAT={};
function mats(){
  if(MAT.ready) return MAT; const T=textures();
  const S=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.7,metalness:.05},o));
  Object.assign(MAT,{ready:true,
    galv:S({map:T.galv,roughness:.38,metalness:.85,color:0xd9dee0}), spiral:S({map:T.spiral,roughness:.35,metalness:.85,color:0xe0e4e6}),
    flange:S({color:0x7d878c,roughness:.35,metalness:.85}), rod:S({color:0x5c6469,roughness:.4,metalness:.8}), strut:S({color:0x8a9296,roughness:.45,metalness:.7}),
    panel:S({map:T.panel,roughness:.5,metalness:.25,color:0xa3a9ab}), door:S({map:T.door,roughness:.5,metalness:.25,color:0x98abb6}), ahuBase:S({color:0x2c3237,roughness:.5,metalness:.6}),
    coil:S({map:T.coil,roughness:.5,metalness:.6}), filter:S({map:T.filter,roughness:.9}),
    blade:S({map:T.blade,transparent:true,alphaTest:.3,roughness:.4,metalness:.5,side:THREE.DoubleSide}), guard:S({map:T.guard,transparent:true,alphaTest:.3,roughness:.4,metalness:.7,side:THREE.DoubleSide}),
    glassWin:new THREE.MeshPhysicalMaterial({color:0x9fc0d0,roughness:.05,metalness:0,transparent:true,opacity:.22,depthWrite:false}),
    louvre:S({map:T.louvre,roughness:.5,metalness:.6}), frame:S({color:0x1a1e21,roughness:.4,metalness:.7}), dark:S({color:0x15191c,roughness:.6,metalness:.3}),
    diffuser:S({map:T.diffuser,roughness:.4,metalness:.2}), grille:S({map:T.grille,roughness:.45,metalness:.2}),
    tile:S({map:T.tile,roughness:.9,transparent:true}), tbar:S({color:0xf2f2f0,roughness:.5,transparent:true}),
    ledPanel:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff4e6,emissiveIntensity:1.3}),
    batten:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xe8f2ff,emissiveIntensity:1.6}),
    carpet:S({map:T.carpet,roughness:.95}), epoxy:S({map:T.epoxy,roughness:.35,metalness:.05}), concrete:S({map:T.concrete,roughness:.9}),
    block:S({map:T.block,roughness:.92,color:0xa9adab}), plaster:S({color:0xc9ccc9,roughness:.9}), slab:S({map:T.concrete,roughness:.9,color:0x80868a}),
    clad:S({map:T.clad,roughness:.55,metalness:.45}), coping:S({color:0x2a3034,roughness:.4,metalness:.7}),
    windows:new THREE.MeshStandardMaterial({map:T.windows,emissive:0xffffff,emissiveMap:T.windows,emissiveIntensity:1.25,roughness:.2,metalness:.3}),
    mullion:S({color:0x1b2024,roughness:.4,metalness:.7}), ground:S({map:T.ground,roughness:1}), paving:S({map:T.paving,roughness:.85}), road:S({color:0x15181a,roughness:.4,metalness:.1}),
    desk:S({color:0xc4c8c7,roughness:.5}), chair:S({color:0x22272b,roughness:.6}), screen:new THREE.MeshStandardMaterial({map:T.screen,emissive:0xffffff,emissiveMap:T.screen,emissiveIntensity:1.4,roughness:.3}),
    steel:S({color:0x9aa4a8,roughness:.4,metalness:.75}), steelDark:S({color:0x3b4348,roughness:.45,metalness:.6}), stainless:S({color:0xc4cacd,roughness:.22,metalness:.95}),
    alu:S({color:0x8f979c,roughness:.34,metalness:.85}), rubber:S({color:0x141618,roughness:.8}), yellow:S({color:0xe8b62c,roughness:.5}),
    castIron:S({color:0x2f4a5c,roughness:.5,metalness:.4}), motor:S({map:T.fins,color:0x9aa3aa,roughness:.45,metalness:.55}), bronze:S({color:0x9a7447,roughness:.35,metalness:.85}),
    red:S({color:0xb3261e,roughness:.45,metalness:.2}), redVessel:S({color:0xc0342b,roughness:.35,metalness:.3}), white:S({color:0xeef0ef,roughness:.35}), grp:S({color:0x9fb3a0,roughness:.6}),
    hpBody:S({color:0xe3e5e4,roughness:.4,metalness:.3}), hpGrille:S({map:T.hpgrille,roughness:.5,metalness:.3}), plinth:S({map:T.concrete,roughness:.9,color:0xa9aeb0}),
    gauge:S({color:0xf5f5f0,roughness:.3}), brass:S({color:0xb89048,roughness:.3,metalness:.9}), wheel:S({color:0xb3261e,roughness:.4,metalness:.3}),
    lamp:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffc98a,emissiveIntensity:6}), inner:new THREE.MeshStandardMaterial({color:0x223038,emissive:0x9fd2ff,emissiveIntensity:.8,roughness:.6})
  });
  return MAT;
}

/* ---------- geometry helpers ---------- */
function box(w,h,d,m,x,y,z,g){ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; if(g) g.add(o); return o; }
function boxAB(a,b,m,g){ return box(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),Math.abs(b[2]-a[2]),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,g); }
function cyl(r,len,m,g,seg=24,r2){ const o=new THREE.Mesh(new THREE.CylinderGeometry(r2===undefined?r:r2,r,len,seg),m); o.castShadow=o.receiveShadow=true; if(g) g.add(o); return o; }
const UP=V3(0,1,0);
function cylBetween(a,b,r,m,g,seg=20){ const A=V3(...a),B=V3(...b),d=B.clone().sub(A),L=d.length(); const o=cyl(r,L,m,g,seg); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; }
function sphere(r,m,x,y,z,g){ const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m); o.position.set(x,y,z); o.castShadow=true; if(g) g.add(o); return o; }

/* ---------- final shader + viewer ---------- */
const FINAL={uniforms:{tDiffuse:{value:null},exposure:{value:1.0},time:{value:0},vig:{value:.34},grain:{value:.03}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;uniform float exposure,time,vig,grain;varying vec2 vUv;'+
 'vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}'+
 'vec3 toS(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}'+
 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}'+
 'void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*exposure;c=toS(aces(c));vec2 d=vUv-0.5;c*=1.0-vig*dot(d,d)*1.6;c+=(h(vUv*1000.0)-0.5)*grain;gl_FragColor=vec4(c,1.0);}'};
const viewers=[];
class Viewer{
  constructor(canvas,{post=true,bg=0x05070a}={}){
    this.canvas=canvas; this.host=canvas.parentElement;
    const small=Math.min(window.innerWidth,window.innerHeight)<700;
    const r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    this.usePost=post&&!small&&r.capabilities.isWebGL2&&!!THREE.EffectComposer&&!!THREE.UnrealBloomPass;
    r.setPixelRatio(Math.min(window.devicePixelRatio,this.usePost?1.5:2));
    r.outputEncoding=THREE.sRGBEncoding; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
    r.toneMapping=this.usePost?THREE.NoToneMapping:THREE.ACESFilmicToneMapping; r.toneMappingExposure=1;
    this.r=r; this.scene=new THREE.Scene(); this.scene.background=new THREE.Color(bg);
    const pm=new THREE.PMREMGenerator(r); this.scene.environment=pm.fromScene(new THREE.RoomEnvironment(),0.04).texture; pm.dispose();
    this.persp=new THREE.PerspectiveCamera(40,1,0.05,3000); this.cam=this.persp;
    if(this.usePost){
      const rt=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,samples:4});
      this.composer=new THREE.EffectComposer(r,rt); this.rp=new THREE.RenderPass(this.scene,this.cam); this.composer.addPass(this.rp);
      this.bloom=new THREE.UnrealBloomPass(new THREE.Vector2(256,256),0.42,0.4,1.05); this.composer.addPass(this.bloom);
      this.fin=new THREE.ShaderPass(FINAL); this.composer.addPass(this.fin);
    }
    this.visible=true; this.w=1; this.h=1;
    new ResizeObserver(()=>this.resize()).observe(this.host); this.resize();
    new IntersectionObserver(es=>{ this.visible=es[0].isIntersecting; },{rootMargin:'100px'}).observe(this.host);
    viewers.push(this);
  }
  resize(){ const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight); this.w=w;this.h=h; this.r.setSize(w,h,false); this.persp.aspect=w/h; this.persp.updateProjectionMatrix(); if(this.composer) this.composer.setSize(w,h); }
  render(t){ if(this.composer){ this.rp.camera=this.cam; this.fin.uniforms.time.value=t%10; this.composer.render(); } else this.r.render(this.scene,this.cam); }
}
let last=performance.now();
function loop(now){ requestAnimationFrame(loop); const dt=Math.min(0.05,(now-last)/1000); last=now; for(const v of viewers){ if(!v.visible) continue; if(v.tick) v.tick(dt,now); v.render(now/1000); } }

/* ---------- environment ---------- */
function dusk(sc,{fog=[0x2a2530,120,700]}={}){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 p;void main(){float h=clamp(p.y,-0.1,1.0);vec3 top=vec3(0.015,0.03,0.06);vec3 mid=vec3(0.07,0.1,0.16);vec3 hor=vec3(0.55,0.32,0.2);vec3 c=mix(hor,mid,smoothstep(0.0,0.18,h));c=mix(c,top,smoothstep(0.18,0.7,h));gl_FragColor=vec4(c,1.0);}'}));
  sc.add(sky); sc.fog=new THREE.Fog(...fog);
  sc.add(new THREE.HemisphereLight(0x6f86a8,0x1a120c,0.4));
  const sun=new THREE.DirectionalLight(0xffb27a,1.5); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0004; sc.add(sun); sc.add(sun.target);
  const M=mats();
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),M.ground); M.ground.map.repeat.set(300,300); ground.rotation.x=-Math.PI/2; ground.position.y=-0.05; ground.receiveShadow=true; sc.add(ground);
  return {sky,sun};
}
function streetLights(sc,xs,z){ const M=mats(); xs.forEach(x=>{ const pole=cyl(0.07,6.5,M.steelDark,sc,8,0.05); pole.position.set(x,3.25,z); box(0.7,0.12,0.28,M.lamp,x,6.5,z-0.3,sc); }); }

/* office building with a ground floor that is modelled inside.
   footprint x0..x1, z0..z1, floors of height fh. Returns fade handles. */
function officeBlock(sc,o){
  const M=mats(), G=new THREE.Group(); sc.add(G);
  const {x0,x1,z0,z1,fh,floors}=o, W=x1-x0, D=z1-z0, H=fh*floors;
  const out={group:G,front:[],fadeMats:[]};
  // upper floors: lit window bands + spandrels (exterior only)
  for(let f=1;f<floors;f++){
    const y=f*fh; const wm=M.windows.clone(); wm.map=M.windows.map.clone(); wm.map.needsUpdate=true; wm.map.repeat.set(W/12,1); wm.emissiveMap=wm.map;
    const wmD=wm.clone(); wmD.map=wm.map.clone(); wmD.map.needsUpdate=true; wmD.map.repeat.set(D/12,1); wmD.map.offset.x=.37; wmD.emissiveMap=wmD.map;
    box(W,fh*.62,0.2,wm,x0+W/2,y+fh*.2+fh*.31,z1-0.1,G); box(W,fh*.62,0.2,wm,x0+W/2,y+fh*.2+fh*.31,z0+0.1,G);
    box(0.2,fh*.62,D,wmD,x1-0.1,y+fh*.2+fh*.31,z0+D/2,G); box(0.2,fh*.62,D,wmD,x0+0.1,y+fh*.2+fh*.31,z0+D/2,G);
    [[W,.26,z1],[W,.26,z0]].forEach(([w,t,z])=>{ box(w+0.3,fh*.2,0.3,M.clad,x0+W/2,y+fh*.1,z,G); box(w+0.3,fh*.18,0.3,M.clad,x0+W/2,y+fh*.91,z,G); });
    [x0,x1].forEach(x=>{ box(0.3,fh*.2,D,M.clad,x,y+fh*.1,z0+D/2,G); box(0.3,fh*.18,D,M.clad,x,y+fh*.91,z0+D/2,G); });
    for(let x=x0;x<=x1+0.01;x+=3){ box(0.12,fh*.62,0.36,M.mullion,x,y+fh*.51,z1,G); box(0.12,fh*.62,0.36,M.mullion,x,y+fh*.51,z0,G); }
  }
  // slab over ground floor, roof
  box(W,0.3,D,M.slab,x0+W/2,fh-0.15,z0+D/2,G);
  box(W,0.3,D,M.concrete,x0+W/2,H+0.15,z0+D/2,G);
  box(W+0.3,0.9,0.3,M.coping,x0+W/2,H+0.45,z1,G); box(W+0.3,0.9,0.3,M.coping,x0+W/2,H+0.45,z0,G); box(0.3,0.9,D,M.coping,x0,H+0.45,z0+D/2,G); box(0.3,0.9,D,M.coping,x1,H+0.45,z0+D/2,G);
  out.H=H; return out;
}
/* floor-plate furniture */
function officeFit(G,x0,x1,z0,z1){
  const M=mats();
  for(let x=x0+2.2;x<x1-1.5;x+=3.6) for(let z=z0+2.5;z<z1-2;z+=3.2){
    box(1.6,0.04,0.8,M.desk,x,0.74,z,G); [[-.75,-.35],[.75,-.35],[-.75,.35],[.75,.35]].forEach(([a,b])=>box(0.04,0.72,0.04,M.steelDark,x+a,0.36,z+b,G));
    box(0.55,0.34,0.03,M.screen,x,1.0,z-0.25,G); box(0.05,0.16,0.05,M.steelDark,x,0.84,z-0.27,G);
    const c=box(0.5,0.08,0.5,M.chair,x,0.46,z+0.55,G); box(0.46,0.5,0.06,M.chair,x,0.75,z+0.8,G);
  }
}

/* ---------- ventilation parts ---------- */
/* rectangular duct along an axis between two points (a,b differ in one axis). w = horizontal width, h = height */
function rectDuct(G,a,b,w,h,withFlanges=true){
  const M=mats(); const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]]; const ax=Math.abs(d[0])>1e-6?0:Math.abs(d[1])>1e-6?1:2; const L=Math.abs(d[ax]);
  const size=ax===0?[L,h,w]:ax===1?[w,L,h]:[w,h,L]; const c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
  const geo=new THREE.BoxGeometry(...size); const uv=geo.attributes.uv; for(let i=0;i<uv.count;i++){ uv.setXY(i,uv.getX(i)*Math.max(1,L/1.5),uv.getY(i)); }
  const o=new THREE.Mesh(geo,M.galv); o.position.set(...c); o.castShadow=o.receiveShadow=true; G.add(o);
  if(withFlanges){ const n=Math.floor(L/1.5); for(let i=1;i<=n;i++){ const t=i*1.5; if(L-t<0.2) continue; const p=[...a]; p[ax]+=Math.sign(d[ax])*t; const fs=ax===0?[0.05,h+0.07,w+0.07]:ax===1?[w+0.07,0.05,h+0.07]:[w+0.07,h+0.07,0.05]; box(...fs,M.flange,...p,G); } }
  return o;
}
function spiral(G,a,b,r){ const M=mats(); const o=cylBetween(a,b,r,M.spiral,G,28); const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]); const uv=o.geometry.attributes.uv; for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*L/(r*6)); return o; }
function hanger(G,x,y,z,span,top,alongX){ const M=mats(); const h=top-y; [-1,1].forEach(s=>{ const p=alongX?[x,y+h/2,z+s*span/2]:[x+s*span/2,y+h/2,z]; const r=cyl(0.006,h,M.rod,G,6); r.position.set(...p); }); box(alongX?0.045:span+0.1,0.045,alongX?span+0.1:0.045,M.strut,x,y,z,G); }
function diffuser(G,x,y,z,s=0.6){ const M=mats(); const o=new THREE.Mesh(new THREE.PlaneGeometry(s,s),M.diffuser); o.rotation.x=Math.PI/2; o.position.set(x,y-0.005,z); G.add(o); box(s*.55,0.2,s*.55,M.galv,x,y+0.1,z,G); return o; }
function grille(G,x,y,z,s=0.6){ const M=mats(); const o=new THREE.Mesh(new THREE.PlaneGeometry(s,s),M.grille); o.rotation.x=Math.PI/2; o.position.set(x,y-0.005,z); G.add(o); box(s*.8,0.25,s*.8,M.galv,x,y+0.125,z,G); return o; }
function louvre(G,w,h,x,y,z,rotY=0){ const M=mats(); const g=new THREE.Group(); const m=M.louvre.clone(); m.map=M.louvre.map.clone(); m.map.needsUpdate=true; m.map.repeat.set(1,h/0.5); box(w,h,0.12,m,0,0,0,g); box(w+0.1,0.06,0.18,M.frame,0,h/2,0,g); box(w+0.1,0.06,0.18,M.frame,0,-h/2,0,g); box(0.06,h,0.18,M.frame,-w/2,0,0,g); box(0.06,h,0.18,M.frame,w/2,0,0,g); g.position.set(x,y,z); g.rotation.y=rotY; G.add(g); return g; }

/* stacked (double-deck) AHU with thermal wheel.
   length along +z from zBack to zFront; supply deck bottom, extract deck top.
   Returns {group, fans:[], supplyOut:[x,y,z], extractIn:[..], freshIn:[..], exhaustOut:[..]} */
function makeAHU(G,{x,zBack,zFront,w=1.8,deck=1.2,base=0.15,label='AHU-01'}){
  const M=mats(), g=new THREE.Group(); G.add(g); const L=zFront-zBack, cz=(zBack+zFront)/2, H=base+deck*2;
  box(w+0.04,base,L+0.04,M.ahuBase,x,base/2,cz,g);
  // sections from front (fresh-air end) to back: [len, name]
  const secs=[[0.9,'damper'],[1.0,'filter'],[1.5,'wheel'],[1.1,'cool'],[1.0,'heat'],[L-6.4,'fan'],[0.9,'silencer']];
  let z=zFront; const fans=[];
  secs.forEach(([l,n],i)=>{
    const zc=z-l/2;
    [0,1].forEach(k=>{ const y=base+deck*k+deck/2;
      const doorSide=(n==='filter'||n==='fan'||n==='wheel');
      const pm=doorSide?M.door:M.panel;
      box(w,deck-0.02,l-0.02,M.panel,x,y,zc,g);
      if(doorSide){ const dp=new THREE.Mesh(new THREE.PlaneGeometry(l-0.16,deck-0.16),M.door); dp.rotation.y=Math.PI/2; dp.position.set(x+w/2+0.012,y,zc); g.add(dp); [-1,1].forEach(s=>box(0.03,0.06,0.03,M.steelDark,x+w/2+0.03,y+s*0.3,zc-(l/2-0.14),g)); }
    });
    // seams
    box(w+0.03,H-base,0.035,M.flange,x,base+deck,z,g);
    z-=l;
  });
  box(w+0.03,H-base,0.035,M.flange,x,base+deck,zBack,g);
  box(w+0.03,0.035,L,M.flange,x,base+deck,cz,g);
  box(w+0.03,0.035,L,M.flange,x,H,cz,g);
  // inspection window + fan in supply fan section (bottom deck)
  const fz=zFront-0.9-1.5-1.0-1.1-1.0-(L-6.4)/2;
  const win=new THREE.Mesh(new THREE.PlaneGeometry(0.45,0.45),new THREE.MeshPhysicalMaterial({color:0x223038,roughness:.05,transparent:true,opacity:.25,depthWrite:false})); win.rotation.y=Math.PI/2; win.position.set(x+w/2+0.02,base+deck/2+0.12,fz-0.35); g.add(win);
  const bd=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.5),M.inner); bd.rotation.y=Math.PI/2; bd.position.set(x+w/2+0.006,base+deck/2+0.12,fz-0.35); g.add(bd);
  const inner=box(w*.9,deck*.8,0.9,M.inner,x,base+deck/2,fz,g); inner.castShadow=false;
  const fan=new THREE.Mesh(new THREE.CircleGeometry(0.34,40),M.blade); fan.rotation.y=Math.PI/2; fan.scale.setScalar(0.66); fan.position.set(x+w/2+0.012,base+deck/2+0.12,fz-0.35); g.add(fan); fan.userData.w=18; fan.userData.axis='x'; fans.push(fan);
  // control panel + label plate
  box(0.06,0.5,0.4,M.white,x+w/2+0.03,H+0.05-0.6,zFront-0.5,g);
  const lab=document.createElement('canvas'); lab.width=256; lab.height=96; const c=lab.getContext('2d'); c.fillStyle='#f4f4f2'; c.fillRect(0,0,256,96); c.fillStyle='#14181b'; c.font='600 40px Arial'; c.fillText(label,18,46); c.font='18px Arial'; c.fillStyle='#555'; c.fillText('Supply  ·  Extract',18,78);
  const lt=new THREE.CanvasTexture(lab); lt.encoding=THREE.sRGBEncoding; const lp=new THREE.Mesh(new THREE.PlaneGeometry(0.64,0.24),new THREE.MeshStandardMaterial({map:lt,roughness:.5})); lp.rotation.y=Math.PI/2; lp.position.set(x+w/2+0.03,base+deck*1.72,zFront-1.9); g.add(lp);
  // coil connections (LTHW heating coil + CHW cooling coil), condensate trap
  const coolZ=zFront-0.9-1.0-1.5-0.55, heatZ=coolZ-1.05, wheelZ=zFront-0.9-1.0-0.75;
  // thermal wheel visible through a second inspection window
  const w2=win.clone(); w2.position.set(x+w/2+0.02,base+deck/2+0.12,wheelZ+0.25); g.add(w2); const bd2=bd.clone(); bd2.position.z=wheelZ+0.25; g.add(bd2);
  const wheel=cyl(Math.min(deck*0.95,w/2-0.04),0.25,M.coil,g,40); wheel.rotation.x=Math.PI/2; wheel.position.set(x,base+deck,wheelZ); wheel.userData.w=0.6; wheel.userData.axis='y'; fans.push(wheel);
  // condensate drain + trap under the cooling coil
  pipeRun(g,[[x+w/2-0.25,base,coolZ],[x+w/2-0.25,0.08,coolZ],[x+w/2+0.2,0.08,coolZ],[x+w/2+0.2,0.02,coolZ]],0.02,M.white);
  return {group:g,fans,H,base,deck,w,x,coilZ:[heatZ,coolZ],heatZ,coolZ,wheelZ,fanZ:fz,
    supplyOut:[x,base+deck/2,zBack], extractIn:[x,H,zBack+0.6], freshIn:[x,base+deck/2,zFront], exhaustOut:[x,H,zFront-0.45]};
}

/* air-source heat pump outdoor unit (monobloc, top discharge, 2 fans). front faces +z */
function makeASHP(G,x,z,rotY=0,spin){
  const M=mats(), g=new THREE.Group(); const L=3.2,W=1.15,H=1.75;
  box(L,0.12,W,M.steelDark,0,0.06,0,g);
  box(L,H-0.3,W,M.hpBody,0,0.12+(H-0.3)/2,0,g);
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(L-0.3,H-0.6),M.coil); gr.position.set(0,0.12+(H-0.3)/2,W/2+0.005); g.add(gr);
  const gr2=gr.clone(); gr2.rotation.y=Math.PI; gr2.position.z=-W/2-0.005; g.add(gr2);
  box(L,0.18,W,M.hpBody,0,H-0.09,0,g);
  [-L/4,L/4].forEach(fx=>{ const ring=cyl(0.5,0.2,M.hpBody,g,32); ring.position.set(fx,H+0.1,0); const b=new THREE.Mesh(new THREE.CircleGeometry(0.46,40),M.blade); b.rotation.x=-Math.PI/2; b.position.set(fx,H+0.12,0); b.userData.w=10; b.userData.axis='y'; g.add(b); spin.push(b); const gd=new THREE.Mesh(new THREE.CircleGeometry(0.5,40),M.guard); gd.rotation.x=-Math.PI/2; gd.position.set(fx,H+0.21,0); g.add(gd); });
  box(0.4,0.5,0.06,M.white,L/2-0.4,0.8,W/2+0.03,g);
  g.position.set(x,0,z); g.rotation.y=rotY; G.add(g); return g;
}

/* ---------- pipes ---------- */
/* run a pipe through points; insulation radius r; returns straight segments for sleeves */
function pipeRun(G,pts,r,m,{elbow=true}={}){
  const segs=[]; for(let i=0;i<pts.length-1;i++){ cylBetween(pts[i],pts[i+1],r,m,G,18); segs.push([pts[i],pts[i+1]]); if(elbow&&i>0) sphere(r,m,...pts[i],G); }
  return segs;
}
/* BS 1710:2014 style identification: basic green with optional code colour band, text + direction arrow (cl. 6.2, 8.2, 8.3) */
const BS={green:'#3a7d3a',aux:'#2f6fb0',grey:'#8c8f8d'};
function labelTex(text,code){ return tex((g,w,h)=>{ g.fillStyle='#d0d4d6'; g.fillRect(0,0,w,h);
  // bands along pipe (canvas y = along pipe; top = flow direction)
  const bh=h*0.16; const y0=h*0.08;
  g.fillStyle=BS.green; g.fillRect(0,y0,w,bh); if(code){ g.fillStyle=BS[code]; g.fillRect(0,y0+bh*0.3,w,bh*0.4); }
  // text (reads along the pipe, in flow direction)
  for(let k=0;k<2;k++){ g.save(); g.translate(w*(0.25+k*0.5),h*0.62); g.rotate(-Math.PI/2); g.fillStyle='#101416'; g.font='700 30px Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(text,0,0);
    // arrow toward canvas top (= flow direction)
    g.beginPath(); const ax=g.measureText(text).width/2+22; g.moveTo(ax+26,0); g.lineTo(ax,-13); g.lineTo(ax,13); g.closePath(); g.fill(); g.fillRect(ax-26,-4,26,8); g.restore(); }
},256,768); }
function pipeLabel(G,a,b,r,text,code,at=0.5){ const t=labelTex(text,code); const m=new THREE.MeshStandardMaterial({map:t,roughness:.45,metalness:.1}); const A=V3(...a),B=V3(...b),d=B.clone().sub(A),L=d.length(); if(L<1.1) return; const len=Math.min(0.9,L*0.6); const c=A.clone().add(d.clone().multiplyScalar(at)); const o=new THREE.Mesh(new THREE.CylinderGeometry(r*1.04,r*1.04,len,24,1,true),m); o.position.copy(c); o.quaternion.setFromUnitVectors(UP,d.normalize()); G.add(o); return o; }
/* animated flow chevrons (additive), one texture per service */
function chevronTex(col){ const t=tex((g,w,h)=>{ g.clearRect(0,0,w,h); g.strokeStyle=col; g.lineWidth=7; g.lineCap='round'; g.beginPath(); g.moveTo(14,h*0.62); g.lineTo(w/2,h*0.38); g.lineTo(w-14,h*0.62); g.stroke(); },64,128,true); return t; }
function flowSleeves(G,segs,r,col,list){ const t=chevronTex(col); const m=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}); list.push(t);
  segs.forEach(([a,b])=>{ const A=V3(...a),B=V3(...b),d=B.clone().sub(A),L=d.length(); if(L<0.3) return; const geo=new THREE.CylinderGeometry(r*1.07,r*1.07,L,16,1,true); const uv=geo.attributes.uv; for(let i=0;i<uv.count;i++){ uv.setXY(i,uv.getX(i)*2,uv.getY(i)*L/0.7); } const o=new THREE.Mesh(geo,m); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(UP,d.normalize()); G.add(o); }); return m; }
function valve(G,p,r,axis,m){ const M=mats(); const g=new THREE.Group(); const body=cyl(r*1.25,r*1.4,m||M.castIron,g,16); if(axis==='x') body.rotation.z=Math.PI/2; if(axis==='z') body.rotation.x=Math.PI/2; const fl=[-1,1].map(s=>{ const f=cyl(r*1.6,0.03,M.steelDark,g,20); if(axis==='x'){f.rotation.z=Math.PI/2; f.position.x=s*r*0.72;} else if(axis==='z'){ f.rotation.x=Math.PI/2; f.position.z=s*r*0.72;} else f.position.y=s*r*0.72; return f; }); const stem=cyl(0.012,r*1.3,M.steel,g,8); const off=axis==='y'?[r*1.2+0.1,0,0]:[0,r*1.2+0.1,0]; stem.position.set(off[0]/2*(axis==='y'?1:0),off[1]/2,0); if(axis==='y'){ stem.rotation.z=Math.PI/2; } const lever=box(axis==='y'?0.03:0.26,0.025,axis==='y'?0.26:0.03,M.red,off[0],off[1],0,g); g.position.set(...p); G.add(g); return g; }
function gauge(G,x,y,z){ const M=mats(); const s=cyl(0.006,0.12,M.brass,G,6); s.position.set(x,y+0.06,z); const d=cyl(0.045,0.025,M.gauge,G,20); d.rotation.x=Math.PI/2; d.position.set(x,y+0.15,z+0.012); }
/* vertical in-line pump on a horizontal pipe (axis 'x' or 'z'), motor(s) vertical above the casing.
   twin = twin-head: two heads side by side across the pipe axis on a common casing with a changeover flap */
function inlinePump(G,x,y,z,r,twin,axis='z'){
  const M=mats(), g=new THREE.Group(); const ax=axis==='z';
  const perpW=twin?r*6:r*2.8;
  box(ax?perpW:r*3.4,r*2.6,ax?r*3.4:perpW,M.castIron,0,0,0,g);
  [-1,1].forEach(s=>{ const f=cyl(r*1.55,0.035,M.castIron,g,24); if(ax){ f.rotation.x=Math.PI/2; f.position.z=s*r*1.75; } else { f.rotation.z=Math.PI/2; f.position.x=s*r*1.75; } });
  (twin?[-1.5,1.5]:[0]).forEach(o=>{ const px=ax?o*r:0, pz=ax?0:o*r;
    const lan=cyl(r*0.8,r*1.1,M.castIron,g,20); lan.position.set(px,r*1.85,pz);
    const mot=cyl(r*1.25,r*3.4,M.motor,g,28); mot.position.set(px,r*4.1,pz);
    const cow=cyl(r*1.3,r*0.5,M.steelDark,g,28); cow.position.set(px,r*6.05,pz);
    box(r*1.1,r*1.0,r*0.9,M.steelDark,px+(ax?0:r*1.5),r*4.2,pz+(ax?r*1.5:0),g); });
  g.position.set(x,y,z); G.add(g); return g;
}
/* end-suction close-coupled pump on an inertia base. suction along -x axis end, discharge up. */
function endSuction(G,x,z,r){
  const M=mats(), g=new THREE.Group();
  box(1.9,0.28,0.95,M.concrete,0,0.24,0,g); [[-.8,-.35],[.8,-.35],[-.8,.35],[.8,.35]].forEach(([a,b])=>{ const s=cyl(0.06,0.1,M.rubber,g,12); s.position.set(a,0.05,b); });
  box(1.5,0.08,0.6,M.steelDark,0.1,0.42,0,g);
  const vol=cyl(0.32,0.24,M.castIron,g,32); vol.rotation.x=Math.PI/2; vol.position.set(-0.45,0.85,0);
  const suc=cyl(r,0.35,M.castIron,g,20); suc.rotation.z=Math.PI/2; suc.position.set(-0.75,0.85,0);
  const dis=cyl(r*0.9,0.3,M.castIron,g,20); dis.position.set(-0.45,1.2,0);
  const brk=box(0.25,0.35,0.3,M.castIron,-0.2,0.65,0,g);
  const mot=cyl(0.24,0.75,M.motor,g,28); mot.rotation.z=Math.PI/2; mot.position.set(0.3,0.78,0);
  const fanc=cyl(0.25,0.12,M.steelDark,g,28); fanc.rotation.z=Math.PI/2; fanc.position.set(0.74,0.78,0);
  box(0.2,0.14,0.22,M.steelDark,0.3,1.08,0,g); [-0.2,0.5].forEach(fx=>box(0.12,0.3,0.4,M.castIron,fx,0.58,0,g));
  g.position.set(x,0,z); G.add(g); return {g,suction:[x-0.93,0.85,z],discharge:[x-0.45,1.35,z]};
}
/* cold water booster set: n vertical multistage pumps between suction & discharge manifolds, with a pressure vessel */
function boosterSet(G,x,z,n=3){
  const M=mats(), g=new THREE.Group(); const sp=0.55;
  box(sp*n+0.5,0.1,1.1,M.steelDark,0,0.05,0,g);
  for(let i=0;i<n;i++){ const px=(i-(n-1)/2)*sp; const st=cyl(0.1,0.7,M.stainless,g,24); st.position.set(px,0.45,0); const base=cyl(0.13,0.12,M.stainless,g,24); base.position.set(px,0.16,0); const mot=cyl(0.12,0.42,M.motor,g,24); mot.position.set(px,1.05,0); const cap=cyl(0.125,0.06,M.steelDark,g,24); cap.position.set(px,1.29,0);
    cylBetween([px,0.2,0],[px,0.2,0.4],0.04,M.stainless,g,12); cylBetween([px,0.6,0],[px,0.6,-0.4],0.035,M.stainless,g,12); valve(g,[px,0.2,0.32],0.04,'z',M.stainless); valve(g,[px,0.6,-0.32],0.035,'z',M.stainless); }
  const w=sp*n; cylBetween([-w/2-0.1,0.2,0.4],[w/2+0.1,0.2,0.4],0.065,M.stainless,g,18); cylBetween([-w/2-0.1,0.6,-0.4],[w/2+0.3,0.6,-0.4],0.06,M.stainless,g,18);
  box(0.36,0.5,0.2,M.white,-w/2-0.05,0.95,0.45,g);
  const ves=cyl(0.2,0.55,M.redVessel,g,24); ves.position.set(w/2+0.45,0.4,-0.95); const vt=sphere(0.2,M.redVessel,w/2+0.45,0.67,-0.95,g); cylBetween([w/2+0.3,0.6,-0.4],[w/2+0.45,0.6,-0.4],0.03,M.stainless,g,10); cylBetween([w/2+0.45,0.6,-0.4],[w/2+0.45,0.6,-0.75],0.03,M.stainless,g,10); vt.scale.y=0.5;
  g.position.set(x,0,z); G.add(g); return {g,suction:[x-w/2-0.1,0.2,z+0.4],discharge:[x+w/2+0.3,0.6,z-0.4]};
}
/* small wet-rotor circulator on a horizontal pipe (axis x) */
function circulator(G,x,y,z,m){ const M=mats(), g=new THREE.Group(); g.scale.setScalar(1.4); const b=cyl(0.07,0.2,m||M.bronze,g,20); b.rotation.z=Math.PI/2; const mo=cyl(0.075,0.16,M.steelDark,g,20); mo.rotation.x=Math.PI/2; mo.position.set(0,0,0.12); const hd=box(0.12,0.1,0.06,M.red,0,0,0.22,g); g.position.set(x,y,z); G.add(g); return g; }

/* ---------- particles (airflow) ---------- */
let DOT=null;
const CC={c:[0.34,0.72,0.95],h:[1.2,0.42,0.22],y:[1.1,0.8,0.25],g:[0.6,0.64,0.66],w:[0.9,0.95,1.0]};
function makeFX(paths,size){
  if(!paths.length) return null; const N=paths.length;
  paths.forEach(p=>{ p.seg=[];p.L=0; for(let i=0;i<p.pts.length-1;i++){ const a=p.pts[i],b=p.pts[i+1]; const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||0.001; p.seg.push(d); p.L+=d; } p.t=Math.random(); p.cc=p.cols.map(k=>CC[k]); });
  const pos=new Float32Array(N*3),col=new Float32Array(N*3);
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  if(!DOT){ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.35,'rgba(255,255,255,.55)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); DOT=new THREE.CanvasTexture(c); }
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size,map:DOT,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
  pts.frustumCulled=false; const fx={paths,pos,col,pts}; stepFX(fx,0); return fx;
}
function stepFX(fx,dt){
  if(!fx) return; const {paths,pos,col,pts}=fx;
  for(let i=0;i<paths.length;i++){ const p=paths[i]; p.t+=dt*p.sp/p.L; if(p.t>1) p.t-=1; let d=p.t*p.L,j=0; while(j<p.seg.length-1&&d>p.seg[j]){ d-=p.seg[j]; j++; } const u=Math.min(1,d/p.seg[j]); const a=p.pts[j],b=p.pts[j+1],ca=p.cc[j],cb=p.cc[j+1];
    pos[i*3]=a[0]+(b[0]-a[0])*u; pos[i*3+1]=a[1]+(b[1]-a[1])*u; pos[i*3+2]=a[2]+(b[2]-a[2])*u;
    const fade=Math.min(1,p.t*8,(1-p.t)*8); col[i*3]=(ca[0]+(cb[0]-ca[0])*u)*fade; col[i*3+1]=(ca[1]+(cb[1]-ca[1])*u)*fade; col[i*3+2]=(ca[2]+(cb[2]-ca[2])*u)*fade; }
  pts.geometry.attributes.position.needsUpdate=true; pts.geometry.attributes.color.needsUpdate=true;
}
const jit=(a,s)=>a+(Math.random()-0.5)*s;

/* ---------- scroll hero ---------- */
/* keys: [{p:[x,y,z],t:[x,y,z],fov}], fades: [{mats:[],objs:[],a,b}] (opacity 1→0 across progress a..b) */
function scrollHero(v,{keys,fades=[],spin=[],fx=[],flowTex=[],labels=[],labelsFrom=0.86,portraitPull=1.35,onTick}){
  const P=new THREE.CatmullRomCurve3(keys.map(k=>V3(...k.p)),false,'centripetal'), T=new THREE.CatmullRomCurve3(keys.map(k=>V3(...k.t)),false,'centripetal');
  const fovs=keys.map(k=>k.fov||42);
  v.prog=0; v.target=0; const tp=new THREE.Vector3(),tt=new THREE.Vector3();
  fades.forEach(f=>f.mats.forEach(m=>{ m.transparent=true; m.userData.o=m.opacity; }));
  const sec=$('hero'), bar=$('hero-p'), cue=$('cue'), beat=$('beat')||document.querySelector('.beat'), nav=$('nav'), stg=sec.querySelector('.stage');
  const tagHost=$('tags'); const tagEls=labels.map(l=>{ const d=document.createElement('div'); d.className='tag'; d.innerHTML=`<b>${l.t}</b>${l.s?`<span>${l.s}</span>`:''}`; tagHost.appendChild(d); return d; });
  const onScroll=()=>{ const rc=sec.getBoundingClientRect(); const top=parseFloat(getComputedStyle(stg).top)||0; const p=clamp((top-rc.top)/Math.max(1,rc.height-stg.offsetHeight),0,1); v.target=p; bar.style.width=(p*100)+'%'; beat.classList.toggle('on',p<0.22); cue.style.opacity=p>0.04?0:1; if(nav) nav.classList.toggle('solid',rc.bottom<80); };
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
  const pv=new THREE.Vector3();
  v.tick=(dt,now)=>{
    onScroll();
    v.prog+=(v.target-v.prog)*Math.min(1,dt*3.2); const q=clamp(v.prog,0,1);
    const u=q; P.getPoint(u,tp); T.getPoint(u,tt);
    const fi=q*(fovs.length-1), i0=Math.min(fovs.length-2,Math.floor(fi)), ff=fi-i0; let fov=fovs[i0]+(fovs[i0+1]-fovs[i0])*ff*ff*(3-2*ff);
    const asp=v.w/v.h; if(asp<1.1){ const k=1+(clamp(portraitPull/asp,1,2.4)-1)*(1-clamp(q/0.2,0,1)); tp.sub(tt).multiplyScalar(k).add(tt); fov=Math.min(75,fov*(1+(1.1-asp)*0.45)); }
    if(!REDUCE){ const w=(1-q)*0.6+0.12; tp.x+=Math.sin(now/4200)*0.25*w; tp.y+=Math.sin(now/3300)*0.12*w; }
    v.persp.position.copy(tp); v.persp.lookAt(tt); v.persp.fov=fov; v.persp.updateProjectionMatrix();
    fades.forEach(f=>{ const o=1-clamp((q-f.a)/(f.b-f.a),0,1); f.mats.forEach(m=>{ m.opacity=m.userData.o*o; m.depthWrite=o>0.98; }); (f.objs||[]).forEach(ob=>ob.visible=o>0.01); });
    if(!REDUCE){ for(const b of spin){ const w=b.userData.w||0; if(b.userData.axis==='y') b.rotation.z+=dt*w; else b.rotation.z+=dt*w; } fx.forEach(f=>stepFX(f,dt)); flowTex.forEach(t=>{ t.offset.y-=dt*0.9; }); }
    // labels
    const lo=clamp((q-labelsFrom)/(1-labelsFrom)*1.6,0,1);
    labels.forEach((l,i)=>{ const el=tagEls[i]; pv.set(...l.p).project(v.persp); const vis=lo>0.02&&pv.z<1&&Math.abs(pv.x)<0.98&&Math.abs(pv.y)<0.95; el.style.opacity=vis?lo:0; if(vis){ const sx=(pv.x+1)/2*v.w, sy=(1-pv.y)/2*v.h, ew=el.offsetWidth, fl=(l.left&&sx-ew-24>0)||sx+ew+24>v.w; el.classList.toggle('flip',fl); el.style.transform=`translate(${(fl?sx-ew-20:sx).toFixed(1)}px,${sy.toFixed(1)}px)`; } });
    if(v.fin&&v.expo) v.fin.uniforms.exposure.value=v.expo(q);
    if(onTick) onTick(dt,q,now);
  };
  if(REDUCE){ v.target=v.prog=1; }
  window.__hero=v;
}
function boot(init){ if(!(window.THREE&&THREE.RoomEnvironment)) return; try{ init(); requestAnimationFrame(loop); }catch(e){ console.error(e); } }
