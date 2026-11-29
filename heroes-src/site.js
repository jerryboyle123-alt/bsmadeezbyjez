/* ---------- shared site: 3-storey office, ground-floor plantroom (x 0–10) + open-plan office (x 10–36) ---------- */
const SITE={X:36,Z:18,FH:4,FLOORS:3,PR:10,CEIL:2.8,SLAB:3.85};
function buildSite(v,{officeFit:fit=true}={}){
  const sc=v.scene, M=mats(), {X,Z,FH,PR,CEIL,SLAB}=SITE;
  const env=dusk(sc); v.sun=env.sun;
  const sun=env.sun; sun.position.set(80,26,-40); sun.target.position.set(18,0,9); const s2=sun.shadow.camera; s2.left=-45;s2.right=45;s2.top=45;s2.bottom=-45;s2.far=260; s2.updateProjectionMatrix();
  const G=new THREE.Group(); sc.add(G);
  // paving apron + road + lamps
  const pav=M.paving; pav.map.repeat.set(12,8); const ap=new THREE.Mesh(new THREE.PlaneGeometry(72,48),pav); ap.rotation.x=-Math.PI/2; ap.position.set(X/2,-0.02,Z/2+6); ap.receiveShadow=true; sc.add(ap);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(600,9),M.road); road.rotation.x=-Math.PI/2; road.position.set(X/2,-0.01,Z+34); road.receiveShadow=true; sc.add(road);
  streetLights(sc,[-30,-12,6,24,42,60,78],Z+29);
  [[-12,Z+29],[24,Z+29],[60,Z+29]].forEach(([x,z])=>{ const l=new THREE.PointLight(0xffc48a,2.2,22,2); l.position.set(x,6,z); sc.add(l); });
  const blk=officeBlock(sc,{x0:0,x1:X,z0:0,z1:Z,fh:FH,floors:SITE.FLOORS});
  // ---- ground floor ----
  // floors
  const ep=M.epoxy; ep.map.repeat.set(3,5); boxAB([0,-0.02,0],[PR,0.02,Z],ep,G);
  const cp=M.carpet; cp.map.repeat.set(12,6); boxAB([PR,-0.02,0],[X,0.02,Z],cp,G);
  // plantroom walls (cladding outside, block inside) - front has double door and intake louvre
  const bm=M.block; bm.map.repeat.set(2,1);
  const front=[]; const add=(a,b,m)=>{ const o=boxAB(a,b,m,G); return o; };
  const wallMat=M.clad.clone(); wallMat.map=M.clad.map.clone(); wallMat.map.needsUpdate=true; wallMat.map.repeat.set(3,1);
  front.push(add([0,0,Z-0.15],[2.4,SLAB,Z+0.15],wallMat), add([4.6,0,Z-0.15],[6,SLAB,Z+0.15],wallMat), add([2.4,1.45,Z-0.15],[4.6,SLAB,Z+0.15],wallMat), add([2.4,0,Z-0.15],[4.6,0.2,Z+0.15],wallMat), add([8.4,0,Z-0.15],[PR,SLAB,Z+0.15],wallMat), add([6,2.6,Z-0.15],[8.4,SLAB,Z+0.15],wallMat));
  louvre(G,2.2,1.25,3.5,0.825,Z+0.18);
  // door frame + open leaves (open outward)
  add([5.94,0,Z+0.1],[6.02,2.62,Z+0.2],M.frame); add([8.38,0,Z+0.1],[8.46,2.62,Z+0.2],M.frame); add([5.94,2.58,Z+0.1],[8.46,2.66,Z+0.2],M.frame);
  const leafM=M.steelDark; [[6,1],[8.4,-1]].forEach(([hx,s])=>{ const lf=new THREE.Group(); box(1.18,2.55,0.05,leafM,s*0.59,1.29,0,lf); box(0.04,0.15,0.04,M.steel,s*1.05,1.1,0.05,lf); lf.position.set(hx,0,Z+0.2); lf.rotation.y=s*-1.75; G.add(lf); });
  const sign=document.createElement('canvas'); sign.width=256; sign.height=128; const sg=sign.getContext('2d'); sg.fillStyle='#1c5fa8'; sg.fillRect(0,0,256,128); sg.fillStyle='#fff'; sg.font='700 30px Arial'; sg.fillText('PLANT ROOM',22,56); sg.font='20px Arial'; sg.fillText('Authorised persons only',22,92); const st=new THREE.CanvasTexture(sign); st.encoding=THREE.sRGBEncoding;
  const sp=new THREE.Mesh(new THREE.PlaneGeometry(0.8,0.4),new THREE.MeshStandardMaterial({map:st,roughness:.5,emissive:0xffffff,emissiveMap:st,emissiveIntensity:.25})); sp.position.set(7.2,3.1,Z+0.16); G.add(sp);
  const wl=new THREE.PointLight(0xffe2b8,1.6,7,2); wl.position.set(7.2,3.2,Z+1.2); sc.add(wl); box(0.4,0.12,0.2,M.lamp,7.2,3.35,Z+0.25,G);
  // back + west plantroom walls
  add([0,0,-0.15],[PR,SLAB,0.15],wallMat); add([-0.15,0,0],[0.15,SLAB,Z],wallMat);
  // partition plantroom/office (fades)
  const partM=M.block.clone(); partM.map=M.block.map.clone(); partM.map.needsUpdate=true; partM.map.repeat.set(3,1);
  const part=add([PR-0.1,0,0.15],[PR+0.1,SLAB,Z-0.15],partM);
  // office glazing: front, back, east
  const glazing=(a,b,alongX)=>{ const g=boxAB(a,b,M.glassWin,G); g.castShadow=false; const L=alongX?b[0]-a[0]:b[2]-a[2]; for(let t=0;t<=L+0.01;t+=3){ const p=alongX?[a[0]+t,SLAB/2,(a[2]+b[2])/2]:[(a[0]+b[0])/2,SLAB/2,a[2]+t]; box(alongX?0.1:0.3,SLAB,alongX?0.3:0.1,M.mullion,...p,G); } box(alongX?L:0.3,0.12,alongX?0.3:L,M.mullion,alongX?(a[0]+b[0])/2:(a[0]+b[0])/2,0.06,alongX?(a[2]+b[2])/2:(a[2]+b[2])/2,G); };
  glazing([PR,0,Z-0.05],[X,SLAB,Z+0.05],true); glazing([PR,0,-0.05],[X,SLAB,0.05],true); glazing([X-0.05,0,0],[X+0.05,SLAB,Z],false);
  // plantroom lighting
  for(let z=3;z<Z-1;z+=4.5){ box(1.5,0.06,0.12,M.batten,6.4,3.64,z,G); box(1.5,0.06,0.12,M.batten,1.9,3.64,z,G); }
  [[5.5,3.4,13],[5.5,3.4,5]].forEach(p=>{ const l=new THREE.PointLight(0xe6f0ff,1.3,12,2); l.position.set(...p); sc.add(l); });
  // office
  if(fit) officeFit(G,PR+0.4,X-0.4,0.6,Z-0.6);
  [[15,2.5,5],[15,2.5,13],[24,2.5,5],[24,2.5,13],[32,2.5,9]].forEach(p=>{ const l=new THREE.PointLight(0xfff0dc,1.1,11,2); l.position.set(...p); sc.add(l); });
  // ceiling grid + tiles (fades), LED panels stay
  const tile=M.tile; tile.map.repeat.set((X-PR)/0.6,Z/0.6);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(X-PR,Z),tile); ceil.rotation.x=Math.PI/2; ceil.position.set(PR+(X-PR)/2,CEIL,Z/2); G.add(ceil);
  const ceilTop=new THREE.Mesh(new THREE.PlaneGeometry(X-PR,Z),M.tbar); ceilTop.rotation.x=-Math.PI/2; ceilTop.position.set(PR+(X-PR)/2,CEIL+0.01,Z/2); G.add(ceilTop);
  for(let x=PR+1.8;x<X;x+=3.6) for(let z=1.4;z<Z;z+=4){ const lp=new THREE.Mesh(new THREE.PlaneGeometry(0.6,1.2),M.ledPanel); lp.rotation.x=Math.PI/2; lp.position.set(x,CEIL-0.012,z); G.add(lp); }
  return {G,part,partM,front,ceil,tileMats:[tile,M.tbar],glass:M.glassWin};
}
function ductPath(G,pts,w,h){ for(let i=0;i<pts.length-1;i++) rectDuct(G,pts[i],pts[i+1],w,h); for(let i=1;i<pts.length-1;i++){ box(w+0.02,h+0.02,Math.max(w,h)+0.02,mats().galv,...pts[i],G); } }
/* plantroom ductwork + coil pipework connected to the AHU */
function plantDucts(G,A){
  const M=mats(), {Z,PR}=SITE;
  // fresh air intake: louvre → AHU supply deck
  rectDuct(G,[3.5,0.8,Z-0.15],[3.5,0.8,15.6],1.7,1.1);
  // exhaust: AHU extract deck top (front) → high level → west wall louvre (well away from the intake)
  ductPath(G,[[3.5,2.55,15.15],[3.5,3.3,15.15],[1.0,3.3,15.15],[1.0,3.3,4.0],[0.18,3.3,4.0]],0.6,0.45);
  louvre(G,1.0,0.7,-0.2,3.3,4.0,Math.PI/2);
  // supply: AHU back → rise → silencer → fire damper at partition → main along office
  ductPath(G,[[3.5,0.75,8.2],[3.5,0.75,7.4],[3.5,3.2,7.4],[5.0,3.2,7.4]],1.0,0.55);
  box(1.6,0.8,1.3,M.galv,5.9,3.2,7.4,G); for(let i=0;i<4;i++) box(1.5,0.05,1.32,M.flange,5.9,2.88+i*0.2,7.4,G);
  rectDuct(G,[6.7,3.2,7.4],[PR,3.2,7.4],1.0,0.55);
  box(0.28,0.68,1.14,M.red,PR,3.2,7.4,G);
  ductPath(G,[[3.5,2.55,8.8],[3.5,3.38,8.8],[3.5,3.38,14.2],[5,3.38,14.2]],0.8,0.45);
  rectDuct(G,[5,3.38,14.2],[PR,3.38,14.2],0.8,0.45); box(0.28,0.56,0.94,M.red,PR,3.38,14.2,G);
  const cx=A.x+A.w/2; [[A.heatZ,M.red],[A.coolZ,M.castIron]].forEach(([cz,m])=>{ [0,0.2].forEach(dz=>{ pipeRun(G,[[cx,0.55,cz+dz],[cx+0.35,0.55,cz+dz],[cx+0.35,3.5,cz+dz]],0.045,m); valve(G,[cx+0.35,1.3,cz+dz],0.045,'y'); }); });
}
