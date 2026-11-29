/* ---------- VENTILATION: outside → plantroom → AHU → supply main → office ductwork ---------- */
boot(()=>{
  const v=new Viewer($('hero-c'),{post:true}); const sc=v.scene; sc.environmentIntensity=0.45;
  const S=buildSite(v), G=S.G, M=mats(), {X,Z,PR,CEIL}=SITE, spin=[];
  const A=makeAHU(G,{x:3.5,zBack:8.2,zFront:15.6}); spin.push(...A.fans);
  plantDucts(G,A);
  const mainSegs=[[PR,20,1.0],[20,27,0.8],[27,X-1.2,0.6]];
  mainSegs.forEach(([a,b,w])=>rectDuct(G,[a,3.2,7.4],[b,3.2,7.4],w,0.55));
  box(0.05,0.6,1.06,M.flange,20,3.2,7.4,G); box(0.05,0.6,0.86,M.flange,27,3.2,7.4,G); box(0.05,0.6,0.66,M.flange,X-1.2,3.2,7.4,G);
  for(let x=PR+1.2;x<X-1;x+=2.4) hanger(G,x,2.9,7.4,1.1,3.7,true);
  // extract: office grilles → extract main (higher level) → AHU extract deck top (back)
  rectDuct(G,[PR,3.38,14.2],[X-1.5,3.38,14.2],0.8,0.45);
  for(let x=PR+1.2;x<X-1;x+=2.4) hanger(G,x,3.13,14.2,0.9,3.7,true);
  // branches + diffusers (spiral Ø250 take-offs), extract grilles
  const dif=[],grl=[];
  for(let x=PR+2.5;x<X-1;x+=3.6){
    [3.4,11.4].forEach(zd=>{ const s=Math.sign(zd-7.4); const z0=7.4+s*0.5*(x<20?1.0:x<27?0.8:0.6);
      spiral(G,[x,3.1,z0],[x,3.1,zd],0.125); sphere(0.125,M.spiral,x,3.1,zd,G); spiral(G,[x,3.1,zd],[x,2.95,zd],0.125);
      box(0.07,0.3,0.3,M.flange,x,3.1,z0+s*0.25,G); hanger(G,x,3.1-0.14,(z0+zd)/2,0.35,3.7,false);
      diffuser(G,x,CEIL,zd); dif.push([x,zd]); });
    const xg=x+1.8; if(xg<X-1.4){ spiral(G,[xg,3.38-0.2,14.2],[xg,3.03,14.2],0.13); grille(G,xg,CEIL,14.2,0.6); grl.push([xg,14.2]); }
  }
  // particles
  const P=[]; const R=Math.random;
  dif.forEach(([x,z])=>{ for(let k=0;k<44;k++){ const q=Math.floor(R()*4), dx=[1,-1,0,0][q], dz=[0,0,1,-1][q], sp=R()*0.5-0.25; P.push({pts:[[x,2.78,z],[x+dx*0.35+dz*sp*.35,2.72,z+dz*0.35+dx*sp*.35],[x+dx*1.5+dz*sp*1.5,2.5,z+dz*1.5+dx*sp*1.5],[x+dx*1.9+dz*sp*2,1.2,z+dz*1.9+dx*sp*2]],cols:['c','c','c','c'],sp:0.9+R()*0.5}); } });
  grl.forEach(([x,z])=>{ for(let k=0;k<30;k++){ P.push({pts:[[jit(x,3),1.2,jit(z,2.5)],[jit(x,1.2),2.2,jit(z,1)],[x,2.8,z]],cols:['h','h','h'],sp:0.7+R()*0.4}); } });
  for(let k=0;k<160;k++) P.push({pts:[[jit(3.5,4),jit(1.2,2.4),Z+3+R()*2],[jit(3.5,1.6),jit(0.8,0.8),Z+0.25]],cols:['w','w'],sp:1.2+R()*0.6});
  for(let k=0;k<120;k++) P.push({pts:[[-0.25,jit(3.3,0.5),jit(4,0.7)],[-2.2,jit(3.8,0.8),jit(4,1.6)],[-4.5,4.6+R(),jit(4,3)]],cols:['h','h','g'],sp:1.3+R()*0.6});
  const fx=makeFX(P,0.085); sc.add(fx.pts);
  const K=[
    {p:[46,10,52],t:[16,4,9],fov:40},
    {p:[21,4.2,33],t:[7,2,18],fov:42},
    {p:[7.25,1.72,22],t:[7.2,1.6,15],fov:46},
    {p:[7.3,1.72,16.6],t:[4,1.35,12],fov:52},
    {p:[7.7,2.1,12.2],t:[3.8,1.5,10.8],fov:52},
    {p:[7.6,2.45,5.0],t:[11,3.1,7.4],fov:54},
    {p:[11.4,2.5,4.6],t:[18,3.1,7.4],fov:56},
    {p:[11.6,1.8,2.0],t:[20,3.2,7.8],fov:62}
  ];
  v.expo=q=>1-0.22*clamp((q-0.3)/0.15,0,1);
  scrollHero(v,{keys:K,spin,fx:[fx],fades:[{mats:[S.partM],a:0.66,b:0.76},{mats:[...S.tileMats,M.ledPanel],a:0.7,b:0.8}],
    labels:[{p:[16.1,3.5,7.4],t:'Supply main',s:'rectangular, sized on velocity'},{p:[16.1,2.8,11.4],t:'Ceiling diffuser',s:'4-way throw'},{p:[19.9,3.7,14.2],t:'Extract main'},{p:[12.5,3.1,9.6],t:'Spiral branch',s:'Ø250'}],labelsFrom:0.9});
});
