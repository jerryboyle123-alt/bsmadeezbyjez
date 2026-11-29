/* ---------- WATER SERVICES: start on the pipes → along the service corridor → plantroom header and pumps ---------- */
boot(()=>{
  const v=new Viewer($('hero-c'),{post:true,bg:0x07090b}); const sc=v.scene; sc.environmentIntensity=0.5; const M=mats();
  sc.add(new THREE.HemisphereLight(0x8aa0b8,0x1a1510,0.35)); sc.fog=new THREE.Fog(0x07090b,18,60);
  const G=new THREE.Group(); sc.add(G);
  const PX=20, PZ=12, PH=4.5, CX=72, CZ0=4.5, CZ1=10, CH=3.6;
  // plantroom shell
  const ep=M.epoxy; ep.map.repeat.set(5,3); boxAB([0,-0.05,0],[PX,0,PZ],ep,G);
  const bm=M.block; bm.map.repeat.set(3,1);
  const bw=(a,b,rx,ry)=>{ const m=bm.clone(); m.map=bm.map.clone(); m.map.needsUpdate=true; m.map.repeat.set(rx,ry); return boxAB(a,b,m,G); };
  bw([-0.2,0,-0.2],[PX,PH,0],5,1.2); bw([-0.2,0,0],[0,PH,PZ],3,1.2); bw([-0.2,0,PZ],[PX+0.2,PH,PZ+0.2],5,1.2);
  bw([PX,0,0],[PX+0.2,PH,CZ0],1.2,1.2); bw([PX,0,CZ1],[PX+0.2,PH,PZ],0.6,1.2); bw([PX,CH,CZ0],[PX+0.2,PH,CZ1],1.4,0.3);
  boxAB([0,PH,0],[PX,PH+0.3,PZ],M.slab,G);
  // corridor
  const cc=M.concrete.clone(); cc.map=M.concrete.map.clone(); cc.map.needsUpdate=true; cc.map.repeat.set(8,2); boxAB([PX,-0.05,CZ0],[CX,0,CZ1],cc,G);
  bw([PX,0,CZ0-0.2],[CX,CH,CZ0],7,0.9); bw([PX,0,CZ1],[CX,CH,CZ1+0.2],7,0.9); boxAB([PX,CH,CZ0],[CX,CH+0.3,CZ1],M.slab,G);
  for(let x=PX+3;x<CX;x+=5){ box(1.2,0.06,0.1,M.batten,x,CH-0.05,CZ0+0.8,G); const l=new THREE.PointLight(0xdfeaff,1.1,9,2); l.position.set(x,CH-0.4,CZ0+1.2); sc.add(l); }
  for(let x=2.5;x<PX;x+=4.5) for(const z of [3,8.5]){ box(1.5,0.06,0.12,M.batten,x,PH-0.1,z,G); }
  [[4,3.8,6],[10,3.8,6],[16,3.8,6]].forEach(p=>{ const l=new THREE.PointLight(0xe8f0ff,1.8,14,2); l.position.set(...p); sc.add(l); });
  const warm=new THREE.PointLight(0xffc48a,1.2,10,2); warm.position.set(9,1.2,7); sc.add(warm);

  // ---------- pipework ----------
  const r=0.068, flowTex=[], Y=3.0;
  const svc={
    lf:{col:'#ff6a3d',txt:'LTHW FLOW'}, lr:{col:'#ffae6b',txt:'LTHW RETURN'},
    cf:{col:'#3fa9ff',txt:'CHW FLOW'}, cr:{col:'#8fd3ff',txt:'CHW RETURN'},
    cw:{col:'#38e0c8',txt:'COLD WATER',code:'aux'}, hf:{col:'#ff5a8a',txt:'HOT WATER FLOW',code:'aux'}, hr:{col:'#ff9dbd',txt:'HOT WATER RETURN',code:'aux'}};
  const run=(k,pts,rr=r,labels=[])=>{ const s=pipeRun(G,pts,rr,M.alu); flowSleeves(G,s,rr,svc[k].col,flowTex); labels.forEach(([i,at])=>pipeLabel(G,pts[i],pts[i+1],rr,svc[k].txt,svc[k].code,at)); return s; };
  const LBL=[[0.12],[0.35],[0.6],[0.85]];
  const corr=(k,pts)=>run(k,pts,r,LBL.map(([a])=>[pts.findIndex((p,i)=>i<pts.length-1&&Math.abs(pts[i+1][0]-p[0])>10),a]).filter(x=>x[0]>=0));
  // LTHW headers, heat source connections
  run('lf',[[6,1.5,0.05],[6,1.5,1.2],[11.6,1.5,1.2]],0.1); run('lr',[[11.6,0.7,1.2],[6,0.7,1.2],[6,0.7,0.05]],0.1);
  pipeLabel(G,[6,1.5,1.2],[11.6,1.5,1.2],0.1,'LTHW FLOW',null,0.3); pipeLabel(G,[11.6,0.7,1.2],[6,0.7,1.2],0.1,'LTHW RETURN',null,0.72);
  [6.8,9.2,11.1].forEach(x=>{ box(0.08,1.5,0.08,M.steelDark,x,0.75,1.45,G); box(0.08,0.06,0.5,M.strut,x,0.52,1.2,G); box(0.08,0.06,0.5,M.strut,x,1.32,1.2,G); });
  gauge(G,7.0,1.6,1.2); gauge(G,9.0,1.6,1.2); gauge(G,7.0,0.8,1.2);
  // circuit 1 (radiators, twin-head) + circuit 2 (AHU heating coil, single-head)
  [[7.8,8.4,7.8,7.4,true],[10.0,10.6,7.0,6.6,false]].forEach(([xf,xr,zf,zr,twin])=>{
    corr('lf',[[xf,1.5,1.2],[xf,1.5,3.6],[xf,Y,3.6],[xf,Y,zf],[CX,Y,zf]]);
    corr('lr',[[CX,Y,zr],[xr,Y,zr],[xr,Y,3.6],[xr,0.7,3.6],[xr,0.7,1.2]]);
    inlinePump(G,xf,1.5,2.5,0.13,twin,'z'); valve(G,[xf,1.5,1.7],0.068,'z'); valve(G,[xf,1.5,3.3],0.068,'z'); if(!twin) box(0.18,0.18,0.12,M.castIron,xf,1.5,3.05,G);
    valve(G,[xr,0.7,2.4],0.068,'z'); gauge(G,xf+0.12,1.5,3.45); });
  // circuit 3: calorifier primary
  run('lf',[[11.6,1.5,1.2],[13.2,1.5,1.2],[13.2,1.5,2.0],[13.52,1.5,2.0]],0.06); run('lr',[[13.52,0.7,2.0],[13.2,0.7,2.0],[13.2,0.7,1.2],[11.6,0.7,1.2]],0.06);
  inlinePump(G,12.4,1.5,1.2,0.1,false,'x'); valve(G,[11.85,1.5,1.2],0.06,'x'); valve(G,[12.95,1.5,1.2],0.06,'x');
  // calorifier + hot water flow and secondary return (wet-rotor circulator, shaft horizontal)
  const cal=cyl(0.5,2.1,M.alu,G,36); cal.position.set(14,1.25,2.0); sphere(0.5,M.alu,14,2.3,2.0,G).scale.y=0.3; sphere(0.5,M.alu,14,0.2,2.0,G).scale.y=0.3; [[-.3,-.3],[.3,-.3],[0,.35]].forEach(([a,b])=>box(0.06,0.2,0.06,M.steelDark,14+a,0.1,2+b,G));
  corr('hf',[[14,2.35,2.0],[14,Y,2.0],[14,Y,6.2],[CX,Y,6.2]]);
  corr('hr',[[CX,Y,5.8],[15.1,Y,5.8],[15.1,Y,3.0],[15.1,0.9,3.0],[14.35,0.9,3.0],[14.35,0.9,2.36]]);
  circulator(G,14.75,0.9,3.0,M.bronze); valve(G,[14.98,0.9,3.0],0.068,'x'); valve(G,[14.52,0.9,3.0],0.068,'x');
  // chilled water: end-suction pump on an inertia base
  const ES=endSuction(G,16.8,3.0,0.07);
  run('cf',[[15.55,0.85,0.05],[15.55,0.85,3.0],[15.87,0.85,3.0]]); valve(G,[15.55,0.85,1.2],0.068,'z'); box(0.12,0.2,0.2,M.castIron,15.55,0.8,2.0,G);
  corr('cf',[[16.35,1.35,3.0],[16.35,Y,3.0],[16.35,Y,5.4],[CX,Y,5.4]]); valve(G,[16.35,1.9,3.0],0.068,'y'); box(0.18,0.14,0.18,M.castIron,16.35,1.6,3.0,G);
  corr('cr',[[CX,Y,5.0],[18.3,Y,5.0],[18.3,Y,0.05]]);
  // cold water: sectional storage tank → booster set → boosted cold water
  const T=tex((g,w,h)=>{ g.fillStyle='#8fa596'; g.fillRect(0,0,w,h); g.strokeStyle='#6f8577'; g.lineWidth=6; for(let x=0;x<=w;x+=w/4){ g.strokeRect(x+3,3,w/4-6,h-6);} for(let i=0;i<30;i++){ g.strokeStyle='rgba(60,80,66,.35)'; g.lineWidth=2; g.beginPath(); g.arc(w/8+(i%4)*w/4,h/2,18+(i>>2)*6,0,7); g.stroke(); } },512,128,true);
  const tm=new THREE.MeshStandardMaterial({map:T,roughness:.6}); boxAB([0.5,0,0.4],[4.7,0.3,2.9],M.plinth,G); boxAB([0.6,0.3,0.5],[4.6,2.3,2.8],tm,G); boxAB([0.55,2.3,0.45],[4.65,2.36,2.85],M.grp,G);
  for(let y=0.5;y<2.3;y+=0.28) box(0.4,0.03,0.03,M.yellow,4.66,y,1.6,G);
  const B=boosterSet(G,3.6,4.4,3);
  run('cw',[[2.3,0.45,2.8],[2.3,0.45,4.8],[2.3,0.2,4.8],[B.suction[0],0.2,4.8]],0.06); valve(G,[2.3,0.45,3.4],0.06,'z');
  corr('cw',[[B.discharge[0],0.6,4.0],[B.discharge[0],Y,4.0],[B.discharge[0],Y,8.2],[CX,Y,8.2]]);
  // corridor trapeze brackets
  for(let x=PX+1;x<CX;x+=2.5){ box(0.05,0.05,4.2,M.strut,x,Y-r-0.03,6.6,G); [4.55,8.65].forEach(z=>{ const rr=cyl(0.008,CH-(Y-r-0.03),M.rod,G,6); rr.position.set(x,(CH+Y-r-0.03)/2,z); }); }

  const K=[
    {p:[46.5,2.72,6.1],t:[40,2.96,6.5],fov:36},
    {p:[37,2.62,6.7],t:[28,2.9,6.8],fov:42},
    {p:[27,2.55,7.1],t:[18,2.75,6.2],fov:46},
    {p:[19.2,2.65,7.6],t:[12,2.2,4.0],fov:50},
    {p:[16.5,2.75,9.6],t:[10.5,1.4,3.0],fov:54},
    {p:[19.6,2.0,7.4],t:[7.5,1.1,1.6],fov:56}
  ];
  v.expo=q=>0.95;
  scrollHero(v,{keys:K,flowTex,portraitPull:1.0,
    labels:[
      {p:[7.8,2.6,2.5],t:'Twin-head in-line pump',s:'LTHW radiator circuit',left:true},
      {p:[10.0,2.1,2.5],t:'In-line pump',s:'AHU heating coil'},
      {p:[12.4,2.15,1.2],t:'In-line pump',s:'Calorifier primary'},
      {p:[3.6,1.4,4.4],t:'Booster set',s:'Boosted cold water',left:true},
      {p:[14.75,1.1,3.2],t:'Secondary return pump',s:'Hot water'},
      {p:[17.1,1.2,3.0],t:'End-suction pump',s:'Chilled water'}],labelsFrom:0.84});
});
