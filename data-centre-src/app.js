(function(){
"use strict";
const $=id=>document.getElementById(id);
const fmt=(v,d=0)=>Number(v).toLocaleString('en-IE',{minimumFractionDigits:d,maximumFractionDigits:d});
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const REDUCE=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HAS3D=!!(window.THREE&&THREE.OrbitControls);
if(HAS3D&&THREE.ColorManagement) THREE.ColorManagement.legacyMode=false;

/* =========================================================
   INPUTS
   ========================================================= */
const SECTIONS=[
 {id:'s1',n:1,title:'Building size',fields:[
  {id:'X',label:'Length (x)',u:'m',req:1,ex:64,min:20,max:600,help:'Outside length of the building along the front.'},
  {id:'Y',label:'Width (y)',u:'m',req:1,ex:50,min:15,max:400,help:'Depth of the building from the front door to the back wall.'},
  {id:'Z',label:'Clear height (z)',u:'m',req:1,ex:6.5,min:3,max:15,help:'Floor to underside of roof in the data halls.'},
  {id:'nHalls',label:'Data halls',req:1,ex:2,min:1,max:40,int:1,help:'Any number from 1 to 40. The tool arranges the halls in a grid that fits the building and gives each hall its own cooling gallery.'}
 ],more:[
  {id:'elecW',label:'Electrical strip width',u:'m',ex:12,min:4,max:80},
  {id:'mechW',label:'Cooling gallery width',u:'m',ex:5,min:3,max:20,help:'Room beside each hall for the fan walls or CRAH units and the chilled water pipework.'},
  {id:'adminD',label:'Office block depth',u:'m',ex:11,min:6,max:30},
  {id:'corr',label:'Secure corridor width',u:'m',ex:3,min:1.5,max:10}
 ]},
 {id:'s2',n:2,title:'IT load',fields:[
  {id:'racks',label:'Server racks',req:1,ex:240,min:1,max:50000,int:1,help:'Total racks across all halls.'},
  {id:'kwRack',label:'Power per rack',u:'kW',req:1,ex:8,min:0.5,max:150,help:'Average electrical load of one rack. Every kilowatt becomes heat that the cooling must remove.'}
 ],more:[
  {id:'cls',label:'Server type',type:'sel',wide:1,ex:'A1',opts:[['A1','Standard enterprise servers (ASHRAE A1)'],['A2','Volume servers (ASHRAE A2)'],['A3','Extended-range servers (ASHRAE A3)'],['A4','Widest-range servers (ASHRAE A4)'],['H1','High-density / AI servers (ASHRAE H1)']],help:'Sets the temperature range the servers are built for. Leave on A1 if unsure.'},
  {id:'tSup',label:'Cold aisle temperature',u:'°C',ex:24,min:5,max:45,help:'Air temperature entering the front of the servers. ASHRAE recommends 18–27 °C.'},
  {id:'dT',label:'Air temperature rise through servers',u:'°C',ex:12,min:3,max:30,help:'How much hotter the air leaves the back of a server than it enters the front. Take it from the IT equipment data if you have it. A bigger rise means less air to move.'},
  {id:'rh',label:'Room humidity',u:'%',ex:50,min:5,max:95,help:'How moist the cold air is. ASHRAE recommends 60% or less. Leave at 50% if unsure.'}
 ]},
 {id:'s3',n:3,title:'Cooling',fields:[
  {id:'unitType',label:'Cooling unit type',type:'sel',wide:1,ex:'fanwall',opts:[['fanwall','Fan walls (large halls)'],['crah','Perimeter CRAH units (smaller halls)']],help:'Both blow air cooled by chilled water into the cold aisles. Fan walls are larger units for big halls; CRAH units suit smaller rooms.'},
  {id:'red',label:'Spare cooling',type:'sel',wide:1,ex:'N+1',opts:[['N+1','One spare unit per hall (N+1) · standard'],['2N','Full duplicate system (2N) · highest resilience'],['N','No spare (N) · not recommended']],help:'Spare units keep the hall cool when one fails or is being serviced.'}
 ],more:[
  {id:'chwF',label:'Chilled water supply',u:'°C',ex:16,min:4,max:30,help:'Water temperature leaving the chillers. The US DOE guide recommends 12.8 °C (55 °F) or warmer.'},
  {id:'chwR',label:'Chilled water return',u:'°C',ex:22,min:5,max:40},
  {id:'unitCap',label:'Cooling unit size',u:'kW',ex:400,min:10,max:2000,help:'Capacity of one fan wall or CRAH unit. The equipment finder shows which ranges cover this size.'},
  {id:'unitsHall',label:'Units per hall (0 = size for me)',ex:0,min:0,max:200,int:1,wide:1},
  {id:'bypass',label:'Air leakage allowance',u:'%',ex:10,min:0,max:50,help:'Extra air for leakage and bypass around the containment.'},
  {id:'lpd',label:'Hall lighting',u:'W/m²',ex:5,min:0,max:30},
  {id:'fanDp',label:'Fan pressure',u:'Pa',ex:250,min:20,max:2000,help:'From manufacturer data. Only affects the fan heat estimate.'},
  {id:'fanEta',label:'Fan efficiency',ex:0.6,min:0.2,max:0.95}
 ],moreNote:'Leave these as they are unless you have manufacturer data.'},
 {id:'s4',n:4,title:'People and welfare',fields:[
  {id:'peak',label:'Most people on site at once',req:1,ex:30,min:1,max:5000,int:1,wide:1,help:'Everyone who could be on site at the busiest time, including shift overlap and contractors. Sets the number of WCs.'}
 ],more:[
  {id:'desks',label:'Office desks',ex:14,min:0,max:5000,int:1},
  {id:'ctrl',label:'Control room seats',ex:6,min:0,max:500,int:1},
  {id:'staffed',label:'Staffing',type:'sel',ex:'247',opts:[['247','24/7 shifts'],['day','Office hours'],['none','Unmanned']]},
  {id:'clothes',label:'Work clothing',type:'sel',ex:'yes',opts:[['yes','Staff change on site'],['no','No changing']]},
  {id:'cook',label:'Canteen',type:'sel',ex:'cook',opts:[['cook','Staff kitchen with cooker'],['tea','Tea point only'],['commercial','Commercial kitchen']]},
  {id:'showers',label:'Showers',ex:2,min:0,max:100,int:1},
  {id:'tHeat',label:'Office heating setpoint',u:'°C',ex:21,min:5,max:30},
  {id:'tDhw',label:'Hot water storage',u:'°C',ex:60,min:20,max:90}
 ]},
 {id:'s5',n:5,title:'Power and support spaces',fields:[
  {id:'ups',label:'UPS type',type:'sel',wide:1,ex:'vrla',opts:[['vrla','Central UPS with lead-acid batteries'],['li','Central UPS with lithium-ion batteries'],['rotary','Rotary (diesel) UPS, no batteries']],help:'The UPS keeps servers running during a power cut until the generators start.'},
  {id:'gen',label:'Generators',type:'sel',wide:1,ex:'yard',opts:[['yard','Containerised, external yard'],['hall','Internal generator hall']]}
 ],more:[
  {id:'upsEta',label:'UPS efficiency',u:'%',ex:96,min:80,max:99.9},
  {id:'cells',label:'Battery cells',ex:240,min:1,max:5000,int:1},
  {id:'crt',label:'Cell capacity',u:'Ah',ex:500,min:1,max:20000},
  {id:'igas',label:'Gassing current (Igas)',u:'mA/Ah',ex:8,min:0.1,max:500,wide:1,help:'From IEC 62485-2 Table 1 or the battery manufacturer. Use the boost-charge value if the batteries are boost charged.'}
 ]}
];
const ALL=[];SECTIONS.forEach(s=>{s.fields.forEach(f=>ALL.push(f));(s.more||[]).forEach(f=>ALL.push(f));});
const REQ=ALL.filter(f=>f.req);
const EXAMPLE=Object.fromEntries(ALL.map(f=>[f.id,f.ex]));

function fieldHTML(f){
  const inner=f.type==='sel'?`<select id="${f.id}">${f.opts.map(o=>`<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select>`:`<input id="${f.id}" type="number" inputmode="decimal" step="any"${f.req?' aria-required="true"':''}>${f.u?`<span class="u">${f.u}</span>`:''}`;
  return `<div class="f${f.wide?' wide':''}${f.req?' req':''}" data-f="${f.id}"><div class="lab"><label for="${f.id}">${esc(f.label)}</label>${f.help?`<button type="button" class="help-b" aria-expanded="false" aria-controls="h-${f.id}" aria-label="What is ${esc(f.label)}?">?</button>`:''}</div>${f.help?`<div class="help" id="h-${f.id}" hidden>${esc(f.help)}</div>`:''}<div class="inp">${inner}</div></div>`;
}
$('sections').innerHTML=SECTIONS.map(s=>`<section class="acc${s.n<=2?' open':''}" data-sec="${s.id}"><button class="acc-h" type="button" aria-expanded="${s.n<=2}" aria-controls="${s.id}-b"><span class="n">${s.n}</span><h3>${s.title}</h3><span class="meta" id="${s.id}-meta"></span><span class="chev" aria-hidden="true"></span></button><div class="acc-b" id="${s.id}-b"><div class="acc-in"><div class="fields">${s.fields.map(fieldHTML).join('')}${s.more?`<div class="more" data-more><button class="acc-h" type="button" aria-expanded="false" aria-controls="${s.id}-m"><span>Additional information <span class="muted">(optional)</span></span><span class="chev" aria-hidden="true"></span></button><div class="acc-b" id="${s.id}-m"><div class="acc-in"><div class="fields">${s.moreNote?`<p class="note">${s.moreNote}</p>`:''}${s.more.map(fieldHTML).join('')}</div></div></div></div>`:''}</div></div></div></section>`).join('');
function setValues(v){ ALL.forEach(f=>{ if(v[f.id]!==undefined) $(f.id).value=v[f.id]; }); }
setValues(EXAMPLE);

document.addEventListener('click',e=>{
  const h=e.target.closest('.acc-h'); if(h&&!h.closest('#groups')){ const box=h.parentElement; const open=!box.classList.contains('open'); box.classList.toggle('open',open); h.setAttribute('aria-expanded',open); return; }
  const hb=e.target.closest('.help-b'); if(hb){ const p=$(hb.getAttribute('aria-controls')); const o=p.hidden; p.hidden=!o; hb.setAttribute('aria-expanded',o); }
});

let typeDirty=false;
function read(){
  const s={},errs={},miss=[];
  ALL.forEach(f=>{
    const el=$(f.id);
    if(f.type==='sel'){ s[f.id]=el.value; return; }
    const raw=el.value.trim(); const v=parseFloat(raw);
    if(raw===''){ if(f.req) miss.push(f.id); else errs[f.id]='Enter a number'; }
    else if(!isFinite(v)) errs[f.id]='Enter a number';
    else if(v<f.min||v>f.max) errs[f.id]=`Enter ${fmt(f.min,f.min%1?1:0)} to ${fmt(f.max)}`;
    else if(f.int&&Math.round(v)!==v) errs[f.id]='Enter a whole number';
    s[f.id]=v;
  });
  if(!errs.chwR&&!errs.chwF&&s.chwR<=s.chwF) errs.chwR='Must be warmer than the supply';
  ALL.forEach(f=>{
    const box=document.querySelector(`[data-f="${f.id}"]`); let e=box.querySelector('.err');
    box.classList.toggle('missing',miss.includes(f.id)); box.classList.toggle('bad',!!errs[f.id]);
    const msg=errs[f.id]||(miss.includes(f.id)?'Required':'');
    if(msg){ if(!e){e=document.createElement('span');e.className='err';box.appendChild(e);} e.textContent=msg; $(f.id).setAttribute('aria-invalid','true');
      if(errs[f.id]){ const more=box.closest('[data-more]'); if(more&&!more.classList.contains('open')){more.classList.add('open');more.firstElementChild.setAttribute('aria-expanded','true');} } }
    else { if(e) e.remove(); $(f.id).removeAttribute('aria-invalid'); }
  });
  SECTIONS.forEach(sec=>{
    const rq=sec.fields.filter(f=>f.req), m=rq.filter(f=>miss.includes(f.id)).length, bad=[...sec.fields,...(sec.more||[])].some(f=>errs[f.id]);
    const meta=$(sec.id+'-meta'), box=document.querySelector(`[data-sec="${sec.id}"]`);
    box.classList.toggle('has-missing',m>0||bad);
    if(rq.length){ meta.textContent=m?`${m} required left`:'Complete'; meta.className='meta '+(m?'req':'ok'); } else { meta.textContent='Optional'; meta.className='meta'; }
    if((m||bad)&&!box.classList.contains('open')){ box.classList.add('open'); box.querySelector('.acc-h').setAttribute('aria-expanded','true'); }
  });
  const done=REQ.filter(f=>!miss.includes(f.id)&&!errs[f.id]).length;
  $('prog-n').textContent=`${done} of ${REQ.length}`; $('prog-bar').style.width=(done/REQ.length*100)+'%';
  $('progress').classList.toggle('incomplete',done<REQ.length);
  $('prog-t').textContent=done<REQ.length?'Fill in the fields marked in red':'All required fields done';
  const ok=miss.length===0&&Object.keys(errs).length===0;
  $('gen-btn').disabled=!ok;
  return {s,ok,miss,errs};
}

/* =========================================================
   EQUIPMENT CATALOGUE (manufacturer pages, checked Sep 2026)
   ========================================================= */
const ECAT='https://download.se.com/files?p_Doc_Ref=Uniflair_Room_Cooling_ecatalog&p_File_Name=e-catalog+Room+Cooling_2026+finale.pdf&p_enDocType=Catalog';
const CAT={
 fanwall:[
  {mf:'STULZ',nm:'CyberWall',lo:185,hi:683,url:'https://www.stulz.com/products/detail/indoor-ahu/',ds:'',cond:'Rated at 37 °C return air, 25 °C supply, 16/26 °C water.'},
  {mf:'Schneider Electric',nm:'Uniflair FWCV front-flow chilled water fan wall',lo:200,hi:500,url:'https://www.se.com/ie/en/product/FWCV/uniflair-front-flow-chilled-water-fan-wall-200500kw/',ds:ECAT,cond:'Rating conditions not stated on the page.'},
  {mf:'Airedale by Modine',nm:'AireWall ONE',lo:200,hi:650,url:'https://www.airedale.com/products/precision-ac-it/airewall-one/',ds:'https://www.airedale.com/wp-content/uploads/2020/01/AireWall-ONE-Brochure.pdf',cond:'Rated at 36 °C entering air, 20/30 °C water.'},
  {mf:'Mitsubishi Electric',nm:'MEWALL 402–462',lo:430,hi:446,url:'https://www.mitsubishi-les.com/en-de/mewall-402-462-2982.html',ds:'',cond:'Rating conditions not stated on the page.'},
  {mf:'Vertiv',nm:'Liebert CWA chilled water thermal wall',lo:200,hi:500,url:'https://www.vertiv.com/en-emea/products-catalog/thermal-management/room-cooling/liebert-cwa-chilled-water-thermal-wall-unit-from-200-to-500kw/',ds:'https://www.vertiv.com/491e3c/globalassets/products/thermal-management/room-cooling/liebert-cwa-en-brochure-emea-web.pdf',cond:'From the Vertiv EMEA brochure: 36 °C return air, 20/32 °C water.',flag:'Figures from brochure'}
 ],
 crah:[
  {mf:'STULZ',nm:'CyberAir 3PRO CW',lo:22,hi:260,url:'https://www.stulz.com/products/detail/cyberair-3pro-cw/',ds:'',cond:'Airflow 7,500–46,200 m³/h. Rating conditions not stated numerically.'},
  {mf:'Schneider Electric',nm:'Uniflair LDCV chilled water, downflow',lo:20,hi:170,url:'https://www.se.com/uk/en/product/LDCV/uniflair-chilled-water-unit-ec-fans-downflow-20170-kw/',ds:ECAT,cond:'Rating conditions not stated on the page.'},
  {mf:'Schneider Electric',nm:'Uniflair HXCV chilled water, underfloor fans',lo:140,hi:250,url:'https://www.se.com/ie/en/product/HXCV/uniflair-chilled-water-unit-ec-fans-downflow-140250-kw/',ds:ECAT,cond:'Product page says 140–250 kW; the 2026 catalogue says 130–250 kW.'},
  {mf:'Airedale by Modine',nm:'SmartCool chilled water',lo:11,hi:233,url:'https://www.airedale.com/products/precision-ac-it/smartcool/',ds:'https://www.airedale.com/wp-content/uploads/2020/01/SmartCool-CW-v18.9.3.pdf',cond:'Rated at 24 °C / 45% return air, 7/12 °C water.'},
  {mf:'Airedale by Modine',nm:'SmartCool ONE',lo:35,hi:1000,url:'https://www.airedale.com/products/precision-ac-it/smartcool-one/',ds:'',cond:'35 kW to 1 MW. Rating conditions not stated on the page.'},
  {mf:'Mitsubishi Electric',nm:'w-NEXT chilled water close control',lo:6.5,hi:204,url:'https://les.mitsubishielectric.co.uk/products/it-cooling/rc-it-cooling-systems/w-next-chilled-water-close-control-system',ds:'https://library.mitsubishielectric.co.uk/pdf/download_full/4083',cond:'Gross capacity at 24 °C / 45% return air, 7/12 °C water.'},
  {mf:'Vertiv',nm:'Liebert PCW chilled water perimeter unit',lo:25,hi:400,url:'https://www.vertiv.com/en-emea/products-catalog/thermal-management/room-cooling/vertiv-liebert--pcw-chilled-water-floor-mount-cooling-unit/',ds:'https://www.vertiv.com/4a86dc/globalassets/products/thermal-management/room-cooling/liebert-pcw-brochure-english.pdf',cond:'From the Vertiv brochure: 35 °C return air, 18/26 °C water.',flag:'Figures from brochure'}
 ],
 chiller:[
  {mf:'Carrier',nm:'AquaForce 30XF',lo:390,hi:2100,url:'https://www.carrier.com/commercial/en/eu/products/air-conditioning/air-cooled-chillers/30xf/',ds:'',fc:'Built-in free cooling',ref:['R1234ze']},
  {mf:'Airedale by Modine',nm:'TurboChill FreeCool (TCF)',lo:200,hi:1830,url:'https://www.airedale.com/products/chillers/turbochill-turbochill-freecool/',ds:'https://www.airedale.com/wp-content/uploads/2020/01/product-TurboChill-TCC-TCF-v22.pdf',fc:'1–100% free cooling',ref:['R1234ze','R134a'],cond:'With R1234ze the free-cooling units cover 200–1,430 kW.'},
  {mf:'Daikin Applied',nm:'TZ D Free Cooling (EWFH/D/S-TZ D)',lo:314,hi:2312,url:'https://www.daikinapplied.uk/products/tz-d-free-cooling',ds:'https://www.daikinapplied.uk/hubfs/Daikin%20Applied%20(UK)%20Product%20Brochures%20Updated%20Footers/EWA_FD_H_S_TZ_D_brochure_ECPEN24_404_v06.pdf',fc:'Free cooling',ref:['R1234ze','R513A','R134a'],cond:'Free-cooling range from the brochure. The product page quotes 150–1,950 kW for the whole TZ D family.'},
  {mf:'Schneider Electric',nm:'Uniflair BCEF free cooling chiller',lo:420,hi:1790,url:'https://www.se.com/uk/en/product/BCEF/uniflair-free-cooling-chiller-with-oilfree-centrifugal-compressors-r134a-r513a-r1234ze-4201790-kw/',ds:'',fc:'Integrated free cooling',ref:['R1234ze','R513A','R134a']},
  {mf:'Schneider Electric',nm:'Uniflair XCAF free cooling chiller',lo:490,hi:2500,url:'https://www.se.com/uk/en/product/XCAF/free-cooling-chiller-with-oilfree-centrifugal-compressors-r1234ze-r515b-4902500-kw/',ds:'',fc:'Integrated free cooling',ref:['R1234ze','R515B']},
  {mf:'Trane',nm:'Sintesis eXcellent GVAF',lo:400,hi:1600,url:'https://trane.eu/uk/equipment/product-details.html?prodId=117',ds:'',fc:'Free cooling as an option',ref:['R1234ze','R513A','R134a']},
  {mf:'Mitsubishi Electric',nm:'NR2-FC-G06-Z',lo:354,hi:894,url:'https://les.mitsubishielectric.co.uk/products/it-cooling/rc-it-cooling-systems/nr-fc-z-air-cooled-chiller',ds:'',fc:'Integrated free cooling',ref:['R454B']}
 ]
};
// R134a is above GWP 750: banned in new chillers above 12 kW from 1 Jan 2027 (Reg. (EU) 2024/573 Annex IV)
const HIGH_GWP=['R134a'];
const inRange=(p,kw)=>kw>=p.lo&&kw<=p.hi;
const chosen={fanwall:null,crah:null,chiller:null};
function pickFor(type,kw){ const list=CAT[type]; if(chosen[type]!=null) return list[chosen[type]]; return list.find(p=>inRange(p,kw))||null; }

// Approximate equipment envelopes for layout and 3D (not manufacturer dimensions)
function envUnit(type,cap,Z){ return type==='fanwall'?{w:clamp(cap/170,1.2,4),h:Math.min(3,Z-0.8),d:1.3}:{w:clamp(0.8+cap/120,0.9,3.4),h:1.98,d:0.9}; }
function envChiller(cap){ return {l:clamp(3+cap/110,4,15),w:2.26,h:2.5}; }

/* =========================================================
   ENGINEERING
   ========================================================= */
const RACK_W=0.6,RACK_D=1.2,RACK_H=2.2,COLD=1.8,HOT=1.2,END=1.5,GAP=3;
const PITCH=2*RACK_D+HOT+COLD;
function wcTable(p){ // HSA guide to S.I. No. 299 of 2007, Table 2 (mixed use, no urinals)
  if(p<=0) return 0; const b=[[5,1],[15,2],[30,3],[45,4],[60,5],[75,6],[90,7],[100,8]];
  for(const [n,w] of b) if(p<=n) return w; return 8+Math.ceil((p-100)/25);
}
function dewPoint(t,rh){const a=17.62,b=243.12,g=Math.log(rh/100)+a*t/(b+t);return b*g/(a-g);}
const ASH={A1:{al:[15,32],dp:17},A2:{al:[10,35],dp:21},A3:{al:[5,40],dp:24},A4:{al:[5,45],dp:24},H1:{al:null,dp:null}};
function hallFans(Qin,s,rho){ let Q=Qin,fan=0; for(let i=0;i<60;i++){ const V=Q/(rho*1.005*s.dT)*(1+s.bypass/100); const nf=V*s.fanDp/s.fanEta/1000; const nQ=Qin+nf; fan=nf; if(Math.abs(nQ-Q)<0.001){Q=nQ;break;} Q=nQ; } const V=Q/(rho*1.005*s.dT)*(1+s.bypass/100); return {Q,fan,V}; }
function unitsFor(Q,cap,red){ const d=Math.max(1,Math.ceil(Q/cap)); return {duty:d,req:red==='N'?d:red==='N+1'?d+1:2*d}; }
function survives(inst,cap,red,Q){ const left=red==='N'?inst*cap:red==='N+1'?(inst-1)*cap:Math.floor(inst/2)*cap; return {left,ok:left>=Q}; }
function planHalls(s){
  const zc0=s.adminD+s.corr, coreW=s.X-s.elecW, coreD=s.Y-zc0, n=s.nHalls; let best=null;
  for(let cols=1;cols<=n;cols++){
    const rows=Math.ceil(n/cols), modW=(coreW-(cols-1)*GAP)/cols, hw=modW-s.mechW, hd=(coreD-(rows-1)*GAP)/rows;
    const pods=Math.max(0,Math.floor((hd-COLD)/PITCH)), per=Math.max(0,Math.floor((hw-2*END)/RACK_W)), cap=pods*2*per;
    const qh=s.racks/n*s.kwRack*1.04, duty=Math.max(1,Math.ceil(qh/s.unitCap)), inst=s.unitsHall>0?s.unitsHall:(s.red==='N'?duty:s.red==='N+1'?duty+1:2*duty);
    const run=inst*(envUnit(s.unitType,s.unitCap,s.Z).w+0.3)+0.5;
    const score=(cap>=Math.ceil(s.racks/n)?2e12:0)+(run<=hd?1e12:0)+cap*1e3+(hw>0&&hd>0?Math.min(hw,hd):-1e6);
    if(!best||score>best.score) best={cols,rows,modW,hw,hd,pods,per,cap,score};
  }
  return Object.assign(best,{zc0,coreW,coreD});
}

function calc(s){
  const C=[],geomErr=[],P=planHalls(s);
  if(P.hw<6) geomErr.push(`Each data hall is only ${fmt(P.hw,1)} m wide. Make the building longer, narrow the electrical strip or cooling gallery, or use fewer halls.`);
  if(P.hd<COLD+PITCH) geomErr.push(`Each data hall is only ${fmt(P.hd,1)} m deep, too shallow for one pod of racks (${fmt(COLD+PITCH,1)} m). Make the building wider, reduce the office block depth, or use fewer halls.`);
  const rho=101325/(287.05*(s.tSup+273.15));
  const U=envUnit(s.unitType,s.unitCap,s.Z);
  const halls=[];
  for(let i=0;i<s.nHalls;i++){
    const col=i%P.cols,row=Math.floor(i/P.cols);
    const racks=Math.round(s.racks/s.nHalls*(i+1))-Math.round(s.racks/s.nHalls*i);
    const x0=s.elecW+col*(P.modW+GAP), z0=P.zc0+row*(P.hd+GAP);
    const IT=racks*s.kwRack, light=s.lpd*Math.max(0,P.hw*P.hd)/1000;
    const f=hallFans(IT+light,s,rho), u=unitsFor(f.Q,s.unitCap,s.red), inst=s.unitsHall>0?s.unitsHall:u.req, sv=survives(inst,s.unitCap,s.red,f.Q);
    halls.push({i,id:'hall'+(i+1),name:'Data hall '+(i+1),x0,z0,w:P.hw,d:P.hd,gx0:x0+P.hw,racks,IT,light,fan:f.fan,Q:f.Q,V:f.V,duty:u.duty,req:u.req,inst,cap:inst*s.unitCap,left:sv.left,surv:sv.ok,fits:racks<=P.cap,chw:f.Q/(4.19*(s.chwR-s.chwF))/999*1000});
  }
  const L={rho,U};
  const sum=k=>halls.reduce((a,h)=>a+h[k],0);
  L.IT=s.racks*s.kwRack; L.Q=sum('Q'); L.fan=sum('fan'); L.light=sum('light'); L.V=sum('V'); L.cap=sum('cap'); L.units=sum('inst');
  L.short=halls.filter(h=>h.cap<h.Q); L.nosurv=halls.filter(h=>h.cap>=h.Q&&!h.surv);
  L.perRackLs=s.kwRack/(rho*1.005*s.dT)*1000;
  L.chw=L.Q/(4.19*(s.chwR-s.chwF))/999*1000;
  L.dp=dewPoint(s.tSup,s.rh);
  L.ups=s.ups==='rotary'?null:L.IT*(100/s.upsEta-1);
  L.chDuty=Math.max(1,Math.ceil(L.Q/1500)); L.chEach=L.Q/L.chDuty; L.chInst=L.chDuty+(s.red==='N'?0:s.red==='N+1'?1:L.chDuty);
  L.CH=envChiller(L.chEach);
  L.batQ=0.05*s.cells*s.igas*s.crt*1e-3; L.batA=28*L.batQ;
  L.wc=wcTable(s.peak);
  L.occ=s.desks+s.ctrl+(s.staffed==='none'?0:2); L.fresh=10*L.occ;
  L.unitRun=halls.length?halls[0].inst*(U.w+0.3)+0.5:0;

  const rooms=[];
  const A=[
    {id:'loading',type:'loading',name:'Loading bay + build room',a:70},
    {id:'changing',type:'changing',name:'Changing + showers',a:Math.max(12,0.6*s.peak)+3*s.showers},
    {id:'reception',type:'reception',name:'Reception + security',a:30},
    {id:'control',type:'control',name:'Control room',a:s.staffed==='none'?12:Math.max(24,8*s.ctrl)},
    {id:'wc',type:'wc',name:'WC core',a:(L.wc*2.5+4.5)*1.2},
    {id:'canteen',type:'canteen',name:'Canteen',a:Math.max(20,1.0*s.peak)},
    {id:'meeting',type:'meeting',name:'Meeting room',a:24},
    {id:'offices',type:'offices',name:'Offices',a:Math.max(12,8*s.desks)},
    {id:'oplant',type:'oplant',name:'Office plant room',a:20}
  ];
  let Lt=0; A.forEach(r=>{r.w=r.a/s.adminD; Lt+=r.w;});
  if(Lt>s.X) geomErr.push(`The offices and welfare rooms need ${fmt(Lt,1)} m of frontage at ${fmt(s.adminD,1)} m deep, but the building is ${fmt(s.X,1)} m long. Increase the office block depth or the length.`);
  let x=Math.max(0,(s.X-Lt)/2);
  A.forEach(r=>{rooms.push({id:r.id,type:r.type,name:r.name,x0:x,z0:0,w:r.w,d:s.adminD,h:4,area:r.a}); x+=r.w;});
  const wcR=rooms.find(r=>r.id==='wc'), wcx=wcR.x0+wcR.w/2; let far=0,farName='';
  rooms.forEach(r=>{ if(r.id==='wc'||r.id==='oplant') return; const d=Math.abs(r.x0+r.w/2-wcx); if(d>far){far=d;farName=r.name;} });
  L.wcFar=far; L.wcFarName=farName; L.adminX0=Math.max(0,(s.X-Lt)/2); L.adminLen=Lt;
  rooms.push({id:'corridor',type:'corridor',name:'Secure corridor',x0:0,z0:s.adminD,w:s.X,d:s.corr,h:4,area:s.X*s.corr});
  const eD=P.coreD, bf=s.ups==='rotary'?0.4:0.3;
  rooms.push({id:'elec',type:'elec',name:s.ups==='rotary'?'Switchgear room':'UPS + switchgear',x0:0,z0:P.zc0,w:s.elecW,d:eD*(1-bf),h:s.Z,area:s.elecW*eD*(1-bf)});
  rooms.push({id:'battery',type:'battery',name:s.ups==='rotary'?'Rotary UPS room':'Battery room',x0:0,z0:P.zc0+eD*(1-bf),w:s.elecW,d:eD*bf,h:s.Z,area:s.elecW*eD*bf});
  halls.forEach(h=>{
    rooms.push({id:h.id,type:'hall',name:h.name,x0:h.x0,z0:h.z0,w:h.w,d:h.d,h:s.Z,area:h.w*h.d,hall:h});
    rooms.push({id:'mech'+(h.i+1),type:'mech',name:'Cooling gallery '+(h.i+1),x0:h.gx0,z0:h.z0,w:s.mechW,d:h.d,h:s.Z,area:s.mechW*h.d,hall:h});
  });
  const CH=L.CH, perCol=Math.max(1,Math.floor((eD-1)/(CH.l+1.5))), chCols=Math.ceil(L.chInst/perCol);
  L.chPerCol=perCol;
  rooms.push({id:'chillers',type:'chillers',name:'Chiller compound',x0:s.X+3,z0:P.zc0,w:chCols*(CH.w+1.8)+1.2,d:eD,h:0.2,area:0,ext:true});
  L.nGen=Math.max(2,Math.ceil(L.IT*1.35/2500)+1);
  const gPer=Math.max(1,Math.floor((eD-1)/3.6)), gCols=Math.ceil(L.nGen/gPer), gW=gCols*13.4+2;
  L.gPer=gPer;
  rooms.push({id:'gens',type:'gens',name:s.gen==='hall'?'Generator hall':'Generator yard',x0:-gW-(s.gen==='hall'?0:2),z0:P.zc0,w:gW,d:eD,h:s.gen==='hall'?s.Z:0.2,area:s.gen==='hall'?gW*eD:0,ext:s.gen!=='hall'});

  const add=(room,req,value,limit,status,basis,src,why='')=>C.push({room,req,value,limit,status,basis,src,why});
  geomErr.forEach(e=>add('site','Layout fits the building',e,'All rooms inside the envelope','fail','eng','Layout generator'));
  add('site','Energy performance reporting',`${fmt(L.IT)} kW IT load`,'Yearly report at 500 kW installed IT power or more',L.IT>=500?'info':'pass','eu','Delegated Regulation (EU) 2024/1364 under the Energy Efficiency Directive',L.IT>=500?'PUE, water use, heat reuse and renewable energy go to the EU database.':'Below the reporting threshold.');
  add('site','New grid connection','On-site or nearby generation and/or storage','Match the requested maximum import capacity','info','cru','CRU Large Energy Users Connection Policy, decision 12 Dec 2025','Also meet at least 80% of annual demand from additional renewable projects.');
  add('site','Fire safety','Not checked by this tool','Fire Safety Certificate; TGD B 2024 Vol. 1','info','regs','Building Control Regulations; TGD B 2024 Vol. 1','Compartments, escape routes and smoke control need a fire engineer.');
  add('site','Building energy rating','Offices and welfare block','NZEB performance under TGD L 2022, shown through NEAP','info','regs','TGD L 2022 Buildings other than Dwellings');
  halls.forEach(h=>{
    add(h.id,'Cooling meets the heat load',`${h.inst} × ${fmt(s.unitCap)} kW = ${fmt(h.cap)} kW`,`At least ${fmt(h.Q)} kW`,h.cap>=h.Q?'pass':'fail','eng','Energy balance: IT + lighting + fan heat',h.cap<h.Q?`Short by ${fmt(h.Q-h.cap)} kW. Add ${Math.ceil((h.Q-h.cap)/s.unitCap)} unit(s) or use bigger units.`:'');
    if(s.red!=='N') add(h.id,`Still cool with a unit out (${s.red})`,`${fmt(h.left)} kW left`,`At least ${fmt(h.Q)} kW`,h.surv?'pass':(h.cap>=h.Q?'warn':'fail'),'guide','Uptime Institute tier concept',h.surv?'':'Cool with everything running, but one failure overheats the hall.');
    add(h.id,'Racks fit the hall',`${fmt(h.racks)} racks`,`${fmt(P.cap)} positions (${P.pods} pods × 2 rows × ${P.per})`,h.fits?'pass':'fail','eng','Pods of 600 × 1200 mm racks, 1.8 m cold aisle, 1.2 m hot aisle, 1.5 m end clearance',h.fits?'':`Only ${fmt(P.cap)} racks fit. Add halls or enlarge the building.`);
  });
  const a=ASH[s.cls];
  if(s.cls==='H1') add('hall','Cold aisle temperature for AI servers',`${fmt(s.tSup,1)} °C`,'18–22 °C',s.tSup>=18&&s.tSup<=22?'pass':'fail','guide','ASHRAE TC 9.9, 5th ed. 2021, class H1');
  else { const inR=s.tSup>=18&&s.tSup<=27, inA=s.tSup>=a.al[0]&&s.tSup<=a.al[1];
    add('hall','Cold aisle temperature',`${fmt(s.tSup,1)} °C`,`Recommended 18–27 °C (allowed ${a.al[0]}–${a.al[1]} °C for ${s.cls})`,inR?'pass':inA?'warn':'fail','guide','ASHRAE TC 9.9, 5th ed. 2021',inR?'':inA?'Allowed, but outside the recommended band.':'Outside what these servers are built for.'); }
  const dpR=L.dp>=-9&&L.dp<=15&&s.rh<=60, dpA=a.dp==null?dpR:L.dp<=a.dp;
  add('hall','Humidity of the cold air',`${fmt(s.rh)}% RH, dew point ${fmt(L.dp,1)} °C`,'Recommended ≤ 60% RH, dew point −9 to 15 °C',dpR?'pass':dpA?'warn':'fail','guide','ASHRAE TC 9.9, 5th ed. 2021',dpR?'':'Review humidity control.');
  add('hall','Cooling coils stay dry',`Chilled water ${fmt(s.chwF,1)} °C`,`At or above the air dew point (${fmt(L.dp,1)} °C)`,s.chwF>=L.dp?'pass':'fail','guide','US DOE Best Practices Guide for Energy-Efficient Data Center Design (2024)',s.chwF>=L.dp?'':'Water this cold condenses moisture on the coils: wasted energy and a condensate drain needed.');
  add('hall','Air cooling suits the rack power',`${fmt(s.kwRack,1)} kW per rack`,'Up to 20 kW; 20–25 kW borderline',s.kwRack<=20?'pass':s.kwRack<=25?'warn':'fail','guide','Uptime Institute, "Rack density is rising" (2020 survey)',s.kwRack>25?'Consider direct liquid cooling.':'');
  add('hall','People working in the hall','Workplace during maintenance','Reasonable temperature; risk assessment where it cannot be kept reasonable','info','law','S.I. No. 299 of 2007, Reg. 7','Hot aisles run near '+fmt(s.tSup+s.dT)+' °C: limit time spent in them.');
  add('mech','Cooling units per hall',`${halls[0].inst} installed in each hall`,`${halls[0].duty} duty + ${halls[0].req-halls[0].duty} spare needed`,halls.every(h=>h.inst>=h.req)?'pass':halls.every(h=>h.inst>=h.duty)?'warn':'fail','eng','Units = heat load ÷ unit size, rounded up, plus spares');
  add('mech','Units fit along the gallery',`${fmt(L.unitRun,1)} m of units (about ${fmt(U.w,1)} m each)`,`Gallery is ${fmt(P.hd,1)} m long`,L.unitRun<=P.hd?'pass':'fail','eng','Approximate unit envelope for this capacity; confirm with manufacturer drawings',L.unitRun<=P.hd?'':'Use bigger units, fewer spares, deeper halls or more halls.');
  add('mech','Service space in front of the units',`${fmt(s.mechW-U.d,1)} m clear`,'About 1.2 m for maintenance access',s.mechW-U.d>=1.2?'pass':'warn','eng','Approximate unit depth; check the manufacturer service clearances',s.mechW-U.d>=1.2?'':'Widen the cooling gallery.');
  add('mech','Chilled water pipework','Kept in the gallery','No water pipes over the racks','info','guide','Design practice','Leak detection under the pipework.');
  add('chillers','Chillers',`${L.chInst} × ${fmt(L.chEach)} kW duty`,`${L.chDuty} duty + ${L.chInst-L.chDuty} spare`,'info','eng','Sized so no chiller carries more than 1,500 kW');
  add('chillers','Refrigerant in new chillers','Choose GWP below 750','Ban from 1 Jan 2027 on new chillers above 12 kW with GWP 750 or more, unless needed for safety','info','eu','Regulation (EU) 2024/573, Annex IV','The finder flags R134a options.');
  if(L.ups!=null) add('elec','UPS heat to remove',`${fmt(L.ups)} kW`,`IT × (1/η − 1) at ${fmt(s.upsEta,1)}% efficiency`,'info','eng','Energy balance','Cool this room on its own. It is not part of the data hall load.');
  if(s.ups==='vrla'){
    add('battery','Hydrogen extract',`${fmt(L.batQ,1)} m³/h`,'Q = 0.05 × n × Igas × Crt × 10⁻³','info','std','IEC 62485-2','Extract at high level, where hydrogen collects.');
    add('battery','Natural vent opening',`${fmt(L.batA)} cm² in and out`,'A = 28 × Q','info','std','IEC 62485-2','Only if the room is naturally ventilated.');
  } else if(s.ups==='li') add('battery','Lithium-ion batteries','Hydrogen formula does not apply','Manufacturer data and fire engineer','warn','std','IEC 62485-2 covers lead-acid and NiCd gassing','Gas detection, thermal runaway venting and suppression need specialist design.');
  else add('battery','Rotary UPS','Ventilate as an engine room','Combustion and radiator air from the manufacturer','info','guide','Manufacturer data');
  add('gens',s.gen==='hall'?'Generator hall airflow':'Containerised generators',s.gen==='hall'?'Intake, radiator discharge, flue':'Air paths built into each container',s.gen==='hall'?'Airflow and attenuators from manufacturer':'Fuel storage and pipework to design','info','guide','Manufacturer data; planning noise conditions');
  const oA=rooms.find(r=>r.id==='offices').area, cA=rooms.find(r=>r.id==='control').area;
  if(s.desks>0) add('offices','Floor space per person',`${fmt(oA/s.desks,1)} m²`,'At least 4.65 m² in offices',oA/s.desks>=4.65?'pass':'fail','law','S.I. No. 299 of 2007, Reg. 17; HSA guide');
  if(s.ctrl>0&&s.staffed!=='none') add('control','Floor space per person',`${fmt(cA/s.ctrl,1)} m²`,'At least 4.65 m² in offices',cA/s.ctrl>=4.65?'pass':'fail','law','S.I. No. 299 of 2007, Reg. 17; HSA guide');
  ['offices','control'].forEach(id=>add(id,'Minimum temperature',`Heated to ${fmt(s.tHeat,1)} °C`,'17.5 °C for sedentary office work, after the first hour',s.tHeat>=17.5?'pass':'fail','law','S.I. No. 299 of 2007, Reg. 7'));
  add('offices','Fresh air',`${fmt(10*s.desks)} l/s`,`10 l/s per person × ${s.desks}`,'info','regs','TGD F 2019 §1.3.1.7');
  add('control','Fresh air',`${fmt(10*s.ctrl)} l/s`,`10 l/s per person × ${s.ctrl}`,'info','regs','TGD F 2019 §1.3.1.7');
  add('control','Cooling',s.staffed==='247'?'Runs 24/7':'Occupied hours','Screens and people give off heat all day','info','guide','CIBSE Guide A');
  add('meeting','Fresh air','100 l/s','10 l/s per person × 10 seats (assumed)','info','regs','TGD F 2019 §1.3.1.7');
  add('reception','Fresh air','20 l/s','10 l/s per person × 2','info','regs','TGD F 2019 §1.3.1.7');
  add('wc','WCs and washbasins',`${L.wc} of each, plus 1 accessible WC`,`${L.wc} for ${s.peak} people at work`,'pass','law','S.I. No. 299 of 2007, Reg. 20; HSA guide Table 2');
  add('wc','Men and women','Single-occupancy rooms, lockable inside','Separate facilities, unless each room is for one person and lockable','pass','law','S.I. No. 299 of 2007, Reg. 20; HSA guide');
  add('wc','Wheelchair accessible WC','1 unisex WC in the core','Sanitary facilities accessible to all users','pass','regs','TGD M 2022 §1.4.3');
  add('wc','Extract',`${fmt(6*(L.wc+1))} l/s`,`6 l/s per WC × ${L.wc+1}`,'info','regs','TGD F 2019 Table 4');
  add('wc','Walking distance',`Furthest room ${fmt(far)} m away (${farName})`,'No fixed distance in the regulations','info','eng','Layout generator places the WC core centrally');
  add('changing','Changing rooms',s.clothes==='yes'?'Provided':'Provided, not required',s.clothes==='yes'?'Needed where staff change into work clothing':'Needed only where staff change into work clothing',s.clothes==='yes'?'pass':'info','law','S.I. No. 299 of 2007, Reg. 21');
  if(s.showers>0){ add('changing','Showers',`${s.showers} single-occupancy`,'Needed for heavy physical work or harmful substances; optional here','info','law','S.I. No. 299 of 2007, Reg. 20; HSA guide');
    add('changing','Shower extract',`${fmt(15*s.showers)} l/s`,`15 l/s per shower × ${s.showers}`,'info','regs','TGD F 2019 Table 4'); }
  add('canteen','Rest area with tables and seats',`${fmt(rooms.find(r=>r.id==='canteen').area)} m²`,'Adequate for the number of employees','pass','law','S.I. No. 299 of 2007, Reg. 19');
  add('canteen','Drinking water','Point in the canteen','Potable and easy to reach','pass','law','S.I. No. 299 of 2007, Reg. 18');
  if(s.cook==='cook') add('canteen','Kitchen extract','60 l/s, or 30 l/s hood above the hob','Food preparation with a cooker','info','regs','TGD F 2019 Table 4');
  if(s.cook==='commercial') add('canteen','Commercial kitchen extract','Outside TGD F Table 4','Design to DW/172','warn','guide','BESA DW/172');
  add('oplant','Hot water temperature',`Stored at ${fmt(s.tDhw)} °C`,'Keep water below 20 °C or above 50 °C',s.tDhw>50?'pass':'fail','guide','HPSC Legionellosis Guidelines 2009 §5.1',s.tDhw>50?'':'Legionella risk: raise the storage temperature.');
  if(s.staffed==='none') add('oplant','Little-used outlets','Flushing regime needed','Avoid stagnant water','warn','guide','HPSC Legionellosis Guidelines 2009');
  add('oplant','Heating and ventilation plant','AHU and heat pump','Size with the heat loss and ventilation calculators','info','eng','bsmadeezbyjez calculators','Good place to reuse data hall waste heat.');
  add('loading','Build room','Heated and ventilated','Servers are unpacked and tested here','info','guide','Design practice');
  add('corridor','Secure route to the halls','Airlock between offices and halls','Security and dust control','info','guide','Design practice');
  return {P,L,C,rooms,halls,geomErr};
}

/* =========================================================
   UI RENDERING
   ========================================================= */
const BASIS={law:['Irish law','b-law'],cru:['Regulator','b-law'],regs:['Building Regs','b-regs'],eu:['EU law','b-eu'],std:['Standard','b-std'],guide:['Guidance',''],eng:['Engineering','']};
const SYM={pass:'✓',warn:'!',fail:'✕',info:'i'};
let R=null,cur=null,sel='hall1',onlyIssues=false;
const roomChecks=r=>R.C.filter(c=>c.room===r.id||c.room===r.type);
const roomStatus=r=>{const cs=roomChecks(r);return cs.some(c=>c.status==='fail')?'fail':cs.some(c=>c.status==='warn')?'warn':'pass';};
function countUp(el,to,dec){
  const from=parseFloat(el.dataset.v||0); el.dataset.v=to; const txt=el.firstChild||el.appendChild(document.createTextNode(''));
  if(REDUCE||from===to){ txt.nodeValue=fmt(to,dec); return; }
  const t0=performance.now(),D=700; (function st(t){ const k=Math.min(1,(t-t0)/D), e=1-Math.pow(1-k,3); txt.nodeValue=fmt(from+(to-from)*e,dec); if(k<1) requestAnimationFrame(st); })(t0);
}
function renderVerdict(miss){
  const v=$('verdict'); let cls='pass',ico='PASS',head,body;
  if(miss&&miss.length){ cls='fail';ico='NEEDED'; head=`Fill in ${miss.length} required field${miss.length>1?'s':''} to generate the data centre.`; body='Marked in red on the left: '+miss.map(id=>ALL.find(f=>f.id===id).label).join(', ')+'.'; v.className='verdict '+cls; v.innerHTML=`<span class="ico">${ico}</span><div><b>${esc(head)}</b><p>${esc(body)}</p></div>`; return; }
  const {L,C,geomErr}=R,s=cur; const fails=C.filter(c=>c.status==='fail'),warns=C.filter(c=>c.status==='warn');
  if(L.short.length){ const h=L.short[0]; cls='fail';ico='FAIL';
    head=`Not enough cooling in ${L.short.length===R.halls.length&&R.halls.length>1?'every hall':L.short.map(x=>x.name).join(', ')}: ${fmt(h.cap)} kW installed for a ${fmt(h.Q)} kW heat load${R.halls.length>1?' per hall':''}.`;
    body=`Why: every kilowatt the racks use becomes heat in the hall (${fmt(h.IT)} kW IT), plus ${fmt(h.light,1)} kW lighting and ${fmt(h.fan)} kW from the cooling fans. The hall is short by ${fmt(h.Q-h.cap)} kW, so the cold aisle would climb above ${fmt(s.tSup,1)} °C. Add ${Math.ceil((h.Q-h.cap)/s.unitCap)} more ${fmt(s.unitCap)} kW unit(s) per hall, or set units per hall to 0 to size automatically.`;
  } else if(geomErr.length){ cls='fail';ico='FAIL'; head='The layout does not fit the building.'; body=geomErr.join(' ');
  } else if(fails.length){ cls='fail';ico='FAIL'; head=`${fails.length} check${fails.length>1?'s':''} failed.`; body=[...new Set(fails.map(f=>`${f.req}: ${f.value}. ${f.why||('Limit: '+f.limit+'.')}`))].join(' ');
  } else if(L.nosurv.length){ cls='warn';ico='CHECK'; const h=L.nosurv[0]; head='Cooling works, but not with a unit out of service.'; body=`${h.name}: ${fmt(h.cap)} kW covers the ${fmt(h.Q)} kW load, but ${s.red} leaves ${fmt(h.left)} kW after a failure. Add ${Math.ceil((h.Q-h.left)/s.unitCap)} unit(s) per hall.`;
  } else if(warns.length){ cls='warn';ico='CHECK'; head=`Cooling is sized. ${warns.length} item${warns.length>1?'s':''} to check.`; body=[...new Set(warns.map(w=>`${w.req}: ${w.why||w.value}`))].join(' ');
  } else { head=`Cooling is sized: ${L.units} units, ${fmt(L.cap)} kW for a ${fmt(L.Q)} kW heat load, ${s.red} met in every hall.`; body=`Every check in this tool passes. Cold aisle ${fmt(s.tSup,1)} °C, hot aisle about ${fmt(s.tSup+s.dT,1)} °C. Click any room in the model to go inside.`; }
  v.className='verdict '+cls; v.innerHTML=`<span class="ico">${ico}</span><div><b>${esc(head)}</b><p>${esc(body)}</p></div>`;
}
function renderTiles(){
  const {L}=R,s=cur;
  const T=[['Heat load',L.Q,0,'kW',`IT ${fmt(L.IT)} · fans ${fmt(L.fan)} · lights ${fmt(L.light)}`,''],
    ['Cooling installed',L.cap,0,'kW',`${L.units} units · ${s.red}`,L.short.length?'bad':L.nosurv.length?'chk':'ok'],
    ['Air to move',L.V,1,'m³/s',`${fmt(L.perRackLs)} l/s per rack`,''],
    ['Chilled water',L.chw,1,'l/s',`${fmt(s.chwF,1)}/${fmt(s.chwR,1)} °C`,''],
    ['Chillers',L.chInst,0,'',`${fmt(L.chEach)} kW duty each`,''],
    ['WCs',L.wc,0,'+ 1',`for ${s.peak} people, + accessible`,'ok']];
  const el=$('tiles');
  if(el.children.length!==T.length) el.innerHTML=T.map((x,i)=>`<div class="tile"><span class="k">${x[0]}</span><span class="v"><span id="tv${i}"></span><small id="tu${i}"></small></span><span class="s" id="ts${i}"></span></div>`).join('');
  T.forEach((x,i)=>{ countUp($('tv'+i),x[1],x[2]); $('tu'+i).textContent=x[3]; $('ts'+i).textContent=x[4]; el.children[i].className='tile '+x[5]; });
  const n={pass:0,warn:0,fail:0}; R.C.forEach(c=>{ if(n[c.status]!=null) n[c.status]++; });
  const S=[[L.Q,'kW of heat to remove'],[L.units,'cooling units in '+s.nHalls+' hall'+(s.nHalls>1?'s':'')],[L.chInst,'free-cooling chillers'],[n.pass+n.warn+n.fail,'compliance checks']];
  const st=$('stats'); if(st.children.length!==4) st.innerHTML=S.map((x,i)=>`<div class="stat"><div class="n" id="sn${i}"></div><div class="l" id="sl${i}"></div></div>`).join('');
  S.forEach((x,i)=>{ countUp($('sn'+i),x[0],0); $('sl'+i).textContent=x[1]; });
}
function metricsFor(r){
  const s=cur,L=R.L;
  if(!r) return [['Footprint',`${fmt(s.X)} × ${fmt(s.Y)} m`],['Halls',s.nHalls],['IT load',fmt(L.IT)+' kW'],['Heat load',fmt(L.Q)+' kW']];
  if(r.type==='hall'){ const h=r.hall; return [['Racks',`${fmt(h.racks)} of ${fmt(R.P.cap)}`],['IT load',fmt(h.IT)+' kW'],['Heat load',fmt(h.Q)+' kW'],['Units',`${h.inst} × ${fmt(s.unitCap)} kW`],['Air',fmt(h.V,1)+' m³/s'],['Chilled water',fmt(h.chw,1)+' l/s']]; }
  if(r.type==='mech'){ const h=r.hall,U=L.U; return [['Units',`${h.duty} duty + ${h.inst-h.duty} spare`],['Each unit',fmt(s.unitCap)+' kW'],['Unit envelope',`${fmt(U.w,1)} × ${fmt(U.d,1)} × ${fmt(U.h,1)} m`],['Air per duty unit',fmt(h.V/h.duty,1)+' m³/s']]; }
  if(r.type==='chillers') return [['Chillers',`${L.chDuty} duty + ${L.chInst-L.chDuty} spare`],['Duty each',fmt(L.chEach)+' kW'],['Envelope',`${fmt(L.CH.l,1)} × ${fmt(L.CH.w,1)} × ${fmt(L.CH.h,1)} m`]];
  if(r.type==='elec'&&L.ups!=null) return [['UPS heat',fmt(L.ups)+' kW'],['Area',fmt(r.area)+' m²']];
  if(r.type==='battery'&&s.ups==='vrla') return [['Hydrogen extract',fmt(L.batQ,1)+' m³/h'],['Vent area',fmt(L.batA)+' cm²'],['Cells',fmt(s.cells)]];
  if(r.type==='wc') return [['WCs',L.wc+' + 1 accessible'],['Extract',fmt(6*(L.wc+1))+' l/s'],['Area',fmt(r.area)+' m²']];
  if(r.type==='gens') return [['Generators',L.nGen+' (illustrative)'],['Type',s.gen==='hall'?'Internal hall':'Containerised']];
  return r.ext?[['Location','Outside']]:[['Area',fmt(r.area)+' m²'],['Size',`${fmt(r.w,1)} × ${fmt(r.d,1)} m`]];
}
function itemHTML(c,i=0){ return `<li class="item" style="animation-delay:${Math.min(i,10)*30}ms"><span class="dot d-${c.status}" role="img" aria-label="${c.status}">${SYM[c.status]}</span><span class="t">${esc(c.req)}</span><span class="d"><b>${esc(c.value)}</b> · ${esc(c.limit)}${c.why?'. '+esc(c.why):''}</span><span class="src"><span class="basis ${BASIS[c.basis][1]}">${BASIS[c.basis][0]}</span>${esc(c.src)}</span></li>`; }
function renderInspector(){
  const r=R.rooms.find(x=>x.id===sel);
  const cs=r?roomChecks(r):R.C.filter(c=>c.room==='site');
  $('insp-h').textContent=r?r.name:'Whole site';
  $('insp-m').innerHTML=metricsFor(r).map(m=>`<div class="metric"><div class="k">${m[0]}</div><div class="v">${esc(m[1])}</div></div>`).join('');
  $('insp-l').innerHTML=cs.map(itemHTML).join('')||'<li class="muted small">Nothing beyond the whole-site items.</li>';
  $('fly-btn').hidden=!r;
  document.querySelectorAll('#roomchips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.room===sel));
}
function renderChips(){
  const many=R.halls.length>6;
  const list=R.rooms.filter(r=>!(r.type==='mech'&&many)&&!(r.type==='hall'&&many&&r.hall.i>2&&roomStatus(r)!=='fail'));
  $('roomchips').innerHTML=list.map(r=>`<button type="button" data-room="${r.id}" class="${roomStatus(r)==='fail'?'bad':''}">${esc(r.name)}</button>`).join('')+`<button type="button" data-room="site">Whole site</button>`;
  $('goto').innerHTML=`<option value="overview">Whole site</option>`+R.rooms.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('');
  $('goto').value=tool&&tool.room?tool.room.id:'overview';
}
const GROUPS=[
  ['Data halls',c=>c.room==='hall'||/^hall\d+$/.test(c.room)],
  ['Cooling plant',c=>c.room==='mech'||c.room==='chillers'],
  ['Power and batteries',c=>['elec','battery','gens'].includes(c.room)],
  ['Offices and control room',c=>['offices','control','meeting','reception'].includes(c.room)],
  ['Welfare',c=>['wc','changing','canteen'].includes(c.room)],
  ['Water and other spaces',c=>['oplant','loading','corridor'].includes(c.room)],
  ['Whole site',c=>c.room==='site']];
const grpState={};
function renderCompliance(){
  const C=R.C,n={pass:0,warn:0,fail:0,info:0}; C.forEach(c=>n[c.status]++);
  const tot=n.pass+n.warn+n.fail||1, circ=2*Math.PI*34;
  const seg=(id,val,off)=>{const e=$(id); e.setAttribute('stroke-dasharray',`${val/tot*circ} ${circ}`); e.setAttribute('stroke-dashoffset',-off/tot*circ);};
  seg('arc-pass',n.pass,0); seg('arc-warn',n.warn,n.pass); seg('arc-fail',n.fail,n.pass+n.warn);
  $('ring-t').textContent=`${n.pass}/${n.pass+n.warn+n.fail}`;
  $('counts').innerHTML=[['Fail',n.fail,'var(--hot)'],['To check',n.warn,'var(--warn)'],['Pass',n.pass,'var(--pass)'],['Design notes',n.info,'var(--info)']].map(x=>`<div class="count"><span class="n" style="color:${x[2]}">${x[1]}</span><span class="l">${x[0]}</span></div>`).join('');
  $('groups').innerHTML=GROUPS.map((g,gi)=>{
    let items=C.filter(g[1]); const f=items.filter(c=>c.status==='fail').length,w=items.filter(c=>c.status==='warn').length,p=items.filter(c=>c.status==='pass').length;
    if(onlyIssues) items=items.filter(c=>c.status==='fail'||c.status==='warn');
    if(!items.length) return '';
    const open=grpState[gi]!==undefined?grpState[gi]:(f+w>0);
    const bd=(f?`<span class="bdg d-fail">${f} fail</span>`:'')+(w?`<span class="bdg d-warn">${w} check</span>`:'')+(!f&&!w?`<span class="bdg d-pass">${p} pass</span>`:'');
    return `<section class="grp${open?' open':''}" data-g="${gi}"><button class="acc-h" type="button" aria-expanded="${open}"><span class="gname">${g[0]}</span><span class="badges">${bd}</span><span class="chev" aria-hidden="true"></span></button><div class="acc-b"><div class="acc-in"><ul class="list">${items.map(itemHTML).join('')}</ul></div></div></section>`;
  }).join('')||'<p class="muted small" style="margin:0">No issues. Every check passes.</p>';
}
function prodHTML(p,idx,type,kw){
  const ok=inRange(p,kw), picked=pickFor(type,kw)===p;
  const refs=type==='chiller'?`<div class="cond">Refrigerant: ${p.ref.map(r=>HIGH_GWP.includes(r)?`<span style="color:#9a4a12">${r} (GWP 750+, not allowed in new chillers from 2027)</span>`:r).join(', ')} · ${esc(p.fc)}</div>`:'';
  return `<div class="prod${picked?' chosen':''}"><div class="top"><div><div class="mf">${esc(p.mf)}</div><div class="nm">${esc(p.nm)}</div></div><span class="tag ${ok?'in':'out'}">${ok?'In range':'Out of range'}</span></div><div class="cap">${fmt(p.lo,p.lo%1?1:0)}–${fmt(p.hi)} kW</div>${refs}${p.cond?`<div class="cond">${esc(p.cond)}</div>`:''}${p.flag?`<div><span class="tag flag">${esc(p.flag)}</span></div>`:''}<div class="links"><button type="button" class="use" data-t="${type}" data-i="${idx}">${picked?'In your model':'Use in 3D model'}</button><a href="${p.url}" target="_blank" rel="noopener">Product page ↗</a>${p.ds?`<a href="${p.ds}" target="_blank" rel="noopener">Datasheet ↗</a>`:''}</div></div>`;
}
function renderFinder(){
  const s=cur,L=R.L,kw=s.unitCap,t=s.unitType,other=t==='fanwall'?'crah':'fanwall';
  const ordered=(type,k)=>CAT[type].map((p,i)=>[p,i]).sort((a,b)=>inRange(b[0],k)-inRange(a[0],k));
  const wasOpen=!!document.querySelector('#finder .more.open');
  $('finder').innerHTML=`<h3>${t==='fanwall'?'Fan walls':'CRAH units'} <span>for ${fmt(kw)} kW units · ${L.units} in your design</span></h3><div class="prods">${ordered(t,kw).map(([p,i])=>prodHTML(p,i,t,kw)).join('')}</div>`+
   `<h3>Chillers <span>for ${fmt(L.chEach)} kW each · ${L.chInst} in your design · free cooling</span></h3><div class="prods">${ordered('chiller',L.chEach).map(([p,i])=>prodHTML(p,i,'chiller',L.chEach)).join('')}</div>`+
   `<section class="more${wasOpen?' open':''}" data-more style="border-color:var(--pline);margin-top:26px"><button class="acc-h" type="button" aria-expanded="${wasOpen}" style="color:var(--pmuted)"><span>Compare with ${other==='fanwall'?'fan walls':'CRAH units'} at ${fmt(kw)} kW</span><span class="chev" aria-hidden="true"></span></button><div class="acc-b"><div class="acc-in"><div class="prods">${ordered(other,kw).map(([p,i])=>prodHTML(p,i,other,kw)).join('')}</div></div></div></section>`+
   `<p class="fin-note">Capacity ranges are the manufacturers' published nominal figures, checked September 2026. Each is rated at the manufacturer's own conditions, so "In range" means the range covers your unit size. In the 3D model every unit is drawn at an approximate envelope for its capacity, not the manufacturer's exact dimensions. Confirm the model with the manufacturer's selection software and drawings.</p>`;
}
let showTab='unit';
function renderShowcase(){
  const s=cur,L=R.L; const isU=showTab==='unit';
  const type=isU?s.unitType:'chiller', kw=isU?s.unitCap:L.chEach, p=pickFor(type,kw);
  $('show-l').textContent=isU?'Cool every':'Reject the'; $('show-r').textContent=isU?'kilowatt':'heat';
  $('show-sl').textContent=p?`${p.mf} ${p.nm}`:`No listed range covers ${fmt(kw)} kW`;
  $('show-sr').textContent=isU?`${L.units} ${s.unitType==='fanwall'?'fan walls':'CRAH units'} across ${s.nHalls} hall${s.nHalls>1?'s':''}`:`${L.chInst} chillers in the compound`;
  const h=R.halls[0];
  const rows=isU?[['Capacity per unit',fmt(s.unitCap)+' kW'],['Per hall',`${h.duty} duty + ${h.inst-h.duty} spare`],['Air per duty unit',fmt(h.V/h.duty,1)+' m³/s'],['Chilled water per unit',fmt(h.chw/h.duty,1)+' l/s'],['Approx. envelope (W × D × H)',`${fmt(L.U.w,1)} × ${fmt(L.U.d,1)} × ${fmt(L.U.h,1)} m`],['Range',p?`${fmt(p.lo,p.lo%1?1:0)}–${fmt(p.hi)} kW`:'—']]
    :[['Duty per chiller',fmt(L.chEach)+' kW'],['Chillers',`${L.chDuty} duty + ${L.chInst-L.chDuty} spare`],['Flow / return',`${fmt(s.chwF,1)} / ${fmt(s.chwR,1)} °C`],['Approx. envelope (L × W × H)',`${fmt(L.CH.l,1)} × ${fmt(L.CH.w,1)} × ${fmt(L.CH.h,1)} m`],['Refrigerant',p?p.ref.filter(r=>!HIGH_GWP.includes(r)).join(', ')||'—':'—'],['Range',p?`${fmt(p.lo)}–${fmt(p.hi)} kW`:'—']];
  $('spec').innerHTML=rows.map(r=>`<div><div class="k">${r[0]}</div><div class="v">${esc(r[1])}</div></div>`).join('');
  $('spec-note').textContent='Model shown at an approximate envelope for the capacity. Confirm dimensions with the manufacturer drawings.';
  document.querySelectorAll('.ptabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===showTab));
  if(prod) prod.show(type,isU?L.U:L.CH);
}
function renderWhy(){
  const s=cur,L=R.L;
  const items=[
    ['Halls in a grid, each with its own cooling gallery.',`A ${R.P.cols} × ${R.P.rows} arrangement gives the most rack positions (${fmt(R.P.cap*s.nHalls)}) for ${s.nHalls} hall${s.nHalls>1?'s':''} in this footprint.`],
    ['Galleries beside the halls.','Fan walls blow cold air straight down the cold aisles, and no chilled water pipe enters a hall.'],
    ['Electrical strip on one side.','Short cable runs to every hall, kept away from the chilled water side.'],
    ['Battery room at the back of the electrical strip.',s.ups==='vrla'?'Beside the UPS for short DC cables, on an outside wall so the hydrogen extract can discharge.':s.ups==='li'?'Beside the UPS, on an outside wall for thermal runaway venting.':'Rotary UPS on an outside wall for engine air.'],
    ['Generators beside the electrical strip.','Short heavy cables; fuel and noise kept away from the offices.'],
    ['Chillers on the far side.','Short chilled water runs to the galleries, and hot air is rejected away from the office air intakes.'],
    ['Reception in the middle of the frontage.','One secure entrance, with security facing the corridor to the halls.'],
    ['Control room beside reception.','Operators sit next to security and the secure corridor.'],
    ['WC core in the centre of the office block.',`Shortest walk from every room. The furthest room is ${fmt(L.wcFar)} m away (${L.wcFarName}).`],
    ['Changing rooms by the loading bay.','Technicians change, then go straight to the build room and halls.']];
  $('why').innerHTML=items.map(i=>`<li><b>${i[0]}</b> ${esc(i[1])}</li>`).join('');
}
const PRESETS=[
  {n:'Enterprise colocation',d:'Two halls, 240 racks at 8 kW. The example project.',v:{}},
  {n:'Edge room',d:'One small unmanned hall, 16 racks at 5 kW.',v:{X:30,Y:24,Z:4,nHalls:1,racks:16,kwRack:5,peak:4,desks:2,ctrl:0,staffed:'none',showers:0,elecW:6,mechW:4,adminD:8,unitType:'crah',unitCap:60,cells:120,crt:100}},
  {n:'Hyperscale campus',d:'Twelve halls, 4,800 racks at 12 kW, 120 people on site.',v:{X:260,Y:140,Z:7,nHalls:12,racks:4800,kwRack:12,peak:120,desks:60,ctrl:16,showers:6,elecW:24,mechW:6,adminD:14}},
  {n:'AI training hall',d:'Three halls at 40 kW per rack. Shows where air cooling runs out.',v:{X:110,Y:70,Z:7.5,nHalls:3,racks:300,kwRack:40,peak:40,desks:20,ctrl:8,cls:'H1',tSup:20,unitCap:600,elecW:16,mechW:6}}
];
function renderPresets(){
  $('plist').innerHTML=PRESETS.map((p,i)=>`<li><button type="button" data-i="${i}">${esc(p.n)}<small>${esc(p.d)}</small></button></li>`).join('');
}

/* =========================================================
   3D: SHARED ASSETS
   ========================================================= */
let TX=null;
function tex(draw,w=256,h=256,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
function textures(){
  if(TX) return TX; let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  TX={
   rack:tex((g,w,h)=>{g.fillStyle='#0f1214';g.fillRect(0,0,w,h);g.fillStyle='#1b2024';for(let y=14;y<h-14;y+=4)for(let x=12;x<w-16;x+=4)g.fillRect(x,y,2,2);g.fillStyle='#262c30';g.fillRect(w-12,10,6,h-20);g.strokeStyle='#2c3338';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#3a4248';g.fillRect(w-14,h/2-12,4,24);},128,512),
   rackLed:tex((g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<34;i++){const y=18+i*14;if(rnd()<.8){g.fillStyle=rnd()<.1?'#ffb040':(rnd()<.15?'#40a8ff':'#38ff9a');g.fillRect(16+Math.floor(rnd()*3)*6,y,4,2);}}},128,512),
   blade:tex((g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#0c1114';g.beginPath();g.arc(w/2,h/2,w/2-2,0,7);g.fill();for(let k=0;k<7;k++){g.save();g.translate(w/2,h/2);g.rotate(k*Math.PI*2/7);const gr=g.createLinearGradient(0,0,0,-w*0.45);gr.addColorStop(0,'#6d858c');gr.addColorStop(1,'#3d4f55');g.fillStyle=gr;g.beginPath();g.ellipse(w*0.03,-w*0.22,w*0.085,w*0.23,0.4,0,7);g.fill();g.restore();}g.fillStyle='#9fb2b7';g.beginPath();g.arc(w/2,h/2,w*0.1,0,7);g.fill();g.strokeStyle='#1b2226';g.lineWidth=5;g.beginPath();g.arc(w/2,h/2,w/2-4,0,7);g.stroke();},256,256),
   guard:tex((g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#15191b';g.lineWidth=2.2;for(let r=18;r<w/2;r+=14){g.beginPath();g.arc(w/2,h/2,r,0,7);g.stroke();}for(let k=0;k<8;k++){g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2+Math.cos(k*Math.PI/4)*w/2,h/2+Math.sin(k*Math.PI/4)*h/2);g.stroke();}},256,256),
   coil:tex((g,w,h)=>{g.fillStyle='#8f9ca1';g.fillRect(0,0,w,h);g.fillStyle='#6a777c';for(let x=0;x<w;x+=3)g.fillRect(x,0,1,h);g.fillStyle='#b07a4c';for(let y=8;y<h;y+=22)g.fillRect(0,y,w,3);},256,128,true),
   concrete:tex((g,w,h)=>{g.fillStyle='#50585d';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=70+Math.floor(rnd()*40);g.fillStyle=`rgba(${v},${v+6},${v+10},${rnd()*.25})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);}g.strokeStyle='rgba(20,24,27,.35)';g.lineWidth=1.2;g.strokeRect(0,0,w,h);},512,512,true),
   clad:tex((g,w,h)=>{g.fillStyle='#2b3136';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x,0,3,h);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+3,0,2,h);}},256,256,true),
   roof:tex((g,w,h)=>{g.fillStyle='#6f777b';g.fillRect(0,0,w,h);for(let i=0;i<3000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.08})`;g.fillRect(rnd()*w,rnd()*h,2,2);}g.strokeStyle='rgba(40,44,46,.4)';for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}},256,256,true),
   container:tex((g,w,h)=>{g.fillStyle='#253c33';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=10){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,0,4,h);g.fillStyle='rgba(255,255,255,.04)';g.fillRect(x+5,0,2,h);}g.fillStyle='#1a2a24';g.fillRect(w*0.08,h*0.18,w*0.16,h*0.6);g.fillStyle='#13201b';for(let y=h*0.2;y<h*0.76;y+=6)g.fillRect(w*0.09,y,w*0.14,2);g.fillStyle='#e4ae46';g.fillRect(w*0.8,h*0.15,w*0.08,h*0.07);},512,128),
   screen:tex((g,w,h)=>{g.fillStyle='#07131b';g.fillRect(0,0,w,h);const c=['#5cbbe8','#5ec58c','#e4ae46','#7fd3f3'];for(let i=0;i<8;i++){const x=8+(i%4)*(w/4),y=8+Math.floor(i/4)*(h/2);g.fillStyle='#0d1f2a';g.fillRect(x,y,w/4-12,h/2-14);g.strokeStyle=c[i%4];g.lineWidth=2;g.beginPath();for(let k=0;k<14;k++){g.lineTo(x+6+k*(w/4-24)/13,y+h/2-26-rnd()*(h/2-44));}g.stroke();g.fillStyle=c[(i+1)%4];for(let k=0;k<5;k++)g.fillRect(x+8+k*10,y+10,6,4);}},512,256),
   monitor:tex((g,w,h)=>{g.fillStyle='#0a1a24';g.fillRect(0,0,w,h);g.fillStyle='#1d5f86';for(let i=0;i<6;i++)g.fillRect(8,10+i*14,w*(.3+rnd()*.6),6);},128,96),
   tile:tex((g,w,h)=>{g.fillStyle='#c9ccca';g.fillRect(0,0,w,h);g.strokeStyle='#aeb2b0';g.lineWidth=2;for(let i=0;i<=w;i+=w/4){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}},256,256,true),
   carpet:tex((g,w,h)=>{g.fillStyle='#3a3f44';g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=`rgba(255,255,255,${rnd()*.05})`;g.fillRect(rnd()*w,rnd()*h,1,1);}},256,256,true),
   grille:tex((g,w,h)=>{g.fillStyle='#1b2326';g.fillRect(0,0,w,h);g.fillStyle='#2d3a3f';for(let x=0;x<w;x+=6)g.fillRect(x,0,3,h);},128,128,true)
  };
  return TX;
}
const MAT={};
function mats(){
  if(MAT.ready) return MAT; const T=textures();
  const S=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.7,metalness:.05},o));
  Object.assign(MAT,{ready:true,
    wall:S({color:0x98a0a3,roughness:.9}), wallDark:S({color:0x6e777c,roughness:.9}),
    clad:S({map:T.clad,roughness:.55,metalness:.45}), glass:S({color:0x8fb4c8,roughness:.05,metalness:.3,transparent:true,opacity:.28}),
    frame:S({color:0x1a1e21,roughness:.4,metalness:.7}), steel:S({color:0x9aa4a8,roughness:.4,metalness:.7}), steelDark:S({color:0x3b4348,roughness:.45,metalness:.6}),
    cabinet:S({color:0xa2acb1,roughness:.42,metalness:.55}), cabinetLight:S({color:0xd5d9db,roughness:.45,metalness:.25}),
    rackSide:S({color:0x121518,roughness:.45,metalness:.6}), rackFront:S({map:T.rack,roughness:.5,metalness:.4,emissive:0xffffff,emissiveMap:T.rackLed,emissiveIntensity:3.2}), rackBack:S({map:T.rack,roughness:.5,metalness:.4}),
    blade:S({map:T.blade,transparent:true,alphaTest:.3,roughness:.4,metalness:.5,side:THREE.DoubleSide}), guard:S({map:T.guard,transparent:true,alphaTest:.3,roughness:.4,metalness:.7,side:THREE.DoubleSide}),
    coil:S({map:T.coil,roughness:.5,metalness:.6}), grille:S({map:T.grille,roughness:.8,metalness:.3}),
    tray:S({color:0xe8b62c,roughness:.5}), trayGrey:S({color:0x7d878c,roughness:.4,metalness:.7}),
    lightStrip:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xe9f4ff,emissiveIntensity:2.4}),
    smoked:S({color:0x20282d,roughness:.08,metalness:.2,transparent:true,opacity:.35,depthWrite:false}),
    container:S({map:T.container,roughness:.6,metalness:.4}), containerEnd:S({color:0x21352d,roughness:.6,metalness:.4}),
    roof:S({map:T.roof,roughness:.85}), desk:S({color:0xe4e6e5,roughness:.5}), wood:S({color:0x8a6a4d,roughness:.6}), chair:S({color:0x22272b,roughness:.6}),
    screen:new THREE.MeshStandardMaterial({map:T.screen,emissive:0xffffff,emissiveMap:T.screen,emissiveIntensity:1.6,roughness:.3}),
    monitor:new THREE.MeshStandardMaterial({map:T.monitor,emissive:0xffffff,emissiveMap:T.monitor,emissiveIntensity:1.3,roughness:.3}),
    locker:S({color:0x5d6a72,roughness:.5,metalness:.5}), battery:S({color:0x2f3336,roughness:.6}), batteryLi:S({color:0x283642,roughness:.5,metalness:.3}),
    ups:S({color:0x2a3034,roughness:.45,metalness:.55}), white:S({color:0xeef0ef,roughness:.35}), pallet:S({color:0x8a6e46,roughness:.9}),
    hotAisle:new THREE.MeshStandardMaterial({color:0xe5593d,emissive:0x5a1206,emissiveIntensity:0,transparent:true,opacity:.0,depthWrite:false}),
    display:new THREE.MeshStandardMaterial({color:0x0b2a3a,emissive:0x5cbbe8,emissiveIntensity:1.8})
  });
  return MAT;
}
function floorMat(type){ const T=textures(); const S=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.7,metalness:0},o));
  if(type==='hall'){ const t=T.concrete.clone(); t.needsUpdate=true; t.repeat.set(1,1); return S({map:t,roughness:.3,color:0xb9c0c4}); }
  if(['offices','control','meeting','reception'].includes(type)) return S({map:T.carpet,roughness:.95});
  if(['wc','changing','canteen'].includes(type)) return S({map:T.tile,roughness:.35});
  if(type==='mech') return S({color:0x3f5559,roughness:.5});
  if(type==='elec'||type==='battery') return S({color:0x55506a,roughness:.55});
  if(type==='chillers'||type==='gens') return S({color:0x2c3236,roughness:.9});
  return S({color:0x5a6064,roughness:.6});
}

/* ---------- equipment models (origin at floor centre, front faces +z) ---------- */
function makeFanwall(U,spin){
  const M=mats(),g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(U.w,U.h,U.d),[M.cabinet,M.cabinet,M.cabinet,M.cabinet,M.grille,M.coil]); body.position.y=U.h/2+0.12; g.add(body);
  const base=new THREE.Mesh(new THREE.BoxGeometry(U.w,0.12,U.d),M.frame); base.position.y=0.06; g.add(base);
  const cols=Math.max(1,Math.round(U.w/0.95)), rows=Math.max(2,Math.round((U.h-0.3)/0.95));
  const cw=U.w/cols, rh=(U.h-0.2)/rows, r=Math.min(cw,rh)*0.42;
  for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
    const x=-U.w/2+cw*(i+.5), y=0.22+rh*(j+.5);
    const b=new THREE.Mesh(new THREE.CircleGeometry(r,32),M.blade); b.position.set(x,y,U.d/2+0.02); g.add(b); if(spin) spin.push(b);
    const gd=new THREE.Mesh(new THREE.CircleGeometry(r*1.02,32),M.guard); gd.position.set(x,y,U.d/2+0.05); g.add(gd);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.03,0.018,8,40),M.frame); ring.position.set(x,y,U.d/2+0.04); g.add(ring);
  }
  const trim=new THREE.Mesh(new THREE.BoxGeometry(U.w+0.04,0.06,0.08),M.frame); trim.position.set(0,U.h+0.12,U.d/2); g.add(trim);
  g.userData.env=U; return g;
}
function makeCrah(U){
  const M=mats(),g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(U.w,U.h,U.d),M.cabinetLight); body.position.y=U.h/2; g.add(body);
  const n=Math.max(2,Math.round(U.w/0.85));
  for(let i=1;i<n;i++){ const s=new THREE.Mesh(new THREE.BoxGeometry(0.015,U.h-0.12,0.01),M.steelDark); s.position.set(-U.w/2+U.w*i/n,U.h/2,U.d/2+0.006); g.add(s); }
  const top=new THREE.Mesh(new THREE.BoxGeometry(U.w-0.1,0.02,U.d-0.1),M.grille); top.position.y=U.h+0.01; g.add(top);
  const disp=new THREE.Mesh(new THREE.PlaneGeometry(0.22,0.14),M.display); disp.position.set(-U.w/2+U.w/n/2,1.45,U.d/2+0.008); g.add(disp);
  const kick=new THREE.Mesh(new THREE.BoxGeometry(U.w,0.1,U.d),M.frame); kick.position.y=0.05; g.add(kick);
  g.userData.env=U; return g;
}
function makeChiller(CH,spin){
  const M=mats(),g=new THREE.Group(), L=CH.l,W=CH.w,H=CH.h;
  const base=new THREE.Mesh(new THREE.BoxGeometry(W,0.25,L),M.frame); base.position.y=0.125; g.add(base);
  const panelL=Math.min(1.6,L*0.18);
  const panel=new THREE.Mesh(new THREE.BoxGeometry(W,H-0.25,panelL),M.cabinetLight); panel.position.set(0,0.25+(H-0.25)/2,-L/2+panelL/2); g.add(panel);
  const coilL=L-panelL, cz=-L/2+panelL+coilL/2;
  [-1,1].forEach(sd=>{ const c=new THREE.Mesh(new THREE.BoxGeometry(0.06,H-0.5,coilL-0.1),M.coil); c.position.set(sd*(W/2-0.35),0.25+(H-0.5)/2,cz); c.rotation.z=sd*0.28; g.add(c); });
  const frameL=new THREE.Mesh(new THREE.BoxGeometry(W,0.08,coilL),M.cabinetLight); frameL.position.set(0,H-0.04,cz); g.add(frameL);
  const nF=Math.max(1,Math.floor(coilL/2.2)), step=coilL/nF;
  for(let i=0;i<nF;i++){ const z=-L/2+panelL+step*(i+.5);
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.92,0.92,0.35,36,1,true),M.steelDark); sh.position.set(0,H+0.17,z); g.add(sh);
    const b=new THREE.Mesh(new THREE.CircleGeometry(0.88,36),M.blade); b.rotation.x=-Math.PI/2; b.position.set(0,H+0.1,z); g.add(b); if(spin) spin.push(b);
    const gd=new THREE.Mesh(new THREE.CircleGeometry(0.9,36),M.guard); gd.rotation.x=-Math.PI/2; gd.position.set(0,H+0.34,z); g.add(gd); }
  const endL=new THREE.Mesh(new THREE.BoxGeometry(W,H-0.25,0.05),M.cabinetLight); endL.position.set(0,0.25+(H-0.25)/2,L/2-0.025); g.add(endL);
  g.userData.env=CH; return g;
}

/* ---------- scene builder ---------- */
function buildDC(v,s,Rx,opts={}){
  const M=mats(),T=textures(),{P,L,rooms,halls}=Rx;
  const G=new THREE.Group(); const meta={picks:[],hovers:[],spin:[],hot:[],labels:[],obstacles:{},roofMats:[],airFX:null,roofs:[],group:G,rooms};
  const box=(w,h,d,x,y,z,mat,cast=true,room=null,obst=false)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;G.add(m);if(obst&&room){(meta.obstacles[room]=meta.obstacles[room]||[]).push([x-w/2,z-d/2,x+w/2,z+d/2]);}return m;};
  const minX=Math.min(...rooms.map(r=>r.x0))-8, maxX=Math.max(...rooms.map(r=>r.x0+r.w))+8;
  const site=new THREE.Mesh(new THREE.BoxGeometry(maxX-minX,0.12,s.Y+30),new THREE.MeshStandardMaterial({color:0x22282c,roughness:.92}));
  site.position.set((minX+maxX)/2,0.02,s.Y/2); site.receiveShadow=true; G.add(site);
  rooms.forEach(r=>{
    const fm=floorMat(r.type); if(fm.map&&fm.map.repeat){ fm.map=fm.map.clone(); fm.map.needsUpdate=true; fm.map.repeat.set(Math.max(1,r.w/(r.type==='hall'?6:3)),Math.max(1,r.d/(r.type==='hall'?6:3))); }
    const fl=new THREE.Mesh(new THREE.BoxGeometry(Math.max(r.w-0.1,.1),0.12,Math.max(r.d-0.1,.1)),fm);
    fl.position.set(r.x0+r.w/2,0.14,r.z0+r.d/2); fl.receiveShadow=true; fl.userData={room:r.id,kind:'room'}; G.add(fl); meta.picks.push(fl); r._floor=fl;
    if(opts.status&&opts.status(r)==='fail'&&(r.type==='hall'||r.type==='mech')){ fm.emissive=new THREE.Color(0x5a0f05); fm.emissiveIntensity=0.6; meta.hot.push(fm); }
    if(!r.ext){ const h=r.h,t=0.25;
      const onEdge=(val,edge)=>Math.abs(val-edge)<0.01;
      const faceMat=(extr,glazed)=>extr?(glazed?M.glass:M.clad):M.wall;
      const glazedFront=r.z0===0&&['offices','control','reception','meeting','canteen'].includes(r.type);
      const wa=box(r.w,h,t,r.x0+r.w/2,h/2,r.z0,faceMat(onEdge(r.z0,0),glazedFront),true,r.id);
      const wc=box(r.w,h,t,r.x0+r.w/2,h/2,r.z0+r.d,faceMat(onEdge(r.z0+r.d,s.Y),false),true,r.id);
      const wd=box(t,h,r.d,r.x0,h/2,r.z0+r.d/2,r.type==='mech'?M.grille:faceMat(onEdge(r.x0,0),false),true,r.id);
      const wb=box(t,h,r.d,r.x0+r.w,h/2,r.z0+r.d/2,faceMat(onEdge(r.x0+r.w,s.X),false),true,r.id);
      if(glazedFront){ for(let x=r.x0+1.5;x<r.x0+r.w-0.5;x+=1.5) box(0.06,h,0.1,x,h/2,r.z0-0.05,M.frame,false); }
    }
    meta.labels.push({room:r.id,name:r.name,major:r.type!=='mech'&&r.z0>=s.adminD,pos:new THREE.Vector3(r.x0+r.w/2,(r.ext?2.6:r.h)+1.2,r.z0+r.d/2)});
    props(r,s,Rx,G,box,meta);
  });
  meta.labels.push({room:'_admin',name:'Offices + welfare',major:true,adminOnly:true,pos:new THREE.Vector3(s.X/2,5.4,s.adminD/2)});
  // roofs with parapet
  const roofM=M.roof.clone(); roofM.map=M.roof.map.clone(); roofM.map.needsUpdate=true; roofM.map.repeat.set(s.X/8,P.coreD/8); roofM.transparent=true; meta.roofMats.push(roofM);
  const r1=box(s.X+0.3,0.4,P.coreD+0.3,s.X/2,s.Z+0.2,P.zc0+P.coreD/2,roofM); meta.roofs.push(r1);
  const r2=box(s.X+0.3,0.3,s.adminD+s.corr+0.3,s.X/2,4.15,(s.adminD+s.corr)/2,roofM); meta.roofs.push(r2);
  const shadowM=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  box(s.X+0.3,0.4,P.coreD+0.3,s.X/2,s.Z+0.2,P.zc0+P.coreD/2,shadowM).receiveShadow=false;
  box(s.X+0.3,0.3,s.adminD+s.corr+0.3,s.X/2,4.15,(s.adminD+s.corr)/2,shadowM).receiveShadow=false;
  const parM=M.clad.clone(); parM.transparent=true; meta.roofMats.push(parM);
  [[s.X+0.5,0.9,0.3,s.X/2,s.Z+0.85,P.zc0],[s.X+0.5,0.9,0.3,s.X/2,s.Z+0.85,s.Y],[0.3,0.9,P.coreD,0,s.Z+0.85,P.zc0+P.coreD/2],[0.3,0.9,P.coreD,s.X,s.Z+0.85,P.zc0+P.coreD/2]].forEach(a=>meta.roofs.push(box(...a,parM,false)));
  // rooftop AHUs for office
  meta.roofs.push(box(4,1.6,2,L.adminX0+L.adminLen-4,5.1,s.adminD/2,M.cabinet));
  // halls: racks, containment, trays, lights, cooling units
  const white=new THREE.Color(1,1,1), airPaths=[], budget=Math.max(30,Math.floor((opts.air||2400)/Math.max(1,halls.length)));
  halls.forEach(h=>{
    const n=Math.min(h.racks,P.cap), xEnd=h.x0+h.w-END, rmeta=[];
    for(let pod=0;pod<=P.pods;pod++){ const cz=h.z0+pod*PITCH+COLD/2; if(cz>h.z0+h.d-0.5) break; box(Math.max(1,h.w-2),0.04,0.16,h.x0+h.w/2,s.Z-0.35,cz,M.lightStrip,false); }
    if(n>0&&P.per>0&&P.pods>0){
      const im=new THREE.InstancedMesh(new THREE.BoxGeometry(RACK_W*0.97,RACK_H,RACK_D),[M.rackSide,M.rackSide,M.rackSide,M.rackSide,M.rackFront,M.rackBack],n); im.castShadow=true; im.receiveShadow=true;
      const mtx=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(1,1,1),p=new THREE.Vector3(),up=new THREE.Vector3(0,1,0); let k=0;
      const podsUsed=Math.min(P.pods,Math.ceil(n/(2*P.per)));
      for(let pod=0;pod<P.pods&&k<n;pod++){
        const zA=h.z0+COLD+pod*PITCH, hz=zA+RACK_D+HOT/2;
        const rows=[{z:zA+RACK_D/2,rot:Math.PI,ca:zA-COLD/2},{z:zA+RACK_D+HOT+RACK_D/2,rot:0,ca:zA+2*RACK_D+HOT+COLD/2}];
        let used=0;
        rows.forEach((r,ri)=>{ for(let i=0;i<P.per&&k<n;i++){ p.set(xEnd-RACK_W/2-i*RACK_W,RACK_H/2+0.2,r.z); q.setFromAxisAngle(up,r.rot); mtx.compose(p,q,sc); im.setMatrixAt(k,mtx); im.setColorAt(k,white); rmeta[k]={pod:pod+1,row:ri+1,pos:i+1}; k++; used=Math.max(used,i+1);} });
        const len=used*RACK_W, x0=xEnd-len;
        (meta.obstacles[h.id]=meta.obstacles[h.id]||[]).push([x0-0.15,zA,xEnd+0.15,zA+2*RACK_D+HOT]);
        // containment: frame, smoked glass roof, end doors
        box(len,0.04,HOT+2*RACK_D,xEnd-len/2,RACK_H+0.32,hz,M.smoked,false);
        [[zA+0.02],[zA+2*RACK_D+HOT-0.02]].forEach(a=>box(len,0.06,0.06,xEnd-len/2,RACK_H+0.32,a[0],M.frame,false));
        [x0-0.03,xEnd+0.03].forEach(xx=>{ box(0.04,RACK_H+0.12,HOT,xx,(RACK_H+0.12)/2+0.2,hz,M.smoked,false); box(0.06,RACK_H+0.12,0.05,xx,(RACK_H+0.12)/2+0.2,hz-HOT/2,M.frame,false); box(0.06,RACK_H+0.12,0.05,xx,(RACK_H+0.12)/2+0.2,hz+HOT/2,M.frame,false); });
        rows.forEach(r=>{ box(len,0.06,0.3,xEnd-len/2,RACK_H+0.75,r.z,M.tray,false); box(len,0.08,0.45,xEnd-len/2,RACK_H+1.1,r.z,M.trayGrey,false); });
        const per=Math.ceil(budget/podsUsed);
        for(let j=0;j<per;j++){ const rr=rows[j%2]; const xr=xEnd-Math.random()*len, y=0.5+Math.random()*1.5;
          airPaths.push({pts:[[h.gx0,y,rr.ca],[xr,y,rr.ca],[xr,y,hz],[xr,s.Z-0.7,hz],[h.gx0,s.Z-0.7,hz],[h.gx0+0.6,1,hz]],cols:['c','c','h','h','h','c'],sp:1.6+Math.random()*1.2}); }
      }
      im.count=k; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.userData={kind:'rack',hall:h,meta:rmeta}; G.add(im); meta.hovers.push(im);
    }
    // cooling units along the gallery, front facing the hall (-x)
    const U=L.U, pitch=U.w+0.3;
    for(let i=0;i<h.inst;i++){
      const z=h.z0+0.5+pitch*(i+0.5); if(z+U.w/2>h.z0+h.d) { /* shown as overflow */ }
      const unit=s.unitType==='fanwall'?makeFanwall(U,meta.spin):makeCrah(U);
      unit.rotation.y=-Math.PI/2; unit.position.set(h.gx0+0.3+U.d/2,0.2,z);
      const dutyOn=i<h.duty; unit.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; o.userData={kind:'unit',hall:h,idx:i}; if(o.material===M.blade) o.userData.w=dutyOn?10+Math.random()*2:0; } });
      G.add(unit); unit.traverse(o=>{ if(o.isMesh&&o.geometry.type==='BoxGeometry') meta.hovers.push(o); });
      (meta.obstacles['mech'+(h.i+1)]=meta.obstacles['mech'+(h.i+1)]||[]).push([h.gx0+0.3,z-U.w/2,h.gx0+0.3+U.d,z+U.w/2]);
      if(z+U.w/2>h.z0+h.d-0.2) unit.traverse(o=>{ if(o.isMesh&&o.material===M.cabinet){} });
    }
    // chilled water headers in gallery
    const pipeM=new THREE.MeshStandardMaterial({color:0x2f6fb0,roughness:.35,metalness:.6}), pipeR=new THREE.MeshStandardMaterial({color:0xb04a2f,roughness:.35,metalness:.6});
    [[pipeM,s.Z-0.9],[pipeR,s.Z-1.3]].forEach(([pm,y])=>{ const c=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,h.d-0.4,16),pm); c.rotation.x=Math.PI/2; c.position.set(h.gx0+s.mechW-0.5,y,h.z0+h.d/2); c.castShadow=true; G.add(c); });
  });
  meta.airFX=makeFX(airPaths,0.22); if(meta.airFX) G.add(meta.airFX.pts);
  // chillers
  const ch=rooms.find(r=>r.id==='chillers'), CH=L.CH;
  for(let i=0;i<L.chInst;i++){ const c=Math.floor(i/L.chPerCol),rI=i%L.chPerCol; const x=ch.x0+0.6+CH.w/2+c*(CH.w+1.8), z=ch.z0+0.5+CH.l/2+rI*(CH.l+1.5);
    const m=makeChiller(CH,meta.spin); m.position.set(x,0.08,z); const duty=i<L.chDuty;
    m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; o.userData={kind:'chiller',idx:i}; if(o.material===M.blade) o.userData.w=duty?7:0; if(o.geometry.type==='BoxGeometry') meta.hovers.push(o);} });
    G.add(m); (meta.obstacles.chillers=meta.obstacles.chillers||[]).push([x-CH.w/2,z-CH.l/2,x+CH.w/2,z+CH.l/2]); }
  // pipe bridge from chillers to building
  box(3.2,0.3,0.6,s.X+1.5,4.2,P.zc0+P.coreD/2,M.steelDark,false);
  // generators
  const gn=rooms.find(r=>r.id==='gens');
  for(let i=0;i<L.nGen;i++){ const c=Math.floor(i/L.gPer),rI=i%L.gPer; const x=gn.x0+gn.w-1-6.1-c*13.4, z=gn.z0+1.6+rI*3.6;
    const m=box(12.2,2.9,2.44,x,1.55,z,[M.containerEnd,M.containerEnd,M.containerEnd,M.containerEnd,M.container,M.container]); m.userData={kind:'gen',idx:i}; meta.hovers.push(m);
    (meta.obstacles.gens=meta.obstacles.gens||[]).push([x-6.1,z-1.22,x+6.1,z+1.22]);
    const st=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,2.4,14),M.steel); st.position.set(x+4.2,4.2,z); G.add(st); }
  const envI=opts.envI!=null?opts.envI:0.45; G.traverse(o=>{ if(o.material) [].concat(o.material).forEach(m=>{ if(m.isMeshStandardMaterial) m.envMapIntensity=envI; }); });
  const fr={cx:(minX+maxX)/2,cz:s.Y/2,span:Math.max(maxX-minX,s.Y+20),minX,maxX};
  meta.frame=fr;
  return meta;
}

function props(r,s,Rx,G,box,meta){
  const M=mats(),cx=r.x0+r.w/2,cz=r.z0+r.d/2,id=r.id;
  const grid=(n,w,d,h,mat,gx,gz,mg=1,fn)=>{ const cols=Math.max(1,Math.floor((r.w-2*mg+gx)/(w+gx))); let k=0; for(let i=0;i<n;i++){ const c=i%cols,rr=Math.floor(i/cols); const x=r.x0+mg+w/2+c*(w+gx), z=r.z0+mg+d/2+rr*(d+gz); if(z+d/2>r.z0+r.d-0.4) break; box(w,h,d,x,h/2+0.2,z,mat,true,id,h>0.5); if(fn) fn(x,z); k++;} return k; };
  const chair=(x,z)=>{ box(0.5,0.08,0.5,x,0.66,z,M.chair,true); box(0.5,0.5,0.06,x,0.95,z+0.25,M.chair,true); box(0.06,0.45,0.06,x,0.42,z,M.steelDark,false); };
  switch(r.type){
    case 'elec': { const n=Math.min(60,Math.floor(r.w*r.d/9)); grid(n,0.8,0.9,2.1,M.ups,0.05,2.4,1.4,(x,z)=>{ box(0.18,0.12,0.02,x,1.6,z-0.46,M.display,false); }); box(1,2.1,2.4,r.x0+r.w-0.9,1.25,cz,M.cabinetLight,true,id,true); break; }
    case 'battery': if(s.ups==='rotary'){ box(Math.min(8,r.w-2),2.6,2.6,cx,1.5,cz,M.containerEnd,true,id,true); box(1.2,1.2,1.2,cx+Math.min(8,r.w-2)/2-0.6,3.4,cz,M.steelDark,false); }
      else { const n=Math.min(40,Math.floor(r.w*r.d/10)); grid(n,2.4,0.7,1.8,s.ups==='li'?M.batteryLi:M.battery,0.6,1.8,1,(x,z)=>{ for(let k=0;k<4;k++) box(2.3,0.02,0.72,x,0.55+k*0.42,z,M.steelDark,false); }); box(0.8,0.6,0.35,r.x0+r.w-0.6,r.h-0.6,r.z0+r.d-0.4,M.cabinet,false); } break;
    case 'offices': grid(Math.max(1,s.desks),1.6,0.8,0.74,M.desk,0.6,1.5,1.1,(x,z)=>{ box(0.6,0.36,0.03,x,1.16,z-0.2,M.monitor,false); chair(x,z+0.75); }); break;
    case 'control': { const n=Math.max(2,s.ctrl), len=Math.min(r.w-1.5,n*1.4); box(len,0.74,0.9,cx,0.57,r.z0+r.d*0.5,M.desk,true,id,true); for(let i=0;i<n&&i*1.4<len;i++){ const x=cx-len/2+0.7+i*1.4; box(0.6,0.36,0.03,x,1.16,r.z0+r.d*0.5+0.2,M.monitor,false); chair(x,r.z0+r.d*0.5-0.8); }
      box(Math.min(r.w-1,len+1),1.8,0.1,cx,2.1,r.z0+r.d-0.3,M.screen,false); break; }
    case 'meeting': box(Math.min(r.w-2,4),0.74,1.3,cx,0.57,cz,M.wood,true,id,true); for(let i=0;i<4;i++){ chair(cx-1.4+i*0.95,cz-1.05); } box(Math.min(r.w-1.5,2.2),1.2,0.06,cx,1.7,r.z0+r.d-0.25,M.monitor,false); break;
    case 'canteen': grid(Math.max(2,Math.floor(r.w*r.d/10)),1.2,0.8,0.74,M.wood,1.2,1.6,1.2,(x,z)=>{ chair(x-0.3,z+0.7); chair(x+0.3,z+0.7); }); box(Math.min(r.w-1,3.2),0.92,0.7,cx,0.66,r.z0+r.d-0.55,M.white,true,id,true); if(s.cook!=='tea') box(1.2,0.5,0.7,cx,2.4,r.z0+r.d-0.55,M.steel,false); break;
    case 'wc': { const n=Rx.L.wc+1, cw=Math.min(1.8,(r.w-0.6)/n); for(let i=0;i<=n;i++) box(0.04,2,1.9,r.x0+0.3+i*cw,1.2,r.z0+r.d-1.15,M.white,true,id,true); for(let i=0;i<n;i++){ box(0.4,0.4,0.6,r.x0+0.3+cw*(i+.5),0.4,r.z0+r.d-0.5,M.white,false); box(cw-0.1,0.04,0.05,r.x0+0.3+cw*(i+.5),2.1,r.z0+r.d-2.1,M.steelDark,false); } box(Math.min(r.w-1,2.4),0.12,0.5,cx,0.95,r.z0+0.5,M.white,true); break; }
    case 'changing': grid(Math.max(4,Math.min(20,Math.floor(r.w))),0.4,0.5,1.8,M.locker,0.02,3,0.8); box(Math.min(r.w-1.6,3),0.45,0.4,cx,0.42,cz,M.wood,true,id,true); for(let i=0;i<s.showers&&i<6;i++) box(0.9,2,0.04,r.x0+r.w-0.6-i*1.0,1.2,r.z0+r.d-1,M.glass,false); break;
    case 'reception': box(Math.min(r.w-1.5,3.5),1.1,0.8,cx,0.75,r.z0+r.d*0.35,M.wood,true,id,true); box(0.6,0.36,0.03,cx,1.46,r.z0+r.d*0.35+0.2,M.monitor,false); break;
    case 'loading': for(let i=0;i<Math.min(4,Math.floor((r.w-2)/1.6));i++){ box(1.2,0.15,1,r.x0+1.5+i*1.6,0.28,r.z0+1.5,M.pallet,true); box(1.1,0.9,0.9,r.x0+1.5+i*1.6,0.8,r.z0+1.5,M.white,true,id,true); } box(Math.min(3.5,r.w-1),3.2,0.1,cx,1.8,r.z0+0.16,M.steel,false); box(2,0.9,0.7,cx,0.65,r.z0+r.d-0.8,M.steelDark,true,id,true); break;
    case 'oplant': { box(Math.min(r.w-1.2,3.2),1.8,1.4,cx,1.1,r.z0+r.d*0.35,M.cabinet,true,id,true); const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,1.9,24),M.steel); cyl.position.set(r.x0+r.w-1,1.15,r.z0+r.d-1.2); cyl.castShadow=true; G.add(cyl); (meta.obstacles[id]=meta.obstacles[id]||[]).push([r.x0+r.w-1.5,r.z0+r.d-1.7,r.x0+r.w-0.5,r.z0+r.d-0.7]); break; }
    case 'corridor': for(let x=4;x<r.w;x+=8) box(1.2,0.05,0.3,r.x0+x,r.h-0.2,cz,M.lightStrip,false); break;
  }
  if(!r.ext&&r.type!=='hall'&&r.type!=='corridor'){ for(let x=r.x0+2;x<r.x0+r.w-1;x+=4) box(1.2,0.04,0.3,x,r.h-0.15,cz,M.lightStrip,false); }
}

/* ---------- particles ---------- */
let DOT=null;
const CC={c:[0.34,0.72,0.95],h:[1.2,0.36,0.22],y:[1.1,0.8,0.25],g:[0.55,0.58,0.6]};
function makeFX(paths,size){
  if(!paths.length) return null; const N=paths.length;
  paths.forEach(p=>{ p.seg=[];p.L=0; for(let i=0;i<p.pts.length-1;i++){ const a=p.pts[i],b=p.pts[i+1]; const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||0.001; p.seg.push(d); p.L+=d; } p.t=Math.random(); p.cc=p.cols.map(k=>CC[k]); });
  const pos=new Float32Array(N*3),col=new Float32Array(N*3);
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  if(!DOT){ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.35,'rgba(255,255,255,.55)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); DOT=new THREE.CanvasTexture(c); }
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size,map:DOT,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
  pts.frustumCulled=false;
  const fx={paths,pos,col,pts}; stepFX(fx,0,false); return fx;
}
function stepFX(fx,dt,under){
  if(!fx) return; const {paths,pos,col,pts}=fx;
  for(let i=0;i<paths.length;i++){ const p=paths[i]; p.t+=dt*p.sp/p.L; if(p.t>1) p.t-=1; let d=p.t*p.L,j=0; while(j<p.seg.length-1&&d>p.seg[j]){ d-=p.seg[j]; j++; } const u=Math.min(1,d/p.seg[j]); const a=p.pts[j],b=p.pts[j+1],ca=p.cc[j],cb=p.cc[j+1];
    pos[i*3]=a[0]+(b[0]-a[0])*u; pos[i*3+1]=a[1]+(b[1]-a[1])*u+0.2; pos[i*3+2]=a[2]+(b[2]-a[2])*u;
    let rr=ca[0]+(cb[0]-ca[0])*u,g=ca[1]+(cb[1]-ca[1])*u,bb=ca[2]+(cb[2]-ca[2])*u; if(under&&rr>1&&g<0.5){rr=1.6;g=0.25;bb=0.1;} col[i*3]=rr;col[i*3+1]=g;col[i*3+2]=bb; }
  pts.geometry.attributes.position.needsUpdate=true; pts.geometry.attributes.color.needsUpdate=true;
}
function roomFXPaths(r,s){
  const P=[],X0=r.x0,Z0=r.z0,W=r.w,D=r.d,H=r.h,rnd=Math.random;
  const add=(fn,cols,n,sp=1.2)=>{ for(let i=0;i<n;i++) P.push({pts:fn(),cols,sp:sp*(0.7+rnd()*0.6)}); };
  switch(r.type){
    case 'battery': if(s.ups==='rotary'){ add(()=>[[X0+0.5,1.2,Z0+rnd()*D],[X0+W/2,1.4,Z0+D/2],[X0+W-0.5,2.5,Z0+rnd()*D]],['c','h','h'],90,2); break; }
      add(()=>{const x=X0+1+rnd()*(W-2),z=Z0+1+rnd()*(D-2);return [[x,1.9,z],[x,H-0.5,z],[X0+W-0.6,H-0.6,Z0+D-0.4]];},['y','y','y'],160,0.9);
      add(()=>{const z=Z0+0.5+rnd()*(D-1);return [[X0+0.3,0.3,z],[X0+W*0.7,0.3,z]];},['c','c'],60,1.1); break;
    case 'elec': add(()=>{const x=X0+1+rnd()*(W-3),z=Z0+1+rnd()*(D-2);return [[x,2.2,z],[x,H-0.6,z],[X0+W-1,H-0.6,Z0+D/2],[X0+W-1,1.2,Z0+D/2],[X0+W-2,0.4,z]];},['h','h','h','c','c'],160,1.6); break;
    case 'offices': case 'control': case 'meeting': case 'reception': case 'canteen':
      add(()=>{const x=X0+1+rnd()*(W-2),z=Z0+1+rnd()*(D-2);return [[x,H-0.4,z],[x+rnd()-0.5,1.2,z+rnd()-0.5]];},['c','c'],90,0.8);
      add(()=>{const x=X0+1+rnd()*(W-2),z=Z0+1+rnd()*(D-2);return [[x,1.4,z],[X0+W*0.5,H-0.4,Z0+D*0.8]];},['h','h'],60,0.8);
      if(r.type==='canteen'&&s.cook!=='tea') add(()=>{const x=X0+W/2+rnd()-0.5;return [[x,1.2,Z0+D-0.55],[X0+W/2,H-0.3,Z0+D-0.55]];},['h','h'],50,1.4); break;
    case 'wc': case 'changing': add(()=>{const x=X0+0.4+rnd()*(W-0.8),z=Z0+D-1.5+rnd();return [[x,0.6,Z0+0.5],[x,1.4,z],[X0+W/2,H-0.3,z]];},['c','h','h'],100,0.9); break;
    case 'mech': add(()=>{const z=Z0+0.5+rnd()*(D-1);return [[X0+W-0.2,s.Z-0.7,z],[X0+W-0.4,1.4,z],[X0+0.6,1.0,z],[X0-2,1.0,z]];},['h','h','c','c'],220,2); break;
    case 'chillers': add(()=>{const x=X0+1+rnd()*(W-2),z=Z0+1+rnd()*(D-2);return [[x,2.8,z],[x+rnd()*2-1,10,z+rnd()*2-1]];},['h','h'],200,2.4); break;
    case 'gens': add(()=>{const z=Z0+1+rnd()*(D-2);return [[X0+W+2,1.5,z],[X0+W-1,1.5,z],[X0+1,1.5,z],[X0-3,2,z]];},['c','c','h','h'],160,2.5); break;
    case 'oplant': add(()=>{const z=Z0+D*0.35;return [[X0+0.2,1.2,z+rnd()-0.5],[X0+W/2,1.2,z],[X0+W/2,3.5,z],[X0+W+1.5,3.5,z]];},['c','c','c','c'],70,1.2); break;
  }
  return P;
}

/* =========================================================
   3D: VIEWER
   ========================================================= */
const FINAL={uniforms:{tDiffuse:{value:null},exposure:{value:1.0},time:{value:0},vig:{value:.32},grain:{value:.03}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;uniform float exposure,time,vig,grain;varying vec2 vUv;'+
 'vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}'+
 'vec3 toS(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}'+
 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}'+
 'void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*exposure;c=toS(aces(c));vec2 d=vUv-0.5;c*=1.0-vig*dot(d,d)*1.6;c+=(h(vUv*1000.0)-0.5)*grain;gl_FragColor=vec4(c,1.0);}'};
const viewers=[];
class Viewer{
  constructor(canvas,{post=true,alpha=false,bg=0x06080a,env=1}={}){
    this.canvas=canvas; this.host=canvas.parentElement;
    const small=Math.min(window.innerWidth,window.innerHeight)<700;
    const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha,powerPreference:'high-performance'});
    this.usePost=post&&!small&&r.capabilities.isWebGL2&&!!THREE.EffectComposer&&!!THREE.UnrealBloomPass;
    r.setPixelRatio(Math.min(window.devicePixelRatio,this.usePost?1.5:2));
    r.outputEncoding=THREE.sRGBEncoding; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
    r.toneMapping=this.usePost?THREE.NoToneMapping:THREE.ACESFilmicToneMapping; r.toneMappingExposure=1;
    if(alpha) r.setClearColor(0x000000,0);
    this.r=r; this.scene=new THREE.Scene(); if(!alpha) this.scene.background=new THREE.Color(bg);
    const pm=new THREE.PMREMGenerator(r); this.scene.environment=pm.fromScene(new THREE.RoomEnvironment(),0.04).texture; pm.dispose();
    this.persp=new THREE.PerspectiveCamera(40,1,0.1,4000); this.ortho=new THREE.OrthographicCamera(-10,10,10,-10,0.05,500); this.cam=this.persp;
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
  resize(){ const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight); this.w=w;this.h=h; this.r.setSize(w,h,false); this.persp.aspect=w/h; this.persp.updateProjectionMatrix(); if(this.composer) this.composer.setSize(w,h); if(this.onResize) this.onResize(); }
  render(t){ if(this.composer){ this.rp.camera=this.cam; this.fin.uniforms.time.value=t%10; this.composer.render(); } else this.r.render(this.scene,this.cam); }
}
let last=performance.now();
function loop(now){ requestAnimationFrame(loop); const dt=Math.min(0.05,(now-last)/1000); last=now; for(const v of viewers){ if(!v.visible) continue; if(v.tick) v.tick(dt,now); v.render(now/1000); } }

/* ---------- tool viewer ---------- */
let tool=null;
function initTool(){
  const vp=$('vp'); const canvas=document.createElement('canvas'); vp.insertBefore(canvas,vp.firstChild);
  const v=new Viewer(canvas,{post:true}); tool=v;
  const sc=v.scene; sc.fog=new THREE.Fog(0x06080a,400,1400);
  sc.add(new THREE.HemisphereLight(0xc4d8e6,0x1c1814,0.35));
  const sun=new THREE.DirectionalLight(0xfff0dc,1.9); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0003; sun.shadow.normalBias=0.02; sc.add(sun); sc.add(sun.target); v.sun=sun;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.MeshStandardMaterial({color:0x0f1316,roughness:.95})); ground.rotation.x=-Math.PI/2; ground.position.y=-0.05; ground.receiveShadow=true; sc.add(ground);
  const ctl=new THREE.OrbitControls(v.persp,canvas); ctl.enableDamping=true; ctl.maxPolarAngle=Math.PI*0.495; ctl.minDistance=0.6; ctl.maxDistance=1200; v.ctl=ctl;
  Object.assign(v,{mode:'site',room:null,roof:false,air:true,lbl:true,top:false,tween:null,build:null,meta:null,fx:null,labels:[],hover:null,walk:{keys:{},yaw:0,pitch:0,joy:null}});
  const ray=new THREE.Raycaster(),m=new THREE.Vector2(); let down=null,pend=null;
  const pick=(e,list)=>{ const rc=canvas.getBoundingClientRect(); m.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1); ray.setFromCamera(m,v.cam); return ray.intersectObjects(list,false)[0]; };
  canvas.addEventListener('pointerdown',e=>{ down={x:e.clientX,y:e.clientY,yaw:v.walk.yaw,pitch:v.walk.pitch,id:e.pointerId}; hideTip(); if(v.mode==='walk') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove',e=>{
    if(down&&v.mode==='walk'&&e.pointerId===down.id){ v.walk.yaw=down.yaw-(e.clientX-down.x)*0.005; v.walk.pitch=clamp(down.pitch-(e.clientY-down.y)*0.004,-1.2,1.2); return; }
    if(!down&&e.pointerType==='mouse') pend=e; });
  canvas.addEventListener('pointerup',e=>{ if(!down) return; const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y)>6; down=null; if(moved||v.mode==='walk') return; const hit=pick(e,v.meta?v.meta.picks:[]); if(hit){ const r=R.rooms.find(x=>x.id===hit.object.userData.room); if(r&&(!v.room||v.room.id!==r.id)) enterRoom(r); } });
  canvas.addEventListener('pointerleave',()=>{pend=null;hideTip();});
  vp.addEventListener('keydown',e=>{ if(v.mode!=='walk') return; const k=e.key.toLowerCase(); if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){ v.walk.keys[k]=true; e.preventDefault(); } if(k==='escape') setMode('orbit'); });
  vp.addEventListener('keyup',e=>{ v.walk.keys[e.key.toLowerCase()]=false; });
  vp.addEventListener('blur',()=>{ v.walk.keys={}; });
  // joystick
  const joy=$('joy'),knob=joy.firstElementChild;
  joy.addEventListener('pointerdown',e=>{ joy.setPointerCapture(e.pointerId); v.walk.joy={x:0,y:0}; e.stopPropagation(); });
  joy.addEventListener('pointermove',e=>{ if(!v.walk.joy) return; const rc=joy.getBoundingClientRect(); let x=(e.clientX-rc.left-rc.width/2)/(rc.width/2), y=(e.clientY-rc.top-rc.height/2)/(rc.height/2); const l=Math.hypot(x,y); if(l>1){x/=l;y/=l;} v.walk.joy={x,y}; knob.style.transform=`translate(${x*32}px,${y*32}px)`; });
  const endJoy=()=>{ v.walk.joy=null; knob.style.transform=''; }; joy.addEventListener('pointerup',endJoy); joy.addEventListener('pointercancel',endJoy);
  v.tick=(dt,now)=>{
    if(v.tween) stepTween(now);
    if(v.build){ const k=Math.min(1,(now-v.build.t0)/1100),e=1-Math.pow(1-k,3); v.meta.group.scale.y=0.02+0.98*e; if(k>=1){v.meta.group.scale.y=1;v.build=null;} }
    if(v.mode==='walk') stepWalk(dt); else if(v.mode==='site'||v.mode==='orbit') ctl.update();
    if(pend&&v.meta){ const e=pend; pend=null; showTip(pick(e,v.meta.hovers.concat(v.meta.picks)),e); }
    if(v.meta&&!REDUCE){ const under=R&&R.L.short.length>0; if(v.air) stepFX(v.meta.airFX,dt,under); stepFX(v.fx,dt,false); for(const b of v.meta.spin) b.rotation.z+=dt*(b.userData.w||0); }
    if(v.meta&&v.meta.hot.length){ const k=0.5+0.5*Math.sin(now/380); for(const mm of v.meta.hot) mm.emissiveIntensity=0.3+1.2*k; }
    placeLabels(); if(v.mode==='plan'||v.mode==='elev') drawDims();
  };
  $('vp-msg').hidden=true;
}
function buildTool(animate){
  const v=tool; if(!v) return;
  if(v.meta){ v.scene.remove(v.meta.group); v.meta.group.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  v.labels.forEach(l=>l.el.remove()); v.labels=[]; v.fx=null; v.hover=null;
  const meta=buildDC(v,cur,R,{status:roomStatus,air:2400}); v.meta=meta; v.scene.add(meta.group);
  meta.roofs.forEach(o=>o.visible=v.roof);
  if(meta.airFX) meta.airFX.pts.visible=v.air;
  meta.labels.forEach(l=>{ const el=document.createElement('div'); el.className='lbl'; el.textContent=l.name; $('vp').appendChild(el); v.labels.push(Object.assign({el},l)); });
  const {cx,cz,span}=meta.frame; const sun=v.sun; sun.position.set(cx-span*0.55,span*1.0,cz-span*0.8); sun.target.position.set(cx,0,cz);
  const sc=sun.shadow.camera; sc.left=-span*0.8;sc.right=span*0.8;sc.top=span*0.8;sc.bottom=-span*0.8;sc.near=1;sc.far=span*4;sc.updateProjectionMatrix();
  if(v.room){ const r=R.rooms.find(x=>x.id===v.room.id); if(r){ v.room=r; setRoomFX(r); setMode(v.mode==='elev'?v.elev:(v.mode==='site'?'orbit':v.mode),true); } else exitRoom(true); }
  else if(!v.framed||animate) overview(!v.framed);
  v.framed=true;
  if(animate&&!REDUCE){ meta.group.scale.y=0.02; v.build={t0:performance.now()}; }
  markLabels();
}
function setRoomFX(r){ const v=tool; if(v.fx){ v.meta.group.remove(v.fx.pts); v.fx.pts.geometry.dispose(); v.fx=null; } if(!r) return; const P=roomFXPaths(r,cur); if(!P.length) return; v.fx=makeFX(P,r.type==='chillers'||r.type==='gens'?0.45:0.16); v.meta.group.add(v.fx.pts); }
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
function flyTo(pos,target,ms=1100){ const v=tool; v.cam=v.persp; if(REDUCE){ v.persp.position.copy(pos); v.ctl.target.copy(target); v.persp.lookAt(target); return; } v.tween={t0:performance.now(),ms,p0:v.persp.position.clone(),a0:v.ctl.target.clone(),p1:pos,a1:target}; }
function stepTween(now){ const v=tool,tw=v.tween,k=Math.min(1,(now-tw.t0)/tw.ms),e=ease(k); v.persp.position.lerpVectors(tw.p0,tw.p1,e); v.ctl.target.lerpVectors(tw.a0,tw.a1,e); v.persp.lookAt(v.ctl.target); if(k>=1){ v.tween=null; if(tw.done) tw.done(); } }
function setRoofs(on){ const v=tool; v.roof=on; if(v.meta) v.meta.roofs.forEach(o=>o.visible=on); $('v-roof').setAttribute('aria-pressed',on); }
function overview(instant){ const v=tool,{cx,cz,span}=v.meta.frame; const p=new THREE.Vector3(cx+span*0.5,span*0.42,cz+span*0.64),t=new THREE.Vector3(cx,0,cz); v.top=false; if(instant){ v.persp.position.copy(p); v.ctl.target.copy(t); v.persp.lookAt(t);} else flyTo(p,t); setSeg(); }
function planSite(){ const v=tool,{cx,cz,span}=v.meta.frame; v.top=true; flyTo(new THREE.Vector3(cx,span*1.2,cz+0.01),new THREE.Vector3(cx,0,cz)); setSeg(); }
function setSeg(){ $('v-top').setAttribute('aria-pressed',tool.top); $('v-3d').setAttribute('aria-pressed',!tool.top); }
function interiorView(r){ const c=new THREE.Vector3(r.x0+r.w/2,1.0,r.z0+r.d/2);
  if(r.ext){ const d=Math.max(r.w,r.d); return [new THREE.Vector3(c.x+r.w*0.9+10,7+d*0.12,c.z+d*0.55),c]; }
  if(Math.min(r.w,r.d)<7){ const alongZ=r.d>=r.w; return alongZ?[new THREE.Vector3(r.x0+r.w*0.55,Math.min(r.h-0.4,2.4),r.z0+0.6),new THREE.Vector3(r.x0+r.w*0.45,1.3,r.z0+r.d*0.7)]:[new THREE.Vector3(r.x0+0.6,Math.min(r.h-0.4,2.4),r.z0+r.d*0.55),new THREE.Vector3(r.x0+r.w*0.7,1.3,r.z0+r.d*0.45)]; }
  const y=Math.min(r.h-0.35,r.type==='hall'?Math.max(2.2,Math.min(r.h-0.5,4.6)):2.3);
  return [new THREE.Vector3(r.x0+Math.min(1.2,r.w*0.15),y,r.z0+Math.min(1.2,r.d*0.15)),new THREE.Vector3(r.x0+r.w*0.6,1.0,r.z0+r.d*0.6)]; }
function enterRoom(r){
  const v=tool; if(!v||!r) return; v.room=r; sel=r.id; renderInspector(); markLabels(); setRoomFX(r);
  $('goto').value=r.id; setRoofs(false); setMode('orbit');
}
function exitRoom(instant){ const v=tool; v.room=null; setRoomFX(null); v.mode='site'; v.cam=v.persp; v.ctl.enabled=true; $('hud').hidden=true; $('dims').hidden=true; $('walkhelp').hidden=true; $('joy').hidden=true; $('vp').classList.remove('walking'); $('goto').value='overview'; $('legend').hidden=false; overview(instant); }
function setMode(m,keep){
  const v=tool,r=v.room; if(!r) return;
  document.querySelectorAll('#hud button[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m||(m==='elev'&&b.dataset.m===v.elev)));
  $('hud').hidden=false; $('hud-name').textContent=r.name; $('legend').hidden=true;
  $('dims').hidden=!(m==='plan'||['A','B','C','D'].includes(m)); $('walkhelp').hidden=m!=='walk';
  const touch=matchMedia('(pointer: coarse)').matches; $('joy').hidden=!(m==='walk'&&touch); $('walkhelp').textContent=touch?'Use the stick to walk · drag to look':'W A S D or arrows to walk · drag to look · Shift to run';
  $('vp').classList.toggle('walking',m==='walk');
  v.ctl.enabled=(m==='orbit');
  if(m==='orbit'){ v.mode='orbit'; v.cam=v.persp; v.persp.fov=40; v.persp.updateProjectionMatrix(); if(!keep){ const [p,t]=interiorView(r); flyTo(p,t); } }
  else if(m==='walk'){ v.mode='walk'; v.cam=v.persp; v.tween=null; v.persp.fov=68; v.persp.updateProjectionMatrix();
    const start=walkStart(r); v.persp.position.set(start.x,1.65,start.z); v.walk.yaw=start.yaw; v.walk.pitch=-0.05; $('vp').focus({preventScroll:true}); }
  else if(m==='plan'){ v.mode='plan'; setOrtho(r,'plan'); }
  else { v.mode='elev'; v.elev=m; setOrtho(r,m); document.querySelectorAll('#hud button[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m)); }
}
function walkStart(r){ const obs=(tool.meta.obstacles[r.id]||[]); const free=(x,z)=>!obs.some(b=>x>b[0]-0.35&&x<b[2]+0.35&&z>b[1]-0.35&&z<b[3]+0.35);
  const cands=[[r.x0+r.w/2,r.z0+0.8],[r.x0+0.9,r.z0+r.d/2],[r.x0+r.w/2,r.z0+r.d-0.8],[r.x0+r.w-0.9,r.z0+r.d/2],[r.x0+0.9,r.z0+0.9]];
  if(r.type==='hall'){ const zc=r.z0+COLD+PITCH-COLD/2; cands.unshift([r.x0+r.w-0.8,Math.min(zc,r.z0+r.d-0.8)]); }
  const c=cands.find(p=>free(p[0],p[1]))||cands[0]; const dx=r.x0+r.w/2-c[0],dz=r.z0+r.d/2-c[1];
  let yaw=Math.atan2(-dx,-dz); if(r.type==='hall') yaw=Math.PI/2; return {x:c[0],z:c[1],yaw}; }
function stepWalk(dt){
  const v=tool,r=v.room,k=v.walk.keys,cam=v.persp; let f=0,s=0;
  if(k.w||k.arrowup) f+=1; if(k.s||k.arrowdown) f-=1; if(k.a) s-=1; if(k.d) s+=1; if(k.arrowleft) v.walk.yaw+=dt*1.6; if(k.arrowright) v.walk.yaw-=dt*1.6;
  if(v.walk.joy){ f+=-v.walk.joy.y; s+=v.walk.joy.x; }
  const sp=(k.shift?3.2:1.7)*dt; const sy=Math.sin(v.walk.yaw),cy=Math.cos(v.walk.yaw);
  const dx=(-sy*f+cy*s)*sp, dz=(-cy*f-sy*s)*sp;
  const obs=v.meta.obstacles[r.id]||[], m=0.35;
  const minX=r.x0+m,maxX=r.x0+r.w-m,minZ=r.z0+m,maxZ=r.z0+r.d-m;
  const blocked=(x,z)=>obs.some(b=>x>b[0]-0.25&&x<b[2]+0.25&&z>b[1]-0.25&&z<b[3]+0.25);
  let nx=clamp(cam.position.x+dx,minX,maxX), nz=cam.position.z;
  if(!blocked(nx,nz)) cam.position.x=nx; nz=clamp(cam.position.z+dz,minZ,maxZ); if(!blocked(cam.position.x,nz)) cam.position.z=nz;
  cam.position.y=r.ext?1.65:Math.min(1.65,r.h-0.3);
  const dir=new THREE.Vector3(-Math.sin(v.walk.yaw)*Math.cos(v.walk.pitch),Math.sin(v.walk.pitch),-Math.cos(v.walk.yaw)*Math.cos(v.walk.pitch));
  cam.lookAt(cam.position.clone().add(dir));
}
const ELEV={A:{n:'A',wall:'front wall',look:[0,0,-1]},B:{n:'B',wall:'right wall',look:[1,0,0]},C:{n:'C',wall:'back wall',look:[0,0,1]},D:{n:'D',wall:'left wall',look:[-1,0,0]}};
function setOrtho(r,which){
  const v=tool,o=v.ortho,asp=v.w/v.h; v.tween=null;
  const cx=r.x0+r.w/2,cz=r.z0+r.d/2,H=r.ext?4:r.h; let halfW,halfH,len;
  if(which==='plan'){ len=[r.w,r.d]; halfW=Math.max(r.w/2+1.2,(r.d/2+1.2)*asp); halfH=halfW/asp;
    o.position.set(cx,r.type==='hall'||r.type==='mech'?2.75:(r.ext?40:3.2),cz); o.up.set(0,0,-1); o.lookAt(cx,0,cz); o.near=0.02; o.far=60; }
  else { const e=ELEV[which], alongX=which==='A'||which==='C'; len=alongX?r.w:r.d; const depth=alongX?r.d:r.w;
    halfW=Math.max(len/2+1.2,(H/2+1.0)*asp); halfH=halfW/asp;
    const px=which==='B'?r.x0+0.3:which==='D'?r.x0+r.w-0.3:cx, pz=which==='A'?r.z0+r.d-0.3:which==='C'?r.z0+0.3:cz;
    o.up.set(0,1,0); o.position.set(px,H/2,pz); o.lookAt(px+e.look[0],H/2,pz+e.look[2]); o.near=0.02; o.far=depth-0.3+0.45; if(r.ext) o.far=depth+2; }
  o.left=-halfW;o.right=halfW;o.top=halfH;o.bottom=-halfH; o.updateProjectionMatrix(); v.cam=o; v.orthoInfo={which,r,len,H};
}
function drawDims(){
  const v=tool,info=v.orthoInfo; if(!info) return; const {which,r,H}=info; const cam=v.ortho,w=v.w,h=v.h;
  const P=(x,y,z)=>{ const p=new THREE.Vector3(x,y,z).project(cam); return [(p.x+1)/2*w,(1-p.y)/2*h]; };
  let html='';
  const line=(a,b,txt,off)=>{ const [x1,y1]=a,[x2,y2]=b; const horiz=Math.abs(y1-y2)<1; const L=Math.min(x1,x2),T=Math.min(y1,y2);
    html+=horiz?`<div class="dl" style="left:${L}px;top:${T+off}px;width:${Math.abs(x2-x1)}px;border-top-width:1px"></div><div class="dl" style="left:${L}px;top:${T+off-5}px;height:10px;border-left-width:1px"></div><div class="dl" style="left:${L+Math.abs(x2-x1)}px;top:${T+off-5}px;height:10px;border-left-width:1px"></div><div class="dt" style="left:${(x1+x2)/2}px;top:${T+off}px">${txt}</div>`
    :`<div class="dl" style="left:${L+off}px;top:${T}px;height:${Math.abs(y2-y1)}px;border-left-width:1px"></div><div class="dl" style="left:${L+off-5}px;top:${T}px;width:10px;border-top-width:1px"></div><div class="dl" style="left:${L+off-5}px;top:${T+Math.abs(y2-y1)}px;width:10px;border-top-width:1px"></div><div class="dt" style="left:${L+off}px;top:${(y1+y2)/2}px">${txt}</div>`; };
  if(which==='plan'){ const a=P(r.x0,0,r.z0+r.d),b=P(r.x0+r.w,0,r.z0+r.d),c=P(r.x0,0,r.z0),d=P(r.x0,0,r.z0+r.d);
    line(a,b,fmt(r.w,2)+' m',22); line(c,d,fmt(r.d,2)+' m',-22); html+=`<div class="ttl">Plan · ${esc(r.name)} · ${fmt(r.w*r.d)} m²</div>`; }
  else { const e=ELEV[which], alongX=which==='A'||which==='C'; const y0=0,y1=H;
    let a,b; if(which==='A'){a=P(r.x0,0,r.z0);b=P(r.x0+r.w,0,r.z0);} else if(which==='C'){a=P(r.x0+r.w,0,r.z0+r.d);b=P(r.x0,0,r.z0+r.d);} else if(which==='B'){a=P(r.x0+r.w,0,r.z0);b=P(r.x0+r.w,0,r.z0+r.d);} else {a=P(r.x0,0,r.z0+r.d);b=P(r.x0,0,r.z0);}
    const lx=Math.min(a[0],b[0]); const ta=[lx,P(0,y1,0)[1]]; const top=alongX?P(r.x0,y1,which==='A'?r.z0:r.z0+r.d):P(which==='B'?r.x0+r.w:r.x0,y1,r.z0);
    line([Math.min(a[0],b[0]),a[1]],[Math.max(a[0],b[0]),a[1]],fmt(alongX?r.w:r.d,2)+' m',24);
    line([lx,top[1]],[lx,a[1]],fmt(H,2)+' m',-26);
    html+=`<div class="ttl">Elevation ${e.n} · ${e.wall} · ${esc(r.name)}</div>`; }
  $('dims').innerHTML=html;
}
function placeLabels(){
  const v=tool; if(!v||!v.labels.length) return; const w=v.w,h=v.h; const show=v.mode==='site'&&v.lbl&&!v.build;
  const placed=[], order=v.labels.slice().sort((a,b)=>(b.room===sel)-(a.room===sel)); const p=new THREE.Vector3();
  for(const l of order){ if(!show||!(l.major||v.top||l.room===sel)||(l.adminOnly&&v.top)){l.el.hidden=true;continue;}
    p.copy(l.pos).project(v.cam); let vis=p.z<1&&Math.abs(p.x)<1.05&&Math.abs(p.y)<1.05;
    if(vis){ const x=(p.x+1)/2*w,y=(1-p.y)/2*h, lw=l.el.offsetWidth||l.name.length*7+16, rr=[x-lw/2,y-11,x+lw/2,y+11];
      if(placed.some(q=>rr[0]<q[2]&&rr[2]>q[0]&&rr[1]<q[3]&&rr[3]>q[1])) vis=false; else { placed.push(rr); l.el.style.left=x+'px'; l.el.style.top=y+'px'; } }
    l.el.hidden=!vis; }
}
function markLabels(){ if(!tool) return; tool.labels.forEach(l=>{ l.el.classList.toggle('sel',l.room===sel); const r=R.rooms.find(x=>x.id===l.room); l.el.classList.toggle('bad',!!r&&roomStatus(r)==='fail'); }); }
function tipHTML(title,rows,note,bad){ return `<h4>${esc(title)}</h4><dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>${note?`<div class="note${bad?' bad':''}">${esc(note)}</div>`:''}`; }
function clearHover(){ const hv=tool&&tool.hover; if(hv&&hv.obj.isInstancedMesh){ hv.obj.setColorAt(hv.id,new THREE.Color(1,1,1)); hv.obj.instanceColor.needsUpdate=true; } if(tool) tool.hover=null; }
function showTip(hit,e){
  const tip=$('tip'),s=cur,L=R.L,v=tool;
  if(v.hover&&(!hit||hit.object!==v.hover.obj||hit.instanceId!==v.hover.id)) clearHover();
  if(!hit){ hideTip(); return; }
  const o=hit.object,u=o.userData; let html='';
  if(u.kind==='rack'&&hit.instanceId!=null){ const m=u.meta[hit.instanceId],h=u.hall; if(!m){hideTip();return;}
    o.setColorAt(hit.instanceId,new THREE.Color(0.6,0.9,1.4)); o.instanceColor.needsUpdate=true; v.hover={obj:o,id:hit.instanceId};
    const short=h.cap<h.Q;
    html=tipHTML(`Rack ${h.i+1}-${m.pod}${m.row===1?'A':'B'}-${String(m.pos).padStart(2,'0')}`,[['Hall',h.name],['IT load',fmt(s.kwRack,1)+' kW'],['Cooling air',fmt(L.perRackLs)+' l/s'],['Air in (cold aisle)',fmt(s.tSup,1)+' °C'],['Air out (hot aisle)',fmt(s.tSup+s.dT,1)+' °C'],['Share of hall IT',fmt(100/h.racks,2)+'%']],short?`Hall cooling is ${fmt(h.Q-h.cap)} kW short: inlet air will rise above ${fmt(s.tSup,1)} °C.`:(s.kwRack>25?'Above 25 kW per rack: consider liquid cooling.':`Hall cooling OK with ${s.red}.`),short||s.kwRack>25);
  } else if(u.kind==='unit'){ const h=u.hall,duty=u.idx<h.duty,p=pickFor(s.unitType,s.unitCap);
    html=tipHTML(`${s.unitType==='fanwall'?'Fan wall':'CRAH unit'} ${u.idx+1} of ${h.inst}`,[['Model',p?`${p.mf} ${p.nm}`:'Generic'],['Hall',h.name],['Role',duty?'Duty':'Spare (standby)'],['Capacity',fmt(s.unitCap)+' kW'],['Air when running',fmt(h.V/h.duty,1)+' m³/s'],['Chilled water',fmt(h.chw/h.duty,1)+' l/s'],['Approx. envelope',`${fmt(L.U.w,1)} × ${fmt(L.U.d,1)} × ${fmt(L.U.h,1)} m`]],duty?'Fans turn while on duty.':'Starts if a duty unit fails.');
  } else if(u.kind==='chiller'){ const duty=u.idx<L.chDuty,p=pickFor('chiller',L.chEach);
    html=tipHTML(`Chiller ${u.idx+1} of ${L.chInst}`,[['Model',p?`${p.mf} ${p.nm}`:'Generic'],['Role',duty?'Duty':'Spare (standby)'],['Duty',fmt(L.chEach)+' kW'],['Flow / return',`${fmt(s.chwF,1)} / ${fmt(s.chwR,1)} °C`],['Approx. envelope',`${fmt(L.CH.l,1)} × ${fmt(L.CH.w,1)} × ${fmt(L.CH.h,1)} m`]],'Use a refrigerant with GWP below 750 (F-gas Regulation, from 2027).');
  } else if(u.kind==='gen'){ html=tipHTML(`Generator ${u.idx+1} of ${L.nGen}`,[['Type','Containerised diesel'],['Count','Illustrative']],'Numbers and ratings come from the electrical design.');
  } else if(u.kind==='room'){ const r=R.rooms.find(x=>x.id===u.room); if(!r){hideTip();return;} const cs=roomChecks(r),f=cs.filter(c=>c.status==='fail').length,w=cs.filter(c=>c.status==='warn').length;
    html=tipHTML(r.name,r.ext?[['Location','Outside']]:[['Area',fmt(r.area)+' m²'],['Checks',String(cs.length)]],(v.room&&v.room.id===r.id)?(f?`${f} failing check${f>1?'s':''}.`:'You are in this room.'):(f?`${f} failing. Click to go inside.`:w?`${w} to check. Click to go inside.`:'Click to go inside.'),f>0); }
  else { hideTip(); return; }
  tip.innerHTML=html; const rc=$('vp').getBoundingClientRect(); tip.classList.add('on');
  let x=e.clientX-rc.left+14,y=e.clientY-rc.top+14; const tw=tip.offsetWidth,th=tip.offsetHeight;
  if(x+tw>rc.width-8) x=e.clientX-rc.left-tw-14; if(y+th>rc.height-8) y=e.clientY-rc.top-th-14;
  tip.style.left=Math.max(6,x)+'px'; tip.style.top=Math.max(6,y)+'px';
  v.canvas.style.cursor=u.kind==='room'?'pointer':'crosshair';
}
function hideTip(){ $('tip').classList.remove('on'); clearHover(); if(tool) tool.canvas.style.cursor=''; }

/* ---------- hero viewer ---------- */
let hero=null;
function initHero(){
  const canvas=$('hero-c'); const v=new Viewer(canvas,{post:true,bg:0x05070a}); hero=v;
  const sc=v.scene;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(2500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 p;void main(){float h=clamp(p.y,-0.1,1.0);vec3 top=vec3(0.015,0.03,0.06);vec3 mid=vec3(0.07,0.1,0.16);vec3 hor=vec3(0.55,0.32,0.2);vec3 c=mix(hor,mid,smoothstep(0.0,0.18,h));c=mix(c,top,smoothstep(0.18,0.7,h));gl_FragColor=vec4(c,1.0);}'}));
  sc.add(sky); sc.fog=new THREE.Fog(0x2a2530,260,1100); sc.environmentIntensity=0.4;
  sc.add(new THREE.HemisphereLight(0x6f86a8,0x1a120c,0.45));
  const sun=new THREE.DirectionalLight(0xffb27a,1.6); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0003; sc.add(sun); sc.add(sun.target); v.sun=sun;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.MeshStandardMaterial({color:0x1d2a1c,roughness:1})); ground.rotation.x=-Math.PI/2; ground.position.y=-0.06; ground.receiveShadow=true; sc.add(ground);
  const ex=Object.assign({},EXAMPLE); const Rx=calc(ex);
  const meta=buildDC(v,ex,Rx,{air:3000,envI:0.3}); sc.add(meta.group); v.meta=meta;
  // road and car park lights
  const road=new THREE.Mesh(new THREE.PlaneGeometry(900,10),new THREE.MeshStandardMaterial({color:0x14171a,roughness:.35,metalness:.1})); road.rotation.x=-Math.PI/2; road.position.set(ex.X/2,0.03,-22); road.receiveShadow=true; sc.add(road);
  for(let i=-4;i<9;i++){ const x=i*14; const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.1,7,8),mats().steelDark); pole.position.set(x,3.5,-15); sc.add(pole); const lamp=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.15,0.3),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffc98a,emissiveIntensity:6})); lamp.position.set(x,7,-15.4); sc.add(lamp); }
  // warm office glow
  const glow=new THREE.PointLight(0xffc48a,2.2,40,2); glow.position.set(ex.X/2,2.5,4); sc.add(glow);
  const {cx,cz,span}=meta.frame; sun.position.set(cx+span*1.2,span*0.25,cz-span*0.9); sun.target.position.set(cx,0,cz);
  const s2=sun.shadow.camera; s2.left=-span;s2.right=span;s2.top=span;s2.bottom=-span;s2.far=span*5;s2.updateProjectionMatrix();
  const h=Rx.halls[0]; const aisleZ=h.z0+COLD+PITCH-COLD/2;
  const K=[
    {p:[cx+span*0.46,span*0.2,cz+span*0.66],t:[cx,3,cz-4]},
    {p:[cx-span*0.1,span*0.34,cz+span*0.3],t:[h.x0+h.w/2,0,h.z0+h.d/2]},
    {p:[h.x0+h.w*0.55,ex.Z+14,h.z0+h.d*0.5+6],t:[h.x0+h.w/2,0,h.z0+h.d/2]},
    {p:[h.gx0-1.2,ex.Z-2.4,aisleZ+1.2],t:[h.x0+h.w*0.4,1.4,aisleZ]},
    {p:[h.gx0-1.0,1.7,aisleZ],t:[h.x0+2,1.5,aisleZ]}
  ].map(k=>({p:new THREE.Vector3(...k.p),t:new THREE.Vector3(...k.t)}));
  v.K=K; v.prog=0; v.target=0; v.hall=h;
  const tmpP=new THREE.Vector3(),tmpT=new THREE.Vector3();
  v.tick=(dt,now)=>{
    v.prog+=(v.target-v.prog)*Math.min(1,dt*4);
    const q=clamp(v.prog,0,1)*(K.length-1), i=Math.min(K.length-2,Math.floor(q)), f=q-i, e=f*f*(3-2*f);
    tmpP.lerpVectors(K[i].p,K[i+1].p,e); tmpT.lerpVectors(K[i].t,K[i+1].t,e);
    const asp=v.w/v.h; if(asp<1.2){ const k=1+(clamp(1.35/asp,1,2.6)-1)*(1-clamp((v.prog-0.5)/0.25,0,1)); tmpP.sub(tmpT).multiplyScalar(k).add(tmpT); }
    if(!REDUCE){ tmpP.x+=Math.sin(now/4000)*0.8*(1-v.prog); tmpP.y+=Math.sin(now/3100)*0.4*(1-v.prog); }
    v.persp.position.copy(tmpP); v.persp.lookAt(tmpT); v.persp.fov=40+v.prog*16; v.persp.updateProjectionMatrix();
    const ro=1-clamp((v.prog-0.36)/0.16,0,1); meta.roofMats.forEach(m=>{m.opacity=ro;}); meta.roofs.forEach(o=>o.visible=ro>0.01);
    if(!REDUCE){ stepFX(meta.airFX,dt,false); for(const b of meta.spin) b.rotation.z+=dt*(b.userData.w||0); }
    onScroll();
  };
  const bar=$('hero-p'), sec=$('hero'), beats=[...document.querySelectorAll('.beat')], cue=$('cue');
  const onScroll=()=>{ const rc=sec.getBoundingClientRect(); const p=clamp(-rc.top/(rc.height-window.innerHeight),0,1); v.target=p; bar.style.width=(p*100)+'%';
    beats.forEach(el=>el.classList.toggle('on',p<0.5)); cue.style.opacity=p>0.05?0:1;
    $('nav').classList.toggle('solid',rc.bottom<80); };
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
  if(REDUCE){ v.target=v.prog=0.9; }
}

/* ---------- product viewer ---------- */
let prod=null;
function initProd(){
  const canvas=$('prod-c'); const v=new Viewer(canvas,{post:false,alpha:true}); prod=v;
  const sc=v.scene; sc.add(new THREE.HemisphereLight(0xffffff,0x9a948a,0.6));
  const key=new THREE.DirectionalLight(0xffffff,2.2); key.position.set(4,8,6); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.radius=6; sc.add(key);
  const s=key.shadow.camera; s.left=-10;s.right=10;s.top=10;s.bottom=-10;s.far=40;
  const catcher=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:.18})); catcher.rotation.x=-Math.PI/2; catcher.receiveShadow=true; sc.add(catcher);
  const ctl=new THREE.OrbitControls(v.persp,canvas); ctl.enableZoom=false; ctl.enablePan=false; ctl.autoRotate=!REDUCE; ctl.autoRotateSpeed=1.1; ctl.enableDamping=true; ctl.minPolarAngle=0.6; ctl.maxPolarAngle=1.45; v.ctl=ctl;
  v.spin=[]; v.model=null;
  v.show=(type,env)=>{
    if(v.model){ sc.remove(v.model); v.model.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); } v.spin=[];
    const m=type==='fanwall'?makeFanwall(env,v.spin):type==='crah'?makeCrah(env):makeChiller(env,v.spin);
    m.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true; if(o.material===mats().blade) o.userData.w=9;} });
    const bb=new THREE.Box3().setFromObject(m), c=bb.getCenter(new THREE.Vector3()), sz=bb.getSize(new THREE.Vector3());
    m.position.x-=c.x; m.position.z-=c.z; sc.add(m); v.model=m;
    const rad=Math.max(sz.x,sz.y,sz.z)*0.62+0.4; ctl.target.set(0,sz.y*0.45,0); v.persp.position.set(rad*1.5,sz.y*0.75+rad*0.35,rad*1.9); v.persp.near=0.05; v.persp.far=200; v.persp.updateProjectionMatrix(); ctl.update();
  };
  v.tick=(dt)=>{ ctl.update(); if(!REDUCE) for(const b of v.spin) b.rotation.z+=dt*(b.userData.w||0); };
}

/* =========================================================
   WIRING
   ========================================================= */
function update(animate){
  const {s,ok,miss}=read(), shell=$('vp-msg');
  if(!ok){ if(miss.length){ renderVerdict(miss); if(tool){ shell.hidden=false; shell.innerHTML=`<div><b>Waiting for ${miss.length} required field${miss.length>1?'s':''}</b>Fill in the fields marked in red to generate the data centre.</div>`; } } return; }
  if(tool) shell.hidden=true;
  cur=s; R=calc(s);
  if(!R.rooms.find(r=>r.id===sel)&&sel!=='site') sel='hall1';
  renderVerdict(); renderTiles(); renderChips(); renderInspector(); renderCompliance(); renderFinder(); renderShowcase(); renderWhy();
  buildTool(animate);
}
let tmr=null;
$('sections').addEventListener('input',e=>{ $('ex-pill').hidden=true; if(e.target.id==='unitCap') typeDirty=true; clearTimeout(tmr); tmr=setTimeout(()=>update(false),240); });
$('sections').addEventListener('change',e=>{ if(e.target.id==='unitType'&&!typeDirty) $('unitCap').value=e.target.value==='fanwall'?400:150; clearTimeout(tmr); tmr=setTimeout(()=>update(false),60); });
$('roomchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return; sel=b.dataset.room; renderInspector(); markLabels(); });
$('goto').addEventListener('change',e=>{ const v=e.target.value; if(!tool) return; if(v==='overview') exitRoom(false); else enterRoom(R.rooms.find(r=>r.id===v)); });
$('fly-btn').addEventListener('click',()=>{ const r=R.rooms.find(x=>x.id===sel); if(!r||!tool) return; $('vp').scrollIntoView({behavior:REDUCE?'auto':'smooth',block:'center'}); enterRoom(r); });
$('hud').addEventListener('click',e=>{ const b=e.target.closest('button[data-m]'); if(!b) return; const m=b.dataset.m; if(m==='exit') exitRoom(false); else setMode(m); });
$('groups').addEventListener('click',e=>{ const h=e.target.closest('.acc-h'); if(!h) return; const box=h.parentElement, gi=+box.dataset.g, open=!box.classList.contains('open'); box.classList.toggle('open',open); h.setAttribute('aria-expanded',open); grpState[gi]=open; });
$('only-issues').addEventListener('change',e=>{onlyIssues=e.target.checked;renderCompliance();});
$('finder').addEventListener('click',e=>{ const b=e.target.closest('.use'); if(!b) return; const t=b.dataset.t,i=+b.dataset.i; chosen[t]=i;
  if(t!=='chiller'&&t!==cur.unitType){ $('unitType').value=t; }
  const p=CAT[t][i]; if(t!=='chiller'){ const kw=clamp(cur.unitCap,p.lo,p.hi); $('unitCap').value=Math.round(kw); typeDirty=true; }
  showTab=t==='chiller'?'chiller':'unit'; update(false); });
document.querySelector('.ptabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; showTab=b.dataset.p; renderShowcase(); });
$('plist').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const p=PRESETS[+b.dataset.i]; setValues(EXAMPLE); setValues(p.v); typeDirty=!!p.v.unitCap; Object.keys(chosen).forEach(k=>chosen[k]=null);
  document.querySelectorAll('#plist button').forEach(x=>x.classList.toggle('on',x===b)); if(tool&&tool.room) exitRoom(true); update(true); $('ex-pill').hidden=false; $('ex-pill').textContent=p.n+' loaded';
  $('designer').scrollIntoView({behavior:REDUCE?'auto':'smooth'}); });
$('plist').addEventListener('mouseover',e=>{ const b=e.target.closest('button'); if(b) document.querySelectorAll('#plist button').forEach(x=>x.classList.toggle('on',x===b)); });
$('new-btn').addEventListener('click',()=>{
  REQ.forEach(f=>{$(f.id).value='';}); $('ex-pill').hidden=true; typeDirty=false;
  document.querySelectorAll('[data-sec]').forEach(b=>{ const has=b.querySelector('.f.req')!==null; b.classList.toggle('open',has); b.querySelector('.acc-h').setAttribute('aria-expanded',has); });
  if(tool&&tool.room) exitRoom(true); update(false); $(REQ[0].id).focus();
});
$('gen-btn').addEventListener('click',()=>{
  const {s,ok}=read(); if(!ok) return;
  $('unitsHall').value=0;
  let n=s.nHalls, fitted=false;
  for(;n<=40;n++){ const P=planHalls(Object.assign({},s,{nHalls:n})); if(P.cap>=Math.ceil(s.racks/n)&&P.hw>=6&&P.hd>=COLD+PITCH){fitted=true;break;} }
  if(fitted&&n!==s.nHalls) $('nHalls').value=n;
  if(tool&&tool.room) exitRoom(true);
  update(true);
  $('gen-btn').textContent=fitted&&n!==s.nHalls?`Layout generated · ${n} halls needed to fit the racks`:fitted?'Layout generated · regenerate':'Racks cannot fit this building · enlarge it';
});
$('v-3d').onclick=()=>{ if(!tool) return; if(tool.room) exitRoom(false); else overview(false); };
$('v-top').onclick=()=>{ if(!tool) return; if(tool.room) exitRoom(true); planSite(); };
$('v-roof').onclick=()=>{ if(tool) setRoofs(!tool.roof); };
$('v-air').onclick=function(){ if(!tool)return; tool.air=!tool.air; this.setAttribute('aria-pressed',tool.air); if(tool.meta&&tool.meta.airFX) tool.meta.airFX.pts.visible=tool.air; };
$('v-lbl').onclick=function(){ if(!tool)return; tool.lbl=!tool.lbl; this.setAttribute('aria-pressed',tool.lbl); };

renderPresets();
if(HAS3D){
  try{ initTool(); }catch(err){ tool=null; $('vp-msg').hidden=false; $('vp-msg').innerHTML='<div><b>3D view unavailable on this device</b>All results below still work.</div>'; }
  try{ initHero(); }catch(err){ hero=null; }
  try{ initProd(); }catch(err){ prod=null; }
  requestAnimationFrame(loop);
} else { $('vp-msg').innerHTML='<div><b>3D view unavailable</b>The 3D library did not load. All results below still work.</div>'; }
update(true);
window.__dc={calc,wcTable,dewPoint,planHalls,CAT,get R(){return R;},get cur(){return cur;},get tool(){return tool;},get hero(){return hero;},enterRoom:id=>enterRoom(R.rooms.find(r=>r.id===id)),setMode:m=>setMode(m)};
})();
