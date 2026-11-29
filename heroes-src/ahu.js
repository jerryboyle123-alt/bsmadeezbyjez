/* ---------- HEAT PUMPS & AHUs: outside → roof heat pumps → down to plantroom → finish on the AHU ---------- */
boot(()=>{
  const v=new Viewer($('hero-c'),{post:true}); const sc=v.scene; sc.environmentIntensity=0.45;
  const S=buildSite(v), G=S.G, M=mats(), {X,Z,FH,FLOORS}=SITE, spin=[], flowTex=[];
  const RY=FH*FLOORS+0.3;
  const A=makeAHU(G,{x:3.5,zBack:8.2,zFront:15.6}); spin.push(...A.fans);
  plantDucts(G,A);
  // ---- roof: 4 air-source heat pumps on support frames, acoustic screen at back and sides ----
  const hpX=[17.2,21.4,25.6,29.8], FR=0.45;
  hpX.forEach(x=>{ [[-1.3,-0.4],[1.3,-0.4],[-1.3,0.4],[1.3,0.4]].forEach(([a,b])=>box(0.1,FR,0.1,M.steelDark,x+a,RY+FR/2,9+b,G)); box(3.3,0.1,1.2,M.steelDark,x,RY+FR,9,G);
    const u=makeASHP(G,x,9,0,spin); u.position.y=RY+FR+0.05; });
  const scr=(a,b,rot)=>{ const w=Math.hypot(b[0]-a[0],b[2]-a[2]); louvre(G,w,2.4,(a[0]+b[0])/2,RY+1.2,(a[2]+b[2])/2,rot); };
  scr([14.6,0,5.4],[32.4,0,5.4],0); scr([32.4,0,5.4],[32.4,0,12.6],Math.PI/2); scr([14.6,0,5.4],[14.6,0,12.6],Math.PI/2);
  // flow + return headers (insulated, aluminium cladding) to a roof penetration over the plantroom
  const yF=RY+0.75, yR=RY+0.55, r=0.075;
  const segF=pipeRun(G,[[31.4,yF,7.3],[8.2,yF,7.3],[8.2,yF,1.2],[8.2,RY-0.1,1.2]],r,M.alu);
  const segR=pipeRun(G,[[8.7,RY-0.1,1.6],[8.7,yR,1.6],[8.7,yR,6.9],[31.4,yR,6.9]],r,M.alu);
  box(1.4,0.5,1.2,M.concrete,8.45,RY+0.25,1.4,G);
  hpX.forEach(x=>{ pipeRun(G,[[x+1.0,RY+FR+0.5,8.43],[x+1.0,yF,8.43],[x+1.0,yF,7.3]],0.045,M.alu); pipeRun(G,[[x+1.35,yR,6.9],[x+1.35,yR,8.0],[x+1.35,RY+FR+0.4,8.0],[x+1.35,RY+FR+0.4,8.43]],0.045,M.alu); });
  for(let x=10;x<31;x+=2.5){ box(0.08,0.8,0.08,M.steelDark,x,RY+0.4,7.1,G); box(0.12,0.05,0.8,M.strut,x,RY+0.45,7.1,G); }
  flowSleeves(G,segF,r,'#ff7a3d',flowTex); flowSleeves(G,segR,r,'#6fb6ff',flowTex);
  pipeLabel(G,[26,yF,7.3],[12,yF,7.3],r,'LTHW FLOW',null,0.5); pipeLabel(G,[12,yR,6.9],[26,yR,6.9],r,'LTHW RETURN',null,0.4);
  // ---- plantroom: buffer vessel + twin-head pump feeding the AHU heating coil ----
  const bv=cyl(0.45,1.9,M.alu,G,32); bv.position.set(8.2,1.1,2.4); sphere(0.45,M.alu,8.2,2.05,2.4,G).scale.y=0.35; [[-.3,-.3],[.3,-.3],[0,.35]].forEach(([a,b])=>box(0.06,0.2,0.06,M.steelDark,8.2+a,0.1,2.4+b,G));
  pipeRun(G,[[8.2,SITE.SLAB,1.2],[8.2,2.3,1.2],[8.2,2.3,2.4]],r,M.alu);
  pipeRun(G,[[8.7,SITE.SLAB,1.6],[8.7,0.5,1.6],[8.7,0.5,2.4],[8.65,0.5,2.4]],r,M.alu);
  pipeRun(G,[[7.8,1.4,2.4],[6.6,1.4,2.4],[6.6,1.4,5.2],[6.6,3.45,5.2]],0.06,M.alu); inlinePump(G,6.6,1.4,3.8,0.06,true,'z');
  valve(G,[6.6,1.4,3.1],0.06,'z'); valve(G,[6.6,1.4,4.5],0.06,'z');
  pipeLabel(G,[6.6,1.6,5.2],[6.6,3.4,5.2],0.06,'LTHW FLOW',null,0.5);
  // particles: heat pump discharge (cold air leaves the top in heating mode) + coil intake
  const P=[], R=Math.random;
  hpX.forEach(x=>{ [-0.8,0.8].forEach(fx=>{ for(let k=0;k<70;k++){ const y0=RY+FR+1.95; P.push({pts:[[jit(x+fx,0.8),y0,jit(9,0.8)],[jit(x+fx,1.2),y0+1.5,jit(9,1.2)],[jit(x+fx,3),y0+4+R()*2,jit(9,3)]],cols:['c','c','g'],sp:1.4+R()*0.8}); } });
    for(let k=0;k<50;k++){ const s=R()<0.5?-1:1; P.push({pts:[[jit(x,3),RY+FR+0.9,9+s*(1.9+R())],[jit(x,2.6),RY+FR+0.9,9+s*0.62]],cols:['g','g'],sp:0.8+R()*0.4}); } });
  const fx=makeFX(P,0.2); sc.add(fx.pts);
  const K=[
    {p:[-30,15,50],t:[16,7,9],fov:40},
    {p:[4,21,30],t:[22,12.5,9],fov:42},
    {p:[16,17.5,19],t:[23.5,13.4,9],fov:46},
    {p:[12,9,29],t:[7,2.4,18],fov:44},
    {p:[7.25,1.72,21.5],t:[7.2,1.6,15],fov:46},
    {p:[7.4,1.72,16.4],t:[4.5,1.35,12.5],fov:50},
    {p:[7.9,1.7,14.4],t:[3.9,1.3,11.4],fov:48}
  ];
  v.expo=q=>1-0.2*clamp((q-0.6)/0.12,0,1);
  const L=A.x+A.w/2+0.05;
  scrollHero(v,{keys:K,spin,fx:[fx],flowTex,
    labels:[{p:[L,A.base+A.deck*0.5,14.2],t:'Filters'},{p:[L,A.base+A.deck,A.wheelZ+0.25],t:'Thermal wheel',s:'heat recovery'},{p:[L,A.base+A.deck*0.3,A.coolZ],t:'Cooling coil',s:'chilled water'},{p:[L,A.base+A.deck*0.3,A.heatZ],t:'Heating coil',s:'LTHW'},{p:[L,A.base+A.deck*0.62,A.fanZ-0.35],t:'Supply fan'}],labelsFrom:0.88});
});
