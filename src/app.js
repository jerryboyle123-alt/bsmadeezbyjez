function $(id){return document.getElementById(id);}



/* ---------- PRO: licence, checkout, calc-sheet header, PWA ---------- */
/* Paste the Lemon Squeezy checkout URLs here once the products exist. Empty = "coming soon". */
const LS_LINKS = { individual: '', team: '' };
const Pro = (function(){
  const KEY='bsz_pro', HDR='bsz_calcsheet';
  function read(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ return null; } }
  function isPro(){ const p=read(); return !!(p && p.key && p.valid); }
  function header(){ try{ return JSON.parse(localStorage.getItem(HDR)||'{}'); }catch(e){ return {}; } }
  function saveHeader(){
    const o={project:$('cs-project').value,ref:$('cs-ref').value,eng:$('cs-eng').value,rev:$('cs-rev').value};
    try{ localStorage.setItem(HDR, JSON.stringify(o)); }catch(e){}
  }
  function render(){
    const p=read(), on=isPro();
    $('pro-status-tag').textContent = on ? 'Pro active' : 'Free';
    $('pro-status-tag').style.color = on ? '#6fe3a3' : '';
    $('pro-status-text').textContent = on ? ('Licence '+p.key.slice(0,8)+'… active on this device.') : 'Pro not active on this device.';
    $('pro-deactivate').style.display = on ? 'inline-block' : 'none';
    $('pro-header-panel').style.opacity = on ? '1' : '0.55';
    $('nav-pro').textContent = on ? 'Pro ✓' : 'Pro';
    document.querySelectorAll('.upsell').forEach(u=>u.style.display = on ? 'none' : '');
  }
  async function call(action, body){
    // Preferred: Netlify Function proxy. Fallback: Lemon Squeezy licence API directly (public endpoint, no secret).
    try{
      const r=await fetch('/.netlify/functions/license',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({action},body))});
      if(r.status!==404) return await r.json();
    }catch(e){}
    const r=await fetch('https://api.lemonsqueezy.com/v1/licenses/'+action,{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body).toString()});
    return await r.json();
  }
  async function activate(){
    const key=$('pro-key').value.trim(), msg=$('pro-msg'), btn=$('pro-activate');
    if(key.length<20){ msg.style.display='block'; msg.style.color='var(--danger)'; msg.textContent='That doesn\'t look like a licence key.'; return; }
    btn.disabled=true; msg.style.display='block'; msg.style.color='var(--muted)'; msg.textContent='Checking…';
    try{
      const res=await call('activate',{license_key:key, instance_name:(navigator.platform||'device')+' '+new Date().toISOString().slice(0,10)});
      if(res && (res.activated || res.valid)){
        localStorage.setItem(KEY, JSON.stringify({key, valid:true, instance:(res.instance&&res.instance.id)||null, at:Date.now()}));
        msg.style.color='#6fe3a3'; msg.textContent='Pro is active on this device. Thanks.'; $('pro-key').value='';
      } else {
        msg.style.color='var(--danger)'; msg.textContent=(res && res.error) ? res.error : 'Key not accepted. Check it against the email from Lemon Squeezy.';
      }
    }catch(e){ msg.style.color='var(--danger)'; msg.textContent='Couldn\'t reach the licence server - check your connection and try again.'; }
    btn.disabled=false; render();
  }
  async function deactivate(){
    const p=read(); if(!p) return;
    try{ if(p.instance) await call('deactivate',{license_key:p.key, instance_id:p.instance}); }catch(e){}
    localStorage.removeItem(KEY); render();
  }
  function require(){ if(isPro()) return true; showSection('pro'); $('pro-key').focus(); return false; }
  function init(){
    if(!$('pro-activate')) return;
    $('pro-activate').addEventListener('click',activate);
    $('pro-deactivate').addEventListener('click',deactivate);
    const hd=header(); ['project','ref','eng','rev'].forEach(k=>{ const el=$('cs-'+k); el.value=hd[k]||''; el.addEventListener('input',saveHeader); });
    document.querySelectorAll('[data-buy]').forEach(btn=>{
      const url=LS_LINKS[btn.dataset.buy];
      if(url){ btn.addEventListener('click',()=>window.open(url,'_blank','noopener')); }
      else { btn.textContent='Launching this week - notify me'; btn.classList.remove('active');
             btn.addEventListener('click',()=>{ $('tk-interest').value=btn.dataset.buy; $('tk-email').focus(); $('tk-email').scrollIntoView({behavior:'smooth',block:'center'}); }); }
    });
    const form=$('tk-form');
    form.addEventListener('submit',e=>{
      e.preventDefault(); const b=$('tk-submit'); b.disabled=true;
      fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()})
        .then(r=>{ if(!r.ok) throw new Error(r.status); $('tk-confirm').style.display='block'; $('tk-error').style.display='none'; b.textContent='Added \u2713'; })
        .catch(()=>{ $('tk-error').style.display='block'; b.disabled=false; });
    });
    render();
  }
  return {isPro, header, require, init};
})();
Pro.init();


/* ---------- SCROLL-LINKED MOTION ---------- */
(function(){
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce) return;
  let ticking=false;
  function frame(){
    ticking=false;
    const y=window.scrollY, vh=window.innerHeight;
    const active=document.querySelector('.section.active'); if(!active) return;
    const photo=active.querySelector('.hero img, header.page img');
    if(photo){ photo.style.translate='0 '+(y*0.22).toFixed(1)+'px'; }
    active.querySelectorAll('.vizpanel').forEach(p=>{
      const r=p.getBoundingClientRect(); if(r.bottom<0||r.top>vh) return;
      const c=(r.top+r.height/2)/vh;
      const tilt=(0.5-c)*10;
      const inner=p.querySelector('.viz3d');
      if(inner) inner.style.transform='perspective(1400px) rotateX('+tilt.toFixed(2)+'deg)';
      const g=p.querySelector('.scrollflow');
      if(g){ const off=(y*0.35)%288; g.style.setProperty('--sf', off+'px'); }
    });
  }
  window.addEventListener('scroll',()=>{ if(!ticking){ ticking=true; requestAnimationFrame(frame); } },{passive:true});
  window.addEventListener('resize',frame); frame();
  window.addEventListener('bsz:section',frame);
})();

/* PWA: service worker + install prompt */
(function(){
  if('serviceWorker' in navigator && location.protocol==='https:'){ navigator.serviceWorker.register('/sw.js').catch(()=>{}); }
  let deferred=null; const btn=$('install-btn');
  window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); deferred=e; if(btn) btn.style.display='inline-block'; });
  if(btn) btn.addEventListener('click',async()=>{ if(!deferred) return; deferred.prompt(); await deferred.userChoice; deferred=null; btn.style.display='none'; });
  window.addEventListener('appinstalled',()=>{ if(btn) btn.style.display='none'; });
  const yr=$('yr'); if(yr) yr.textContent=new Date().getFullYear();
})();

/* ---------- ROUTER: real URLs, one page ----------
   Every section is also a real page on the server (/heating/ etc.), so crawlers and
   shared links get a proper title and description. Once a page is loaded, in-site
   links switch sections instantly with pushState instead of a full reload. */
const ROUTES = {
  home:        {path:'/',                title:'bsmadeezbyjez — Free building services engineering calculators'},
  heating:     {path:'/heating/',        title:'Space Heat Loss Calculator (fabric + ventilation, TGD L check) — bsmadeezbyjez'},
  water:       {path:'/water-services/', title:'Pipe Sizing Calculator — velocity, pressure drop, loading units — bsmadeezbyjez'},
  ventilation: {path:'/ventilation/',    title:'Duct Sizing Calculator — circular, rectangular, flat oval, CO₂, AHU load — bsmadeezbyjez'},
  refrig:      {path:'/refrigeration/',  title:'Heat Pump, AHU & Chiller Duty Calculator with Irish supplier finder — bsmadeezbyjez'},
  pro:         {path:'/pro/',            title:'Pro — PDF calc sheets, offline app, €10 once — bsmadeezbyjez'}
};
function sectionForPath(p){
  p=(p||'/').replace(/index\.html$/,''); if(!p.endsWith('/')) p+='/';
  for(const k in ROUTES){ if(ROUTES[k].path===p) return k; }
  return null;
}
function showSection(id, opts){
  opts=opts||{};
  const target=document.getElementById('section-'+id); if(!target) return;
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  target.classList.add('active');
  document.querySelectorAll('nav.top a.nl').forEach(a=>{ if(a.dataset.sec===id) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  if(ROUTES[id]) document.title=ROUTES[id].title;
  if(opts.push!==false && ROUTES[id]){
    const url=ROUTES[id].path+(opts.hash||'');
    if(location.pathname+location.hash!==url) history.pushState({sec:id},'',url);
  }
  if(opts.hash){ const el=document.querySelector(opts.hash); if(el){ el.scrollIntoView({behavior:'instant',block:'start'}); } }
  else window.scrollTo({top:0,behavior:'instant'});
  window.dispatchEvent(new Event('bsz:section'));
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-sec],a[data-goto]'); if(!a) return;
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0) return;
  const id=a.dataset.sec||a.dataset.goto; if(!document.getElementById('section-'+id)) return;
  e.preventDefault();
  const hash=(a.getAttribute('href').split('#')[1]); showSection(id,{hash:hash?'#'+hash:''});
});
window.addEventListener('popstate',()=>{ const id=sectionForPath(location.pathname)||'home'; showSection(id,{push:false,hash:location.hash||''}); });
(function(){
  const initial=document.body.dataset.page||sectionForPath(location.pathname)||'home';
  showSection(initial,{push:false,hash:location.hash||''});
})();

/* ================= SHARED: PIPE/DUCT SIZING ENGINE ================= */
function sizingCalculatorHTML(prefix, fixedFluid){
  const ovalBtn = fixedFluid==='air' ? '<button class="segbtn" data-val="oval">Oval</button>' : '';
  return `
    <div class="panel">
      <div class="segrow">
        <div class="seg" id="${prefix}-seg-units">
          <button class="segbtn active" data-val="metric">Metric</button>
          <button class="segbtn" data-val="imperial">Imperial</button>
        </div>
        <div class="seg" id="${prefix}-seg-shape">
          <button class="segbtn active" data-val="circular">Circular</button>
          <button class="segbtn" data-val="rectangular">Rectangular</button>
          ${ovalBtn}
        </div>
      </div>
      <div class="grid">
        <div class="field">
          <label>Flow rate</label>
          <input type="number" inputmode="decimal" id="${prefix}-flow" value="5" step="any">
          <select id="${prefix}-flow-unit-select" class="unit-select"></select>
        </div>
        <div class="field" id="${prefix}-field-diameter">
          <label>${fixedFluid==='water' ? 'Internal diameter (bore)' : 'Diameter'}</label>
          <select id="${prefix}-diameter"></select>
        </div>
        <div class="field" id="${prefix}-field-diameter-custom" style="display:none;">
          <label>Other diameter</label>
          <input type="number" inputmode="decimal" id="${prefix}-diameter-custom" value="" step="any" placeholder="e.g. 13.6">
          <span class="unit-tag" id="${prefix}-unit-dim1">mm</span>
        </div>
        <div class="field" id="${prefix}-field-width" style="display:none;">
          <label>Width</label>
          <input type="number" inputmode="decimal" id="${prefix}-width" value="200" step="any">
          <span class="unit-tag" id="${prefix}-unit-dim2">mm</span>
        </div>
        <div class="field" id="${prefix}-field-height" style="display:none;">
          <label>Height</label>
          <input type="number" inputmode="decimal" id="${prefix}-height" value="150" step="any">
          <span class="unit-tag" id="${prefix}-unit-dim3">mm</span>
        </div>
        <div class="field" id="${prefix}-field-major" style="display:none;">
          <label>Major axis (long side)</label>
          <input type="number" inputmode="decimal" id="${prefix}-major" value="300" step="any">
          <span class="unit-tag" id="${prefix}-unit-dim4">mm</span>
        </div>
        <div class="field" id="${prefix}-field-minor" style="display:none;">
          <label>Minor axis (short side)</label>
          <input type="number" inputmode="decimal" id="${prefix}-minor" value="150" step="any">
          <span class="unit-tag" id="${prefix}-unit-dim5">mm</span>
        </div>
        <div class="field"><label>Material (roughness)</label><select id="${prefix}-material"></select></div>
        <div class="field">
          <label id="${prefix}-lbl-temp">Fluid temperature</label>
          <input type="number" inputmode="decimal" id="${prefix}-temp" value="20" step="any">
          <span class="unit-tag">°C</span>
        </div>
      </div>
      <p class="note" id="${prefix}-fluid-note"></p>
    </div>
    <div class="panel criteria">
      <h2 style="margin-top:0;">Design criteria</h2>
      <label>Standard</label>
      <div class="segrow" style="margin-bottom:6px;"><div class="seg stdseg" id="${prefix}-seg-std">
        <button class="segbtn active" type="button" data-val="cibse">CIBSE</button>
        <button class="segbtn" type="button" data-val="tgd">TGD (Ireland)</button>
        <button class="segbtn" type="button" data-val="bs">British Standards</button>
        <button class="segbtn" type="button" data-val="custom">Custom / company</button>
      </div></div>
      <p class="note" id="${prefix}-std-blurb" style="margin:0 0 14px;"></p>
      <div class="grid">
        <div class="field" style="grid-column:span 2;"><label>System / application</label><select id="${prefix}-system"></select></div>
        ${fixedFluid==='air' ? '<div class="field"><label>Duct element</label><select id="'+prefix+'-element"><option value="main">Main duct</option><option value="branch">Branch duct</option><option value="runout">Run-out to terminal</option></select></div>' : ''}
        <div class="field"><label>Max velocity <small id="${prefix}-vmax-rule" class="rule"></small></label><input type="number" inputmode="decimal" id="${prefix}-vmax" step="any"><span class="unit-tag">m/s</span></div>
        <div class="field"><label>Max pressure drop</label><input type="number" inputmode="decimal" id="${prefix}-dpmax" step="any"><span class="unit-tag">Pa/m</span></div>
        ${fixedFluid==='water' ? '<div class="field"><label>Min velocity (air &amp; dirt clearance)</label><input type="number" inputmode="decimal" id="'+prefix+'-vmin" step="any"><span class="unit-tag">m/s</span></div>' : ''}
      </div>
      <div class="companyrow" id="${prefix}-company-row" style="display:none;">
        <button class="back" type="button" id="${prefix}-company-save">Save current limits as my company default</button>
        <button class="back" type="button" id="${prefix}-company-clear">Clear saved defaults</button>
        <span class="note" id="${prefix}-company-msg" style="margin:0;"></span>
      </div>
      <p class="note" id="${prefix}-crit-src"></p>
      <p class="note" style="margin-top:4px;">Typing your own number in any limit switches you to Custom / company automatically, so the calc sheet always says which basis was used.</p>
    </div>
    ${fixedFluid==='water' ? `
    <div class="panel" id="${prefix}-lu-panel" style="border-left:3px solid var(--amber);">
      <h2 style="margin-top:0;">Demand - loading units (BS 8558 / BS 6700)</h2>
      <div class="segrow"><div class="seg" id="${prefix}-seg-demand">
        <button class="segbtn" data-val="lu">From loading units</button>
        <button class="segbtn active" data-val="direct">Direct flow</button>
      </div></div>
      <div id="${prefix}-lu-body" style="display:none;">
        <table class="apptable" id="${prefix}-lu-table">
          <thead><tr><th>Appliance</th><th>LU each</th><th>Qty</th><th>LU</th></tr></thead>
          <tbody></tbody>
        </table>
        <div class="grid" style="margin-top:12px;">
          <div class="field"><label>Extra loading units (special fittings)</label><input type="number" inputmode="decimal" id="${prefix}-lu-extra" value="0" step="any"></div>
          <div class="field"><label>Continuous flows, no diversity (l/s)</label><input type="number" inputmode="decimal" id="${prefix}-lu-cont" value="0" step="any"></div>
        </div>
        <div class="readout" style="margin-top:14px;">
          <div class="cell"><div class="k">Total loading units</div><div class="v amber" id="${prefix}-lu-total">0</div></div>
          <div class="cell"><div class="k">Design flow (diversified)</div><div class="v cyan" id="${prefix}-lu-flow">0<span class="u">l/s</span></div></div>
        </div>
        <p class="note" id="${prefix}-lu-note">Loading units per BS 6700 Table D.1 / BS 8558; diversity read off the BS 6700 conversion chart (10 LU &rarr; 0.30 l/s, 100 LU &rarr; 1.25 l/s, 1000 LU &rarr; 6.75 l/s, interpolated between chart points; check against your copy of BS 8558). Below 10 LU the chart doesn't apply - appliance design flow rates are summed instead (conservative). Verify against the BS 8558 Figure before final sizing.</p>
      </div>
    </div>` : ''}
    <div class="panel vizpanel" id="${prefix}-vizpanel">
      <div class="viz3d" id="${prefix}-viz"></div>
      <div class="verdict" id="${prefix}-verdict"><span class="dot"></span><div class="vtext"><b id="${prefix}-verdict-h">Enter a flow rate</b><span id="${prefix}-verdict-s"></span></div></div>
      <ul class="fixes" id="${prefix}-fixes" style="display:none;"></ul>
    </div>
    <div class="panel">
      <div class="readout">
        <div class="cell"><div class="k">Velocity</div><div class="v amber" id="${prefix}-out-velocity">–</div></div>
        <div class="cell"><div class="k">Pressure drop</div><div class="v cyan" id="${prefix}-out-pressure">–</div></div>
        <div class="cell"><div class="k">Hydraulic diameter</div><div class="v" id="${prefix}-out-dh">–</div></div>
        <div class="cell"><div class="k">Reynolds number</div><div class="v" id="${prefix}-out-re">–</div><div id="${prefix}-out-regime"></div></div>
      </div>
      <p class="note" id="${prefix}-note-shape"></p>
      <button class="back" id="${prefix}-gen-table" style="margin-top:6px;">Generate sizing table (range of diameters) &darr;</button>
      <div style="overflow-x:auto;"><table class="apptable" id="${prefix}-table" style="margin-top:10px;display:none;">
        <thead><tr><th>Diameter</th><th>Velocity</th><th>Pressure drop</th><th>Reynolds</th><th>Regime</th></tr></thead>
        <tbody id="${prefix}-table-body"></tbody>
      </table></div>
      <button class="back" id="${prefix}-pdf" style="margin-top:10px;">Download PDF calc sheet &darr; <span style="color:var(--amber);font-size:11px;">Pro</span></button>
    </div>
  `;
}

function createSizingCalculator(prefix, fixedFluid){
  const materials = {
    water: [
      {label:'Copper', eps:0.0015}, {label:'MDPE / PE-X plastic', eps:0.0015},
      {label:'Steel, new (black)', eps:0.045}, {label:'Medium grade steel (used)', eps:0.046},
      {label:'Steel, galvanized', eps:0.15}, {label:'Cast iron', eps:0.26},
      {label:'PVC (uPVC)', eps:0.01},
    ],
    air: [
      {label:'Duct, longitudinal seam ≤750mm (DW144-style)', eps:0.075},
      {label:'Duct, spirally wound (smoother)', eps:0.06},
      {label:'Galvanized steel duct, general', eps:0.15}, {label:'PVC duct', eps:0.01},
      {label:'Fibreglass duct board', eps:0.9}, {label:'Flexible duct', eps:3.0},
    ]
  };
  // Property tables: [tempC, density kg/m3, dynamic viscosity x1e-6 Pa.s]. Linear-interpolated.
  const propTables = {
    water: [
      [0,999.8,1791],[10,999.7,1307],[20,998.2,1002],[30,995.6,798],[40,992.2,653],
      [50,988.0,547],[60,983.2,466.5],[70,977.7,404],[80,971.8,351],[90,965.3,314.5],[100,958.4,282.1]
    ],
    air: [
      [-10,1.342,16.7],[0,1.293,17.2],[10,1.247,17.6],[15,1.225,17.88],[20,1.204,18.1],
      [30,1.164,18.6],[40,1.127,19.1],[50,1.093,19.6],[60,1.060,20.1],[80,1.000,21.1],[100,0.946,21.9]
    ]
  };
  function getFluidProps(fluid, tempC){
    const table = propTables[fluid];
    if(isNaN(tempC)) tempC = fluid==='water' ? 20 : 20;
    if(tempC<=table[0][0]) return {rho:table[0][1], nu:(table[0][2]*1e-6)/table[0][1]};
    if(tempC>=table[table.length-1][0]){ const t=table[table.length-1]; return {rho:t[1], nu:(t[2]*1e-6)/t[1]}; }
    for(let i=0;i<table.length-1;i++){
      const [t0,r0,m0]=table[i], [t1,r1,m1]=table[i+1];
      if(tempC>=t0 && tempC<=t1){
        const frac=(tempC-t0)/(t1-t0);
        const rho=r0+frac*(r1-r0);
        const muE6=m0+frac*(m1-m0);
        return {rho, nu:(muE6*1e-6)/rho};
      }
    }
    return {rho:table[0][1], nu:(table[0][2]*1e-6)/table[0][1]};
  }
  const flowUnits = {
    metric: [ {label:'l/s',factor:1/1000}, {label:'l/h',factor:1/1000/3600}, {label:'m³/s',factor:1}, {label:'m³/h',factor:1/3600} ],
    imperial_water: [ {label:'US gpm', factor:6.30902e-5} ],
    imperial_air: [ {label:'CFM', factor:4.71947e-4} ]
  };
  let state = {units:'metric', shape:'circular'};

  /* ---- design criteria: four standards, each with its own application presets ----
     vmax:null      = velocity follows CIBSE Guide B1 Table 1.A1.4 (by material and bore)
     vmax:'bs6700t' = velocity follows the BS 6700 temperature table (3.0 to 50 °C, 2.5 at 70 °C, 2.0 at 90 °C)
     Where a standard sets no figure, the note says so and the value shown is borrowed from CIBSE - never invented. */
  const STANDARDS = [
    {id:'cibse',  label:'CIBSE',             blurb:'CIBSE Guides B1, B2, C and G - UK good-practice design guidance.'},
    {id:'tgd',    label:'TGD (Ireland)',     blurb:'Irish Building Regulations guidance (TGD F, G, L) and the NSAI / I.S. standards they point to. Note: the TGDs set rates and U-values, not pipe or duct velocities.'},
    {id:'bs',     label:'British Standards', blurb:'BS / BS EN documents: BS EN 806-3 (water pipe sizing), BS 8558, BS 6700 (withdrawn), BS 8233 (room noise).'},
    {id:'custom', label:'Custom / company',  blurb:'Your own limits - for example a company rule that no duct exceeds 2.5 m/s. Save them once and this device keeps them.'}
  ];
  const CIBSE_DUCT = 'CIBSE Guide B2: Ventilation and ductwork (2016) maximum duct velocities for low-pressure systems, noise-governed (the same table appeared as Table 3.2 in Guide B 2005 - check the table number in your edition).';
  const NO_BS_DUCT = ' No British Standard fixes a duct design velocity: BS 8233:2014 sets the room noise (NR) target and BS EN 1507 / BS EN 12237 set duct pressure classes. The velocities that achieve each NR are CIBSE Guide B2\'s, shown here.';
  const NO_TGD_DUCT = ' TGD F 2019 sets no duct velocity: §1.1.13 sends dwellings to BESA TR/35 §5 for duct sizing and §1.3.1.1 sends other buildings to CIBSE Guide B. Values shown are CIBSE Guide B2\'s.';
  const B1_SRC = 'CIBSE Guide B1 2016 Table 1.A1.4 (matches BSRIA BG 4/2007): copper 1.0 m/s up to 50 mm, 1.5 m/s above; steel 1.5 m/s up to 50 mm, 3.0 m/s above. §1.A1.3: size to 200 Pa/m or less for lifetime pump energy; keep above 0.5 m/s so air and dirt are carried to the separators. The velocity limit follows your pipe material and bore automatically.';
  function ductSet(note){
    const rows=[
      ['dom', 'Domestic bedrooms - NR25',                       3.0,2.5,2.0,0.8],
      ['thea','Theatres, concert halls - NR20-25',              4.0,2.5,2.0,0.8],
      ['aud', 'Auditoria, lecture halls, cinemas - NR25-30',    4.0,3.5,2.0,0.8],
      ['bed', 'Bedrooms in non-domestic buildings (hotels, hospitals) - NR20-30',          5.0,4.5,2.5,0.8],
      ['poff','Private offices, libraries - NR30-35',           6.0,5.5,3.0,1.0],
      ['goff','General offices, restaurants, banks - NR35-40',  7.5,6.0,3.5,1.0],
      ['shop','Shops, supermarkets, cafeterias - NR40-45',      9.0,7.0,4.5,1.2],
      ['ind', 'Industrial buildings - NR45-55',                10.0,8.0,5.0,1.5]
    ];
    return rows.map(r=>({id:r[0], label:r[1], main:r[2], branch:r[3], runout:r[4], dpmax:r[5],
      src: CIBSE_DUCT+' Main '+r[2]+', branch '+r[3]+', run-out '+r[4]+' m/s; size at about '+r[5]+' Pa/m.'+note
        + (r[0]==='poff' ? ' These are noise ceilings - equal-friction sizing at about 1 Pa/m normally lands mains at 4-6 m/s, so the Pa/m limit usually governs.' : '')
        + (r[0]==='ind'  ? ' Kitchen extract is separate: keep grease ducts above 7.5 m/s (BESA DW/172).' : '')
        + (r[0]==='bed'  ? ' HTM 03-01 applies on healthcare jobs on top of this.' : '')}));
  }
  const PRESETS = fixedFluid==='water' ? {
    cibse: [
      {id:'ws',   label:'Water services - hot & cold', vmax:2.5, dpmax:250, vmin:0,
        src:'CIBSE Guide G (2014) water services design. Sized here at 2.5 m/s and 250 Pa/m as the normal design margin; the practical ceiling is 3.0 m/s on cold and 2.5 m/s on hot copper (erosion). Drop to 2.0 m/s where pipes run near occupied rooms. Verify the velocity clause in your copy of Guide G.'},
      {id:'wsq',  label:'Water services - noise sensitive (bedrooms, wards)', vmax:2.0, dpmax:250, vmin:0,
        src:'CIBSE Guide G practice: keep velocity to 2.0 m/s or below in noise-sensitive areas (BS 8233 room criteria, HTM 04-01 on healthcare).'},
      {id:'lthw', label:'LTHW heating (Guide B1 Table 1.A1.4)', vmax:null, dpmax:200, vmin:0.5, src:B1_SRC},
      {id:'chw',  label:'Chilled water (Guide B1 Table 1.A1.4)', vmax:null, dpmax:200, vmin:0.5,
        src:'Same B1 Table 1.A1.4 limits as LTHW: copper 1.0 / 1.5 m/s, steel 1.5 / 3.0 m/s by bore, 200 Pa/m, 0.5 m/s minimum. Chilled water is denser and more viscous, so check the temperature is set.'}
    ],
    tgd: [
      {id:'ws',   label:'Water services distribution - I.S. EN 806-3 cl. 4.4', vmax:2.0, dpmax:250, vmin:0,
        src:'Ireland adopts EN 806-3 as I.S. EN 806-3:2006 (referenced by NSAI S.R. 50-3:2021, which also carries the BS 8558 guidance). Clause 4.4: header, rising and floor service pipes max 2.0 m/s. TGD G (Hygiene) itself sets no pipe velocity. EN 806-3 gives no Pa/m limit - 250 Pa/m is carried over from CIBSE practice.'},
      {id:'wsdl', label:'Connection pipe to one fitting (dead leg) - I.S. EN 806-3 cl. 4.4', vmax:4.0, dpmax:250, vmin:0,
        src:'I.S. EN 806-3:2006 clause 4.4: connection pipes serving a single fitting may run at up to 4.0 m/s. Use only for the final short leg to one outlet. Pa/m figure carried from CIBSE practice.'},
      {id:'lthw', label:'LTHW heating - S.R. 50-1 / CIBSE B1', vmax:null, dpmax:200, vmin:0.5,
        src:'TGD L and TGD J set no pipe velocity. NSAI S.R. 50-1:2021 (water-based heating in dwellings) covers domestic systems - check its pipe-sizing clause against your copy. Limits shown are '+B1_SRC},
      {id:'chw',  label:'Chilled water - CIBSE B1', vmax:null, dpmax:200, vmin:0.5,
        src:'No Irish TGD or I.S. document sets a chilled-water pipe velocity. Limits shown are CIBSE Guide B1 Table 1.A1.4: copper 1.0 / 1.5 m/s, steel 1.5 / 3.0 m/s by bore, 200 Pa/m, 0.5 m/s minimum.'}
    ],
    bs: [
      {id:'ws',   label:'Water services distribution - BS EN 806-3 cl. 4.4', vmax:2.0, dpmax:250, vmin:0,
        src:'BS EN 806-3:2006 clause 4.4: header, rising and floor service pipes max 2.0 m/s. EN 806-3 gives no Pa/m limit - 250 Pa/m is carried over from CIBSE practice. Note EN 806-3 uses its own loading-unit scale (1 LU = 0.1 l/s), not the BS 8558 / BS 6700 scale used in the demand panel below.'},
      {id:'wsdl', label:'Connection pipe to one fitting (dead leg) - BS EN 806-3 cl. 4.4', vmax:4.0, dpmax:250, vmin:0,
        src:'BS EN 806-3:2006 clause 4.4: connection pipes serving a single fitting may run at up to 4.0 m/s. Use only for the final short leg to one outlet.'},
      {id:'ws6700', label:'Water services - BS 8558 / BS 6700 temperature table', vmax:'bs6700t', dpmax:250, vmin:0,
        src:'BS 6700 (withdrawn 2012, replaced by BS 8558 + BS EN 806) maximum velocities by water temperature: 3.0 m/s up to 50 °C, 2.5 m/s at 70 °C, 2.0 m/s at 90 °C - the limit here follows your water temperature. BS 8558:2015 carries the BS 6700 design guidance forward; verify its velocity clause in your copy.'},
      {id:'lthw', label:'LTHW heating - no BS velocity (CIBSE B1 shown)', vmax:null, dpmax:200, vmin:0.5,
        src:'BS EN 12828 (heating system design) leaves pipe velocity to the designer; no British Standard fixes one. Limits shown are '+B1_SRC},
      {id:'chw',  label:'Chilled water - no BS velocity (CIBSE B1 shown)', vmax:null, dpmax:200, vmin:0.5,
        src:'No British Standard fixes a chilled-water pipe velocity. Limits shown are CIBSE Guide B1 Table 1.A1.4: copper 1.0 / 1.5 m/s, steel 1.5 / 3.0 m/s by bore, 200 Pa/m, 0.5 m/s minimum.'}
    ],
    custom: [
      {id:'custom',  label:'Custom limits (type them in)', vmax:2.5, dpmax:250, vmin:0, src:'Your own limits. Type the project specification values into the three fields.'},
      {id:'company', label:'My company defaults (saved on this device)', vmax:2.5, dpmax:250, vmin:0, src:'Limits saved on this device with the button below. Not sent anywhere.'}
    ]
  } : {
    cibse: ductSet(''),
    tgd:   ductSet(NO_TGD_DUCT),
    bs:    ductSet(NO_BS_DUCT),
    custom: [
      {id:'custom',  label:'Custom limits (type them in)', main:6.0, branch:5.5, runout:3.0, dpmax:1.0, src:'Your own limits. Type the project specification values into the fields.'},
      {id:'company', label:'My company defaults (saved on this device)', main:2.5, branch:2.5, runout:2.5, dpmax:1.0, src:'Limits saved on this device with the button below. Not sent anywhere.'}
    ]
  };
  let stdId='cibse';
  let presets = PRESETS[stdId];
  const COMPANY_KEY='bsz_company_'+fixedFluid;
  function companyLoad(){ try{ return JSON.parse(localStorage.getItem(COMPANY_KEY)||'null'); }catch(e){ return null; } }
  function companyApply(){
    const c=companyLoad(); const p=PRESETS.custom.find(x=>x.id==='company'); if(!c) return;
    if(fixedFluid==='water'){ p.vmax=c.vmax; p.dpmax=c.dpmax; p.vmin=c.vmin; }
    else { p.main=c.main; p.branch=c.branch; p.runout=c.runout; p.dpmax=c.dpmax; }
    p.src='Company limits saved on this device'+(c.at?' ('+c.at+')':'')+'. Not sent anywhere. Use "Save current limits" to overwrite them.';
  }
  companyApply();
  function bs6700Vmax(){ const t=parseFloat($(prefix+'-temp').value); if(isNaN(t)||t<=50) return 3.0; if(t<=70) return 2.5; return 2.0; }
  function isCopperLike(){ const m = materials[fixedFluid][parseInt($(prefix+'-material').value||0)]; return /copper|pvc|mdpe|plastic/i.test(m.label); }
  function currentBoreMm(){
    if(state.shape==='circular') return selectedDiameterMm();
    const isMetric = state.units==='metric';
    if(state.shape==='oval') return parseFloat($(prefix+'-minor').value)*(isMetric?1:25.4);
    return Math.min(parseFloat($(prefix+'-width').value), parseFloat($(prefix+'-height').value))*(isMetric?1:25.4);
  }
  function b1Vmax(){ const bore = currentBoreMm(); const small = !(bore>50); return isCopperLike() ? (small?1.0:1.5) : (small?1.5:3.0); }
  let applyingPreset=false;
  function ruleVmax(p){ if(p.vmax===null) return b1Vmax(); if(p.vmax==='bs6700t') return bs6700Vmax(); return p.vmax; }
  function currentPreset(){ return presets[parseInt($(prefix+'-system').value||0)] || presets[0]; }
  function applyPreset(){
    const p=currentPreset();
    applyingPreset=true;
    if(fixedFluid==='water'){
      $(prefix+'-vmax').value = ruleVmax(p);
      $(prefix+'-dpmax').value = p.dpmax;
      $(prefix+'-vmin').value = p.vmin;
    } else {
      const el=$(prefix+'-element').value;
      $(prefix+'-vmax').value = p[el];
      $(prefix+'-dpmax').value = p.dpmax;
    }
    $(prefix+'-crit-src').textContent = p.src;
    const rule = fixedFluid==='water' && (p.vmax===null||p.vmax==='bs6700t');
    $(prefix+'-vmax').readOnly = rule; $(prefix+'-vmax').style.opacity = rule ? '.7' : '1';
    $(prefix+'-vmax-rule').textContent = p.vmax===null ? 'set by material and bore (B1 Table 1.A1.4)' : (p.vmax==='bs6700t' ? 'set by water temperature (BS 6700 table)' : '');
    const cust = stdId==='custom';
    $(prefix+'-company-row').style.display = cust ? 'flex' : 'none';
    applyingPreset=false;
  }
  function setStandard(id){
    stdId=id; presets=PRESETS[id];
    document.querySelectorAll('#'+prefix+'-seg-std button').forEach(b=>b.classList.toggle('active',b.dataset.val===id));
    const sel=$(prefix+'-system');
    sel.innerHTML = presets.map((p,i)=>'<option value="'+i+'">'+p.label+'</option>').join('');
    if(fixedFluid==='air' && id!=='custom') sel.value = presets.findIndex(p=>p.id==='poff');
    if(id==='custom' && companyLoad()) sel.value = presets.findIndex(p=>p.id==='company');
    $(prefix+'-std-blurb').textContent = STANDARDS.find(s=>s.id===id).blurb;
    applyPreset();
  }
  function limitsEdited(){
    if(applyingPreset) return;
    // typing your own numbers means you're on Custom limits now - switch there so the sheet says so
    if(stdId!=='custom'){ const keep={v:$(prefix+'-vmax').value,d:$(prefix+'-dpmax').value,m:$(prefix+'-vmin')?$(prefix+'-vmin').value:0}; setStandard('custom'); $(prefix+'-system').value=0; applyPreset(); applyingPreset=true; $(prefix+'-vmax').value=keep.v; $(prefix+'-dpmax').value=keep.d; if($(prefix+'-vmin')) $(prefix+'-vmin').value=keep.m; applyingPreset=false; return; }
    const sel=$(prefix+'-system'); const idx=presets.findIndex(p=>p.id==='custom');
    if(parseInt(sel.value)!==idx){ sel.value=idx; $(prefix+'-crit-src').textContent=presets[idx].src; }
  }
  function companySave(){
    const vmax=parseFloat($(prefix+'-vmax').value), dpmax=parseFloat($(prefix+'-dpmax').value);
    if(isNaN(vmax)||isNaN(dpmax)){ $(prefix+'-company-msg').textContent='Enter a max velocity and a max pressure drop first.'; return; }
    const old=companyLoad()||{}; const at=new Date().toISOString().slice(0,10);
    let rec;
    if(fixedFluid==='water') rec={vmax, dpmax, vmin:parseFloat($(prefix+'-vmin').value)||0, at};
    else { const el=$(prefix+'-element').value; rec={main:old.main||vmax, branch:old.branch||vmax, runout:old.runout||vmax, dpmax, at}; rec[el]=vmax; }
    try{ localStorage.setItem(COMPANY_KEY, JSON.stringify(rec)); }catch(e){ $(prefix+'-company-msg').textContent='Couldn\'t save - this browser is blocking local storage.'; return; }
    companyApply();
    $(prefix+'-system').value = presets.findIndex(p=>p.id==='company'); applyPreset(); calculate();
    $(prefix+'-company-msg').textContent = fixedFluid==='water' ? 'Saved: max '+vmax+' m/s, '+dpmax+' Pa/m'+(rec.vmin?', min '+rec.vmin+' m/s':'')+'.' : 'Saved: main '+rec.main+', branch '+rec.branch+', run-out '+rec.runout+' m/s, '+dpmax+' Pa/m. Pick each duct element and save again to set them separately.';
  }
  function companyClear(){
    try{ localStorage.removeItem(COMPANY_KEY); }catch(e){}
    const p=PRESETS.custom.find(x=>x.id==='company'); const d=PRESETS.custom[0];
    Object.assign(p, fixedFluid==='water' ? {vmax:d.vmax,dpmax:d.dpmax,vmin:d.vmin} : {main:2.5,branch:2.5,runout:2.5,dpmax:d.dpmax});
    p.src='Limits saved on this device with the button below. Not sent anywhere.';
    $(prefix+'-company-msg').textContent='Company defaults cleared.'; applyPreset(); calculate();
  }
  function currentLimits(){
    const p=currentPreset();
    let vmax=parseFloat($(prefix+'-vmax').value), dpmax=parseFloat($(prefix+'-dpmax').value), vmin=0;
    if(fixedFluid==='water'){ vmin=parseFloat($(prefix+'-vmin').value)||0; if(p.vmax===null||p.vmax==='bs6700t'){ vmax=ruleVmax(p); $(prefix+'-vmax').value=vmax; } }
    return {vmax:isNaN(vmax)?Infinity:vmax, dpmax:isNaN(dpmax)?Infinity:dpmax, vmin, preset:p.label, standard:STANDARDS.find(s=>s.id===stdId).label};
  }
  /* ---- loading units (water services demand, BS 8558 / BS 6700) ---- */
  const luAppliances = fixedFluid==='water' ? [
    {n:'Washbasin (½" taps)', lu:1.5, q:0.15},
    {n:'WC cistern', lu:2, q:0.13},
    {n:'Shower (mixer head)', lu:3, q:0.20},
    {n:'Bidet', lu:1, q:0.20},
    {n:'Kitchen sink (½" taps, 15 mm)', lu:3, q:0.20},
    {n:'Kitchen sink (¾" taps, 22 mm)', lu:5, q:0.30},
    {n:'Bath (¾" tap, 15 mm)', lu:10, q:0.30},
    {n:'Bath (1" tap, 22 mm)', lu:22, q:0.60},
    {n:'Washing machine (½")', lu:3, q:0.20},
    {n:'Dishwasher (½")', lu:3, q:0.15},
    {n:'Urinal cistern (per position)', lu:0.3, q:0.004}
  ] : [];
  let demandMode='direct';
  function luDesignFlow(LU, sumQ){
    if(LU<=0) return 0;
    if(LU<10) return sumQ;                                  // chart starts at 10 LU - sum design flows
    // BS 6700 Fig. D.1 conversion chart points (LU -> l/s), interpolated log-log; beyond 1000 LU the last segment is extended
    const T=[[10,0.30],[20,0.45],[40,0.67],[50,0.78],[100,1.25],[200,2.10],[500,4.10],[1000,6.75]];
    let i=0; while(i<T.length-2 && LU>T[i+1][0]) i++;
    const [x0,y0]=T[i],[x1,y1]=T[i+1]; const k=Math.log(y1/y0)/Math.log(x1/x0);
    return y0*Math.pow(LU/x0,k);
  }
  function luRecalc(){
    if(fixedFluid!=='water' || !$(prefix+'-lu-panel')) return;
    let LU=0, sumQ=0;
    document.querySelectorAll('#'+prefix+'-lu-table tbody tr').forEach((tr,i)=>{
      const qty=parseInt(tr.querySelector('input').value)||0;
      const a=luAppliances[i];
      LU+=qty*a.lu; sumQ+=qty*a.q;
      tr.querySelector('.lu-sum').textContent=(qty*a.lu)||'–';
    });
    LU+=parseFloat($(prefix+'-lu-extra').value)||0;
    const cont=parseFloat($(prefix+'-lu-cont').value)||0;
    const q=luDesignFlow(LU,sumQ)+cont;
    $(prefix+'-lu-total').textContent=(Math.round(LU*10)/10);
    $(prefix+'-lu-flow').innerHTML=q.toFixed(2)+'<span class="u">l/s</span>';
    if(demandMode==='lu'){
      const f=$(prefix+'-flow'); f.value=q>0?q.toFixed(3):'';
      const sel=$(prefix+'-flow-unit-select'); sel.value='0'; // l/s
      calculate();
    }
  }
  (function initLU(){
    if(fixedFluid!=='water' || !$(prefix+'-lu-panel')) return;
    const tb=document.querySelector('#'+prefix+'-lu-table tbody');
    tb.innerHTML=luAppliances.map(a=>'<tr><td>'+a.n+'</td><td>'+a.lu+'</td><td><input type="number" min="0" step="1" value="0"></td><td class="lu-sum">–</td></tr>').join('');
    tb.querySelectorAll('input').forEach(i=>i.addEventListener('input',luRecalc));
    $(prefix+'-lu-extra').addEventListener('input',luRecalc);
    $(prefix+'-lu-cont').addEventListener('input',luRecalc);
    document.querySelectorAll('#'+prefix+'-seg-demand button').forEach(b=>b.addEventListener('click',()=>{
      demandMode=b.dataset.val;
      document.querySelectorAll('#'+prefix+'-seg-demand button').forEach(x=>x.classList.toggle('active',x===b));
      $(prefix+'-lu-body').style.display = demandMode==='lu' ? 'block' : 'none';
      const f=$(prefix+'-flow');
      f.readOnly = demandMode==='lu';
      f.style.opacity = demandMode==='lu' ? '.6' : '1';
      if(demandMode==='lu') luRecalc(); else calculate();
    }));
  })();
  (function initCriteria(){
    const sel=$(prefix+'-system');
    document.querySelectorAll('#'+prefix+'-seg-std button').forEach(b=>b.addEventListener('click',()=>{ setStandard(b.dataset.val); calculate(); }));
    sel.addEventListener('change',()=>{applyPreset();calculate();});
    const el=$(prefix+'-element'); if(el) el.addEventListener('change',()=>{applyPreset();calculate();});
    [prefix+'-vmax',prefix+'-dpmax',prefix+'-vmin'].forEach(id=>{ const e=$(id); if(e) e.addEventListener('input',()=>{limitsEdited();calculate();}); });
    $(prefix+'-company-save').addEventListener('click',companySave);
    $(prefix+'-company-clear').addEventListener('click',companyClear);
    setStandard('cibse');
  })();


  function setupSeg(id,key){
    const seg=$(id);
    seg.querySelectorAll('button').forEach(btn=>{
      btn.addEventListener('click',()=>{
        seg.querySelectorAll('button').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active'); state[key]=btn.dataset.val; onStateChange();
      });
    });
  }
  setupSeg(prefix+'-seg-units','units'); setupSeg(prefix+'-seg-shape','shape');

  function currentFlowUnits(){
    if(state.units==='metric') return flowUnits.metric;
    return fixedFluid==='air' ? flowUnits.imperial_air : flowUnits.imperial_water;
  }
  function populateFlowUnits(){
    const sel=$(prefix+'-flow-unit-select');
    const prevLabel = sel.options.length ? sel.options[sel.selectedIndex].dataset.label : null;
    sel.innerHTML='';
    currentFlowUnits().forEach((u,i)=>{
      const opt=document.createElement('option');
      opt.value=i; opt.textContent=u.label; opt.dataset.label=u.label;
      if(u.label===prevLabel) opt.selected=true;
      sel.appendChild(opt);
    });
  }
  /* Pipes: internal diameters (bores) - small domestic sizes up to mains. Ducts: EN 1506 / DW/144 standard circular sizes.
     Either way "Other…" opens a box for any figure (e.g. 13.6 mm bore of a 15 mm copper tube). */
  const DIAMETERS = fixedFluid==='water'
    ? [10,15,20,25,32,40,50,65,80,100,125,150,200,250,300,350,400,450,500,600,700,800,900,1000]
    : [80,100,125,160,200,250,315,355,400,450,500,560,630,710,800,900,1000,1120,1250];
  function populateDiameterOptions(){
    const sel=$(prefix+'-diameter');
    const prevVal = sel.value;
    sel.innerHTML='';
    const isMetric = state.units==='metric';
    DIAMETERS.forEach(mm=>{
      const opt=document.createElement('option');
      opt.value=mm;
      opt.textContent = isMetric ? (mm+' mm') : ((mm/25.4).toFixed(2)+' in');
      sel.appendChild(opt);
    });
    const other=document.createElement('option'); other.value='other'; other.textContent='Other…'; sel.appendChild(other);
    if(prevVal && Array.from(sel.options).some(o=>o.value===prevVal)) sel.value=prevVal; else sel.value='100';
    $(prefix+'-unit-dim1').textContent = isMetric ? 'mm' : 'in';
    toggleCustomDia();
  }
  function toggleCustomDia(){ const on=$(prefix+'-diameter').value==='other'; $(prefix+'-field-diameter-custom').style.display = (on && state.shape==='circular') ? '' : 'none'; if(on) $(prefix+'-diameter-custom').focus(); }
  function selectedDiameterMm(){
    const sel=$(prefix+'-diameter');
    if(sel.value==='other'){ const v=parseFloat($(prefix+'-diameter-custom').value); return state.units==='metric' ? v : v*25.4; }
    return parseFloat(sel.value); // list values are always mm
  }
  function populateMaterials(){
    const sel=$(prefix+'-material'); sel.innerHTML='';
    materials[fixedFluid].forEach((m,i)=>{
      const opt=document.createElement('option');
      opt.value=i; opt.textContent=m.label+' (ε='+m.eps+'mm)';
      sel.appendChild(opt);
    });
  }
  function updateUnitLabels(){
    const dimUnit = state.units==='metric' ? 'mm':'in';
    $(prefix+'-unit-dim2').textContent=dimUnit; $(prefix+'-unit-dim3').textContent=dimUnit;
    const majorLbl=$(prefix+'-unit-dim4'), minorLbl=$(prefix+'-unit-dim5');
    if(majorLbl) majorLbl.textContent=dimUnit;
    if(minorLbl) minorLbl.textContent=dimUnit;
    $(prefix+'-lbl-temp').textContent = fixedFluid==='water' ? 'Water temperature' : 'Air temperature';
    populateDiameterOptions();
  }
  function toggleShapeFields(){
    const shape = state.shape;
    $(prefix+'-field-diameter').style.display = shape==='circular'?'':'none';
    $(prefix+'-field-width').style.display = shape==='rectangular'?'':'none';
    $(prefix+'-field-height').style.display = shape==='rectangular'?'':'none';
    const majorField=$(prefix+'-field-major'), minorField=$(prefix+'-field-minor');
    if(majorField) majorField.style.display = shape==='oval'?'':'none';
    if(minorField) minorField.style.display = shape==='oval'?'':'none';
    let noteText = 'Circular section — using pipe/duct diameter directly.';
    if(shape==='rectangular') noteText = 'Rectangular section — velocity uses actual free area; friction uses hydraulic diameter.';
    if(shape==='oval') noteText = 'Flat oval duct — stadium-shaped cross-section (rectangle with semicircular ends); velocity uses actual free area, friction uses hydraulic diameter.';
    $(prefix+'-note-shape').textContent = noteText;
    toggleCustomDia();
  }
  /* ---- what to do when it fails: find the nearest size that passes, then list the options ---- */
  function checkSize(A, Dh, Q, rho, nu, eps, lim){
    const v=Q/A, Re=v*Dh/nu, f=colebrookWhite(Re,eps/Dh), dp=f*(rho*v*v)/(2*Dh);
    return {v, dp, ok: v<=lim.vmax && dp<=lim.dpmax && !(lim.vmin && v<lim.vmin)};
  }
  function nearestPassing(Q, rho, nu, eps, lim, tooBig){
    const isMetric = state.units==='metric', dimU = isMetric ? ' mm' : ' in';
    const show = mm => isMetric ? Math.round(mm)+' mm' : (mm/25.4).toFixed(2)+' in';
    if(state.shape==='circular'){
      const cur=selectedDiameterMm(); const list=tooBig ? DIAMETERS.slice().reverse().filter(d=>d<cur) : DIAMETERS.filter(d=>d>cur);
      for(const mm of list){ const D=mm/1000; const r=checkSize(Math.PI*D*D/4, D, Q, rho, nu, eps, lim); if(r.ok) return 'Ø'+show(mm)+' ('+r.v.toFixed(2)+' m/s, '+r.dp.toFixed(r.dp<10?2:0)+' Pa/m)'; }
      return null;
    }
    const step = isMetric ? 25 : 1;
    if(state.shape==='rectangular'){
      const w=parseFloat($(prefix+'-width').value), h0=parseFloat($(prefix+'-height').value); if(!w||!h0) return null;
      for(let k=1;k<=80;k++){ const h=h0+(tooBig?-1:1)*k*step; if(h<=0) break; const W=isMetric?w/1000:w*0.0254, H=isMetric?h/1000:h*0.0254; const r=checkSize(W*H,(2*W*H)/(W+H),Q,rho,nu,eps,lim); if(r.ok) return w+'×'+h+dimU+' ('+r.v.toFixed(2)+' m/s, '+r.dp.toFixed(r.dp<10?2:0)+' Pa/m)'; }
      return null;
    }
    const a=parseFloat($(prefix+'-major').value), b0=parseFloat($(prefix+'-minor').value); if(!a||!b0) return null;
    for(let k=1;k<=80;k++){ const b=b0+(tooBig?-1:1)*k*step; if(b<=0||b>a) break; const Am=isMetric?a/1000:a*0.0254, Bm=isMetric?b/1000:b*0.0254; const A=(Math.PI/4)*Bm*Bm+Bm*(Am-Bm), P=Math.PI*Bm+2*(Am-Bm); const r=checkSize(A,4*A/P,Q,rho,nu,eps,lim); if(r.ok) return a+'×'+b+dimU+' ('+r.v.toFixed(2)+' m/s, '+r.dp.toFixed(r.dp<10?2:0)+' Pa/m)'; }
    return null;
  }
  function adviceList(v, dpdl, lim, Q, rho, nu, eps, epsMm){
    const air = fixedFluid==='air', thing = air ? 'duct' : 'pipe';
    const tooBig = !!(lim.vmin && v<lim.vmin) && v<=lim.vmax && dpdl<=lim.dpmax;
    const tips=[];
    const next = nearestPassing(Q, rho, nu, eps, lim, tooBig);
    if(!tooBig){
      const ratioV = v/lim.vmax, ratioP = dpdl/lim.dpmax;
      tips.push('<b>Increase the '+thing+' size.</b> '+(next ? 'Nearest size that passes: <b>'+next+'</b>.' : 'No size in the list passes at this flow - it needs to be split.'));
      tips.push('<b>Reduce the flow through this run.</b> Split it into two or more branches, or check the design flow itself'+(air ? ' (l/s per person or ACH from TGD F / CIBSE Guide A). 10 % less flow is 10 % less velocity and about 19 % less Pa/m (Δp ∝ v²)' : ' (apply diversity - use the loading-units panel instead of summing every outlet). 10 % less flow is 10 % less velocity and about 19 % less Pa/m (Δp ∝ v²)')+'.');
      if(ratioP>1 && ratioV<=1) tips.push('<b>Pressure drop is what governs</b> (velocity is fine). A smoother material cuts it: '+(air ? 'spiral or longitudinal-seam galvanised instead of flexible or duct board' : 'copper or plastic instead of steel')+' - roughness here is '+epsMm+' mm. Or accept it and pay in '+(air?'fan':'pump')+' energy - CIBSE B1 §1.A1.3 / Guide B2 say not to.');
      if(ratioV>1 && ratioP<=1) tips.push('<b>Velocity is what governs</b> (Pa/m is fine). This is a noise / erosion limit, so the only real fixes are a bigger section or less flow - a smoother material won\'t help.');
      if(air && state.shape==='rectangular') tips.push('<b>Keep the aspect ratio under 4:1</b> when you widen it - free area sets velocity, so a wider, not taller, duct is usually the easier fit in a ceiling void.');
      if(air && state.shape==='circular') tips.push('<b>Or swap to rectangular / flat oval</b> of the same free area if the void height is the problem.');
      if(!air && ratioV>1 && lim.vmax<=2.0) tips.push('<b>Check the limit applies:</b> 2.0 m/s is the distribution limit (BS EN 806-3 cl. 4.4) - a short final connection to one fitting is allowed 4.0 m/s under the same clause.');
      if(!air) tips.push('<b>Check the limit basis</b> - '+lim.standard+': '+lim.preset+'. Switch standard above if the project spec cites a different one.');
    } else {
      tips.push('<b>Drop a size.</b> Velocity '+v.toFixed(2)+' m/s is below the '+lim.vmin+' m/s minimum, so air and dirt will settle in this '+thing+'. '+(next ? 'Nearest size that passes: <b>'+next+'</b>.' : 'No smaller size in the list passes - check the flow.'));
      tips.push('<b>Or raise the flow</b> - this leg may be carrying too little of the circuit; check the flow split and balancing.');
      tips.push('<b>If the size must stay,</b> put automatic air vents at the high points and a dirt separator at the low point / plant return (CIBSE B1 §1.A1.3).');
    }
    return tips;
  }
  function colebrookWhite(re, relRough){
    if(re<2300) return 64/re;
    let f=0.02;
    for(let i=0;i<40;i++){
      const rhs=-2*Math.log10(relRough/3.7+2.51/(re*Math.sqrt(f)));
      const fNew=1/(rhs*rhs);
      if(Math.abs(fNew-f)<1e-10){f=fNew;break;}
      f=fNew;
    }
    return f;
  }
  function calculate(){
    const isMetric = state.units==='metric';
    const tempC = parseFloat($(prefix+'-temp').value);
    const {rho,nu} = getFluidProps(fixedFluid, tempC);
    const matIdx = parseInt($(prefix+'-material').value||0);
    const epsMm = materials[fixedFluid][matIdx].eps;
    const eps = epsMm/1000;
    $(prefix+'-fluid-note').textContent = 'At '+(isNaN(tempC)?20:tempC)+'°C: ρ='+rho.toFixed(1)+' kg/m³, μ='+(nu*rho*1e6).toFixed(1)+'×10⁻⁶ Pa·s (interpolated from standard tables).';

    let flowRaw = parseFloat($(prefix+'-flow').value);
    const unitIdx = parseInt($(prefix+'-flow-unit-select').value||0);
    const flowUnit = currentFlowUnits()[unitIdx] || currentFlowUnits()[0];
    let Q = flowRaw*flowUnit.factor;

    let Dh, A;
    if(state.shape==='circular'){
      let d=selectedDiameterMm(); // always mm
      const D = d/1000;
      A=Math.PI*D*D/4; Dh=D;
    } else if(state.shape==='oval'){
      let maj=parseFloat($(prefix+'-major').value), min=parseFloat($(prefix+'-minor').value);
      const Amaj = isMetric ? maj/1000 : maj*0.0254;
      const Bmin = isMetric ? min/1000 : min*0.0254;
      // flat oval (stadium shape): rectangle with semicircular ends
      A = (Math.PI/4)*Bmin*Bmin + Bmin*(Amaj-Bmin);
      const perimeter = Math.PI*Bmin + 2*(Amaj-Bmin);
      Dh = 4*A/perimeter;
    } else {
      let w=parseFloat($(prefix+'-width').value), h=parseFloat($(prefix+'-height').value);
      const W = isMetric ? w/1000 : w*0.0254;
      const H = isMetric ? h/1000 : h*0.0254;
      A=W*H; Dh=(2*W*H)/(W+H);
    }
    if(!Q||!A||Q<=0||A<=0){
      [prefix+'-out-velocity',prefix+'-out-pressure',prefix+'-out-dh',prefix+'-out-re'].forEach(id=>$(id).textContent='–');
      $(prefix+'-out-regime').innerHTML=''; $(prefix+'-verdict-h').textContent='Enter a flow rate'; $(prefix+'-verdict-s').textContent=''; $(prefix+'-vizpanel').classList.remove('pass','fail'); $(prefix+'-fixes').style.display='none'; drawViz(0,true,0); return;
    }
    const v=Q/A; const Re=v*Dh/nu; const relRough=eps/Dh;
    const f=colebrookWhite(Re,relRough); const dpdl=f*(rho*v*v)/(2*Dh);

    let velOut,velUnit,dpOut,dpUnit,dhOut,dhUnit;
    if(isMetric){
      velOut=v.toFixed(2); velUnit='m/s'; dpOut=dpdl.toFixed(2); dpUnit='Pa/m';
      dhOut=(Dh*1000).toFixed(1); dhUnit='mm';
    } else if(fixedFluid==='air'){
      velOut=(v*196.850).toFixed(0); velUnit='ft/min';
      dpOut=((dpdl*30.48)/249.089).toFixed(3); dpUnit='in.wg/100ft';
      dhOut=(Dh/0.0254).toFixed(2); dhUnit='in';
    } else {
      velOut=(v*3.28084).toFixed(2); velUnit='ft/s';
      dpOut=((dpdl*30.48)/6894.76).toFixed(4); dpUnit='psi/100ft';
      dhOut=(Dh/0.0254).toFixed(2); dhUnit='in';
    }
    $(prefix+'-out-velocity').innerHTML=velOut+'<span class="u">'+velUnit+'</span>';
    $(prefix+'-out-pressure').innerHTML=dpOut+'<span class="u">'+dpUnit+'</span>';
    $(prefix+'-out-dh').innerHTML=dhOut+'<span class="u">'+dhUnit+'</span>';
    $(prefix+'-out-re').textContent=Math.round(Re).toLocaleString();

    let regimeLabel,regimeClass;
    if(Re<2300){regimeLabel='Laminar';regimeClass='laminar';}
    else if(Re<4000){regimeLabel='Transitional';regimeClass='transitional';}
    else {regimeLabel='Turbulent';regimeClass='turbulent';}
    $(prefix+'-out-regime').innerHTML='<span class="regime '+regimeClass+'">'+regimeLabel+'</span>';

    /* ---- check against design criteria ---- */
    const lim = currentLimits();
    const fails=[];
    if(v>lim.vmax) fails.push('velocity '+v.toFixed(2)+' m/s is over the '+lim.vmax+' m/s limit');
    if(dpdl>lim.dpmax) fails.push('pressure drop '+dpdl.toFixed(dpdl<10?2:0)+' Pa/m is over the '+lim.dpmax+' Pa/m limit');
    if(lim.vmin && v<lim.vmin) fails.push('velocity '+v.toFixed(2)+' m/s is below the '+lim.vmin+' m/s minimum - air and dirt will settle');
    const pass = fails.length===0;
    const vp=$(prefix+'-vizpanel'), vd=$(prefix+'-verdict');
    vp.classList.toggle('fail',!pass); vp.classList.toggle('pass',pass);
    $(prefix+'-verdict-h').textContent = pass ? 'Within limits' : ((v>lim.vmax||dpdl>lim.dpmax) ? 'Fails - pipe too small' : 'Fails - pipe too big');
    if(fixedFluid==='air') $(prefix+'-verdict-h').textContent = pass ? 'Within limits' : 'Fails - duct too small';
    $(prefix+'-verdict-s').textContent = pass
      ? (v.toFixed(2)+' m/s of '+lim.vmax+' m/s allowed, '+dpdl.toFixed(dpdl<10?2:0)+' Pa/m of '+lim.dpmax+' Pa/m allowed ('+lim.standard+': '+lim.preset+').')
      : fails.join('; ')+' ('+lim.standard+': '+lim.preset+').';
    const fx=$(prefix+'-fixes');
    if(pass){ fx.innerHTML=''; fx.style.display='none'; }
    else { fx.innerHTML='<li class="fxh">What to do</li>'+adviceList(v, dpdl, lim, Q, rho, nu, eps, epsMm).map(t=>'<li>'+t+'</li>').join(''); fx.style.display='block'; }
    $(prefix+'-out-velocity').classList.toggle('bad', v>lim.vmax || (lim.vmin&&v<lim.vmin));
    $(prefix+'-out-pressure').classList.toggle('bad', dpdl>lim.dpmax);
    drawViz(v, pass, Re);
    window['_'+prefix+'Last'] = {velOut,velUnit,dpOut,dpUnit,dhOut,dhUnit,Re:Math.round(Re),regimeLabel,pass,fails,lim,demand:(typeof demandMode!=='undefined'&&demandMode==='lu')?{lu:$(prefix+'-lu-total').textContent,q:$(prefix+'-lu-flow').textContent.replace(/l\/s$/,'')}:null};
  }
  function drawViz(v, pass, Re){
    const host=$(prefix+'-viz'); if(!host) return;
    const P=prefix, W=760, H=270;
    const col = pass ? {a:'#0f5fd6', b:'#2f9fe6', c:'#8fe3f5', d:'#dffbff', glow:'#4fd3ea'} : {a:'#b3121c', b:'#ff3b3b', c:'#ff9a7a', d:'#ffe3d6', glow:'#ff5a4e'};
    const clampedV=Math.max(0.15,Math.min(v||0,30));
    const dur = v>0 ? Math.max(0.35, 4.2/Math.pow(clampedV,0.75)) : 0;
    const turbulent = Re>4000;
    const isPipe = fixedFluid==='water' || state.shape==='circular' || state.shape==='oval';
    const boreMm = currentBoreMm();
    const copper = isCopperLike() && fixedFluid==='water';
    const defs = `
      <defs>
        <linearGradient id="${P}-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3d4956"/><stop offset=".12" stop-color="#d8e0e7"/><stop offset=".28" stop-color="#f4f7f9"/><stop offset=".45" stop-color="#9aa7b4"/><stop offset=".7" stop-color="#4b5764"/><stop offset=".9" stop-color="#232c36"/><stop offset="1" stop-color="#3a4654"/>
        </linearGradient>
        <linearGradient id="${P}-copper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a2414"/><stop offset=".12" stop-color="#f0b48c"/><stop offset=".28" stop-color="#ffd9bd"/><stop offset=".45" stop-color="#c8734a"/><stop offset=".7" stop-color="#7a3c22"/><stop offset=".9" stop-color="#3a1a0d"/><stop offset="1" stop-color="#5a2c18"/>
        </linearGradient>
        <linearGradient id="${P}-galv" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c7d0d8"/><stop offset=".35" stop-color="#9eabb8"/><stop offset=".7" stop-color="#6d7b89"/><stop offset="1" stop-color="#4a5764"/>
        </linearGradient>
        <linearGradient id="${P}-galvtop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset=".5" stop-color="#c9d3dc"/><stop offset="1" stop-color="#a5b2bf"/></linearGradient>
        <linearGradient id="${P}-galvside" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a6875"/><stop offset="1" stop-color="#2e3944"/></linearGradient>
        <linearGradient id="${P}-bore" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05080c"/><stop offset=".5" stop-color="#141c26"/><stop offset="1" stop-color="#03060a"/></linearGradient>
        <linearGradient id="${P}-fluid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${col.d}" stop-opacity=".95"/><stop offset=".12" stop-color="${col.c}"/><stop offset=".5" stop-color="${col.b}"/><stop offset="1" stop-color="${col.a}"/>
        </linearGradient>
        <linearGradient id="${P}-fluidcap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col.c}"/><stop offset="1" stop-color="${col.a}"/></linearGradient>
        <linearGradient id="${P}-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col.glow}" stop-opacity="0"/><stop offset="1" stop-color="${col.glow}" stop-opacity=".55"/></linearGradient>
        <linearGradient id="${P}-sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <radialGradient id="${P}-room" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#1b2735"/><stop offset="1" stop-color="#0a1017"/></radialGradient>
        <pattern id="${P}-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity=".05"/></pattern>
        <filter id="${P}-glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="${P}-soft" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="2.2"/></filter>
        <filter id="${P}-blur8" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
        <filter id="${P}-shadow" x="-10%" y="-40%" width="120%" height="200%"><feDropShadow dx="0" dy="18" stdDeviation="12" flood-color="#000" flood-opacity=".6"/></filter>
        <clipPath id="${P}-cut"><rect x="236" y="40" width="288" height="180"/></clipPath>
        <clipPath id="${P}-cutrect"><rect x="236" y="62" width="288" height="140"/></clipPath>
        <clipPath id="${P}-body"><rect x="64" y="0" width="616" height="${H}"/></clipPath>
        <clipPath id="${P}-face"><rect x="58" y="0" width="582" height="${H}"/></clipPath>
      </defs>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${P}-room)"/>
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${P}-grid)"/>
      <ellipse cx="380" cy="${H-8}" rx="360" ry="22" fill="${col.glow}" opacity="${pass?.10:.18}" filter="url(#${P}-blur8)"/>`;
    const body = copper ? `url(#${P}-copper)` : `url(#${P}-steel)`;
    let svg='';
    if(isPipe){
      const cy=130, ry=state.shape==='oval'?36:50, rx=state.shape==='oval'?22:17, x0=64, x1=696;
      let flow='';
      if(v>0){
        for(let i=0;i<6;i++){
          const y=cy-36+i*14.5; const d=(dur*(1+i*0.05)).toFixed(2); const delay=(-i*0.31*dur).toFixed(2);
          flow+=`<line x1="240" y1="${y}" x2="520" y2="${y}" stroke="${col.d}" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="22 30" class="stream" style="animation-duration:${d}s;animation-delay:${delay}s"/>`;
        }
        for(let i=0;i<18;i++){
          const y=cy-40+((i*23)%80); const r=1.6+(i%4)*.8; const d=(dur*(0.8+((i*7)%10)/26)).toFixed(2); const delay=(-(i*0.57)%1*dur).toFixed(2);
          const jitter = turbulent ? `<animate attributeName="cy" values="${y};${y+(i%2?7:-7)};${y}" dur="${(0.45+i%3*0.2).toFixed(2)}s" repeatCount="indefinite"/>` : '';
          flow+=`<circle cx="0" cy="${y}" r="${r}" fill="${col.d}" opacity=".85" class="part" style="animation-duration:${d}s;animation-delay:${delay}s">${jitter}</circle>`;
        }
        if(!pass){ for(let i=0;i<8;i++){ const x=250+i*34; flow+=`<circle cx="${x}" cy="${cy+30}" r="3" fill="#fff" opacity=".7"><animate attributeName="cy" values="${cy+30};${cy-36}" dur="${(0.6+i%3*0.25).toFixed(2)}s" begin="${(i*0.13).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="${(0.6+i%3*0.25).toFixed(2)}s" begin="${(i*0.13).toFixed(2)}s" repeatCount="indefinite"/></circle>`; } }
      }
      const hanger = x => `<rect x="${x-2}" y="0" width="4" height="${cy-ry-12}" fill="#8a97a4"/><path d="M${x-30} ${cy-ry-12} h60 v8 h-60 z" fill="#5c6a78" stroke="#0b1016" stroke-width="1.5"/>`;
      const strap = x => `<rect x="${x-8}" y="${cy-ry-5}" width="16" height="${ry*2+10}" rx="4" fill="#6f7d8b" stroke="#0b1016" stroke-width="1.5"/><rect x="${x-3}" y="${cy-ry-5}" width="3" height="${ry*2+10}" fill="#fff" opacity=".2"/>`;
      const flange = x => `<rect x="${x}" y="${cy-ry-9}" width="30" height="${ry*2+18}" rx="6" fill="${body}" stroke="#0b1016" stroke-width="1.5"/><rect x="${x+8}" y="${cy-ry-9}" width="3" height="${ry*2+18}" fill="#000" opacity=".25"/><rect x="${x+19}" y="${cy-ry-9}" width="3" height="${ry*2+18}" fill="#fff" opacity=".18"/>`;
      svg = `
        ${hanger(150)}${hanger(610)}
        <g filter="url(#${P}-shadow)"><rect x="${x0}" y="${cy-ry}" width="${x1-x0}" height="${ry*2}" fill="${body}"/></g>
        ${strap(150)}${strap(610)}
        <rect x="${x0}" y="${cy+ry-14}" width="${x1-x0}" height="14" fill="url(#${P}-rim)"/>
        <g clip-path="url(#${P}-cut)" class="scrollflow">
          <rect x="236" y="${cy-ry}" width="288" height="${ry*2}" fill="url(#${P}-bore)"/>
          <rect x="236" y="${cy-ry+5}" width="288" height="${ry*2-10}" rx="3" fill="url(#${P}-fluid)" filter="url(#${P}-glow)"/>
          <rect x="236" y="${cy-ry+5}" width="288" height="12" fill="#fff" opacity=".35" filter="url(#${P}-soft)"/>
          ${flow}
          <rect x="236" y="${cy+ry-14}" width="288" height="9" fill="#000" opacity=".35" filter="url(#${P}-soft)"/>
        </g>
        <path d="M236 ${cy-ry} v${ry*2}" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/>
        <path d="M524 ${cy-ry} v${ry*2}" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/>
        <path d="M236 ${cy-ry} v${ry*2} M524 ${cy-ry} v${ry*2}" stroke="#0b1016" stroke-width="1"/>
        ${flange(196)}${flange(534)}
        <ellipse cx="${x1}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${body}" stroke="#0b1016" stroke-width="2"/>
        <ellipse cx="${x1}" cy="${cy}" rx="${rx-5}" ry="${ry-7}" fill="url(#${P}-bore)"/>
        <ellipse cx="${x1}" cy="${cy}" rx="${rx-6}" ry="${ry-8}" fill="url(#${P}-fluidcap)" filter="url(#${P}-glow)"/>
        <ellipse cx="${x1}" cy="${cy-ry*0.55}" rx="${rx-9}" ry="${ry*0.18}" fill="#fff" opacity=".5"/>
        <ellipse cx="${x0}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0a0f14"/>
        <ellipse cx="${x0}" cy="${cy}" rx="${rx-3}" ry="${ry-5}" fill="${body}"/>
        <rect x="${x0}" y="${cy-ry+7}" width="${x1-x0}" height="6" fill="#fff" opacity=".28" filter="url(#${P}-soft)"/>
        <g clip-path="url(#${P}-body)"><rect x="${x0}" y="${cy-ry}" width="140" height="${ry*2}" fill="url(#${P}-sweep)" class="sweep"/></g>
        <!-- bore callout -->
        <path d="M${x1+8} ${cy-ry} h22 M${x1+8} ${cy+ry} h22 M${x1+20} ${cy-ry} v${ry*2}" stroke="#8fa0b3" stroke-width="1" fill="none"/>
        <path d="M${x1+20} ${cy-ry} l-3 8 h6 z M${x1+20} ${cy+ry} l-3 -8 h6 z" fill="#8fa0b3"/>
        <text x="${x1+8}" y="${cy+ry+26}" fill="#c9d3dd" font-family="IBM Plex Mono, monospace" font-size="13" text-anchor="middle">${isFinite(boreMm)?'Ø'+Math.round(boreMm)+' mm':''}</text>`;
    } else {
      const y0=70, hh=130, x0=58, x1=640, dx=54, dy=-38;
      let flow='';
      if(v>0){
        for(let i=0;i<5;i++){
          const y=y0+18+i*23; const d=(dur*(1+i*0.05)).toFixed(2); const delay=(-i*0.33*dur).toFixed(2);
          flow+=`<path d="M240 ${y} h280" stroke="${col.d}" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="28 28" class="stream" style="animation-duration:${d}s;animation-delay:${delay}s"/>`;
          flow+=`<path d="M0 ${y} l-14 -6 v12 z" fill="${col.d}" opacity=".9" class="part" style="animation-duration:${d}s;animation-delay:${delay}s"/>`;
        }
        for(let i=0;i<12;i++){
          const y=y0+12+((i*29)%104); const r=1.4+(i%3)*.7; const d=(dur*(0.8+((i*5)%9)/22)).toFixed(2); const delay=(-(i*0.53)%1*dur).toFixed(2);
          const jitter = turbulent ? `<animate attributeName="cy" values="${y};${y+(i%2?8:-8)};${y}" dur="${(0.45+i%3*0.18).toFixed(2)}s" repeatCount="indefinite"/>` : '';
          flow+=`<circle cx="0" cy="${y}" r="${r}" fill="${col.d}" opacity=".7" class="part" style="animation-duration:${d}s;animation-delay:${delay}s">${jitter}</circle>`;
        }
      }
      const stiff = x => `<path d="M${x} ${y0} L${x+dx} ${y0+dy}" stroke="#0b1016" stroke-opacity=".5" stroke-width="2"/><rect x="${x-5}" y="${y0-4}" width="10" height="${hh+8}" fill="url(#${P}-galvtop)" stroke="#0b1016" stroke-width="1.2"/>${[0,1,2,3,4,5].map(k=>`<circle cx="${x}" cy="${y0+12+k*22}" r="1.6" fill="#2b3642"/>`).join('')}`;
      const trapeze = x => `<rect x="${x-70}" y="0" width="3" height="${y0+dy-4}" fill="#8a97a4"/><rect x="${x+70}" y="0" width="3" height="${y0+dy-4}" fill="#8a97a4"/><path d="M${x-78} ${y0+dy-6} h156 v8 h-156 z" fill="#5c6a78" stroke="#0b1016" stroke-width="1.5"/>`;
      svg = `
        ${trapeze(190)}${trapeze(560)}
        <g filter="url(#${P}-shadow)">
          <path d="M${x0} ${y0} L${x0+dx} ${y0+dy} L${x1+dx} ${y0+dy} L${x1} ${y0} Z" fill="url(#${P}-galvtop)"/>
          <rect x="${x0}" y="${y0}" width="${x1-x0}" height="${hh}" fill="url(#${P}-galv)"/>
          <path d="M${x1} ${y0} L${x1+dx} ${y0+dy} L${x1+dx} ${y0+dy+hh} L${x1} ${y0+hh} Z" fill="url(#${P}-galvside)"/>
        </g>
        <rect x="${x0}" y="${y0+hh-12}" width="${x1-x0}" height="12" fill="url(#${P}-rim)"/>
        ${stiff(150)}${stiff(590)}
        <path d="M${x0+90} ${y0} L${x0+90+dx} ${y0+dy} M${x0+300} ${y0} L${x0+300+dx} ${y0+dy} M${x0+450} ${y0} L${x0+450+dx} ${y0+dy}" stroke="#0b1016" stroke-opacity=".3" stroke-width="1.2"/>
        <g clip-path="url(#${P}-cutrect)" class="scrollflow">
          <rect x="236" y="${y0}" width="288" height="${hh}" fill="url(#${P}-bore)"/>
          <rect x="236" y="${y0+6}" width="288" height="${hh-12}" fill="url(#${P}-fluid)" opacity=".5" filter="url(#${P}-glow)"/>
          ${flow}
        </g>
        <rect x="236" y="${y0}" width="288" height="${hh}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5"/>
        <path d="M${x1+7} ${y0+8} L${x1+dx-7} ${y0+dy+8} L${x1+dx-7} ${y0+dy+hh-8} L${x1+7} ${y0+hh-8} Z" fill="url(#${P}-bore)"/>
        <path d="M${x1+9} ${y0+11} L${x1+dx-9} ${y0+dy+11} L${x1+dx-9} ${y0+dy+hh-11} L${x1+9} ${y0+hh-11} Z" fill="url(#${P}-fluidcap)" filter="url(#${P}-glow)" opacity=".92"/>
        <rect x="${x0}" y="${y0+5}" width="${x1-x0}" height="4" fill="#fff" opacity=".25" filter="url(#${P}-soft)"/>
        <g clip-path="url(#${P}-face)"><rect x="${x0}" y="${y0}" width="140" height="${hh}" fill="url(#${P}-sweep)" class="sweep"/></g>
        <path d="M${x1+dx+8} ${y0+dy} h20 M${x1+dx+8} ${y0+dy+hh} h20 M${x1+dx+18} ${y0+dy} v${hh}" stroke="#8fa0b3" stroke-width="1" fill="none"/>
        <text x="${x1+dx/2+4}" y="${y0+hh+26}" text-anchor="middle" fill="#c9d3dd" font-family="IBM Plex Mono, monospace" font-size="12">${(()=>{const im=state.units==='metric'; const w=$(prefix+'-width').value, hgt=$(prefix+'-height').value; return w&&hgt? w+'×'+hgt+(im?' mm':' in'):'';})()}</text>`;
    }
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${isPipe?'Pipe':'Duct'} section showing ${pass?'flow within limits':'flow exceeding limits'}">${defs}${svg}</svg>`;
  }
  function generateTable(){
    const isMetric = state.units==='metric';
    const tempC = parseFloat($(prefix+'-temp').value);
    const {rho,nu} = getFluidProps(fixedFluid, tempC);
    const matIdx = parseInt($(prefix+'-material').value||0);
    const eps = materials[fixedFluid][matIdx].eps/1000;
    let flowRaw = parseFloat($(prefix+'-flow').value);
    const unitIdx = parseInt($(prefix+'-flow-unit-select').value||0);
    const flowUnit = currentFlowUnits()[unitIdx] || currentFlowUnits()[0];
    const Q = flowRaw*flowUnit.factor;
    if(!Q||Q<=0) return;
    let baseDmm;
    if(state.shape==='circular'){
      baseDmm = selectedDiameterMm(); // always mm
    } else if(state.shape==='oval'){
      baseDmm = parseFloat($(prefix+'-major').value) * (isMetric?1:25.4);
    } else {
      baseDmm = parseFloat($(prefix+'-width').value) * (isMetric?1:25.4);
    }
    if(!baseDmm) return;
    const sizesMm = [0.5,0.65,0.8,1,1.25,1.5,2,2.5,3].map(m=>Math.round(baseDmm*m));
    const tbody = $(prefix+'-table-body');
    tbody.innerHTML='';
    sizesMm.forEach(dmm=>{
      const D = dmm/1000;
      const A = Math.PI*D*D/4;
      const v = Q/A;
      const Re = v*D/nu;
      const f = colebrookWhite(Re, eps/D);
      const dpdl = f*(rho*v*v)/(2*D);
      let regime = Re<2300?'Laminar':(Re<4000?'Transitional':'Turbulent');
      const tr=document.createElement('tr');
      tr.innerHTML = '<td>'+dmm+' mm</td><td>'+v.toFixed(2)+' m/s</td><td>'+dpdl.toFixed(2)+' Pa/m</td><td>'+Math.round(Re).toLocaleString()+'</td><td>'+regime+'</td>';
      tbody.appendChild(tr);
    });
    $(prefix+'-table').style.display='table';
  }
  function downloadPdf(){
    if(!Pro.require()) return;
    const last = window['_'+prefix+'Last'];
    const title = fixedFluid==='water' ? 'Water Services - Pipe Sizing' : 'Ventilation - Duct Sizing';
    const hd = Pro.header();
    const w = window.open('', '_blank');
    if(!w) return;
    const g=id=>{ const el=$(prefix+'-'+id); return el ? (el.tagName==='SELECT' ? el.options[el.selectedIndex].text : el.value) : ''; };
    const shape = state.shape, isMetric = state.units==='metric';
    const inputs = [['Fluid', fixedFluid==='water'?'Water':'Air'], ['Temperature', g('temp')+' °C'],
      ['Flow rate', g('flow')+' '+g('flow-unit-select')], ['Material / roughness', g('material')],
      shape==='circular' ? [fixedFluid==='water'?'Internal diameter':'Diameter', (Math.round(selectedDiameterMm()*10)/10)+' mm'] : shape==='oval' ? ['Flat oval (major × minor)', g('major')+' × '+g('minor')+(isMetric?' mm':' in')] : ['Rectangular (W × H)', g('width')+' × '+g('height')+(isMetric?' mm':' in')]];
    let tableRows = '';
    const tbody = $(prefix+'-table-body');
    if(tbody && tbody.children.length){
      tableRows = '<h3>Sizing table</h3><table><tr><th>Diameter</th><th>Velocity</th><th>Pressure drop</th><th>Reynolds</th><th>Regime</th></tr>';
      Array.from(tbody.children).forEach(tr=>{ tableRows += '<tr>'+Array.from(tr.children).map(td=>'<td>'+td.textContent+'</td>').join('')+'</tr>'; });
      tableRows += '</table>';
    }
    const esc=s=>String(s||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    w.document.write('<html><head><title>'+esc(hd.ref||title)+'</title><style>'
      +'body{font-family:Arial,Helvetica,sans-serif;padding:28px 34px;color:#111;font-size:13px;}'
      +'.hdr{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px 18px;border:1px solid #333;padding:10px 12px;margin:10px 0 18px;}'
      +'.hdr b{display:block;font-size:10px;color:#666;text-transform:uppercase;letter-spacing:.06em;} h1{font-size:18px;margin:0;} .brand{color:#666;font-size:11px;}'
      +'h3{font-size:13px;margin:18px 0 6px;border-bottom:1px solid #999;padding-bottom:3px;} table{border-collapse:collapse;width:100%;} td,th{border:1px solid #bbb;padding:5px 9px;text-align:left;font-size:12px;} th{background:#eee;}'
      +'.res td:first-child{width:40%;color:#444;} .foot{color:#777;font-size:10px;margin-top:24px;} .sig{display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;margin-top:26px;} .sig div{border-top:1px solid #333;padding-top:4px;font-size:10px;color:#555;}'
      +'</style></head><body>'
      + '<div class="brand">bsmadeezbyjez.com - engineering calculators</div><h1>'+title+'</h1>'
      + '<div class="hdr"><div><b>Project</b>'+esc(hd.project)+'</div><div><b>Reference</b>'+esc(hd.ref)+'</div><div><b>Engineer</b>'+esc(hd.eng)+'</div><div><b>Revision</b>'+esc(hd.rev)+'</div>'
      + '<div><b>Date</b>'+new Date().toLocaleDateString()+'</div><div><b>Method</b>Darcy-Weisbach + Colebrook-White</div><div><b>Source</b>CIBSE Guide C</div><div><b>Sheet</b>'+esc(hd.ref?hd.ref+' / 1':'1')+'</div></div>'
      + '<h3>Inputs</h3><table class="res">'+inputs.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>').join('')+'</table>'
      + (last ? ('<h3>Results</h3><table class="res"><tr><td>Velocity</td><td>'+last.velOut+' '+last.velUnit+'</td></tr><tr><td>Pressure drop</td><td>'+last.dpOut+' '+last.dpUnit+'</td></tr><tr><td>Hydraulic diameter</td><td>'+last.dhOut+' '+last.dhUnit+'</td></tr><tr><td>Reynolds number</td><td>'+last.Re.toLocaleString()+' ('+last.regimeLabel+')</td></tr></table>'
      + (last&&last.demand ? '<h3>Demand</h3><table class="res"><tr><td>Basis</td><td>Loading units (BS 8558 / BS 6700)</td></tr><tr><td>Total loading units</td><td>'+esc(last.demand.lu)+'</td></tr><tr><td>Design flow (diversified)</td><td>'+esc(last.demand.q)+' l/s</td></tr></table>' : '')
      + '<h3>Design criteria</h3><table class="res"><tr><td>Standard</td><td>'+esc(last.lim.standard)+'</td></tr><tr><td>Basis</td><td>'+esc(last.lim.preset)+'</td></tr><tr><td>Limits</td><td>max '+last.lim.vmax+' m/s, max '+last.lim.dpmax+' Pa/m'+(last.lim.vmin?', min '+last.lim.vmin+' m/s':'')+'</td></tr><tr><td>Check</td><td><b style="color:'+(last.pass?'#0a7d3b':'#b3261e')+'">'+(last.pass?'PASS - within limits':'FAIL - '+esc(last.fails.join('; ')))+'</b></td></tr></table>') : '')
      + tableRows
      + '<div class="sig"><div>Prepared by</div><div>Checked by</div><div>Approved by</div></div>'
      + '<p class="foot">Friction factor from Colebrook-White (iterative). Fluid properties interpolated from standard tables. This sheet supports design; the responsible engineer verifies it against project requirements and the relevant code.</p>'
      + '</body></html>');
    w.document.close();
    setTimeout(()=>w.print(), 300);
  }
  function onStateChange(){ populateMaterials(); populateFlowUnits(); updateUnitLabels(); toggleShapeFields(); calculate(); }

  populateMaterials(); populateFlowUnits(); updateUnitLabels(); toggleShapeFields();
  [prefix+'-flow',prefix+'-width',prefix+'-height',prefix+'-major',prefix+'-minor',prefix+'-temp'].forEach(id=>{ const el=$(id); if(el) el.addEventListener('input',calculate); });
  const isRule=()=>{ const p=currentPreset(); return p.vmax===null||p.vmax==='bs6700t'; };
  $(prefix+'-diameter').addEventListener('change',()=>{ toggleCustomDia(); if(isRule()) applyPreset(); calculate(); });
  $(prefix+'-diameter-custom').addEventListener('input',()=>{ if(isRule()) applyPreset(); calculate(); });
  $(prefix+'-material').addEventListener('change',()=>{ if(isRule()) applyPreset(); calculate(); });
  $(prefix+'-temp').addEventListener('input',()=>{ if(isRule()) applyPreset(); });
  $(prefix+'-flow-unit-select').addEventListener('change',calculate);
  $(prefix+'-gen-table').addEventListener('click',generateTable);
  $(prefix+'-pdf').addEventListener('click',downloadPdf);
  calculate();
}

$('ws-container').innerHTML = sizingCalculatorHTML('ws','water');
createSizingCalculator('ws','water');
$('vt-container').innerHTML = sizingCalculatorHTML('vt','air');
createSizingCalculator('vt','air');

/* ================= CO2 BUILD-UP ================= */
(function(){
  function calc(){
    const vol=parseFloat($('co2-vol').value);
    const occ=parseFloat($('co2-occ').value);
    const activity=parseFloat($('co2-activity').value);
    const ach=parseFloat($('co2-ach').value);
    const cOut=parseFloat($('co2-out').value);
    if(!vol||!ach){ $('co2-out-steady').textContent='–'; $('co2-out-t95').textContent='–'; $('co2-viz').innerHTML=''; return; }
    const G = occ*activity; // L/s
    const Q = ach*vol/3600; // m3/s
    const ppmRise = Q>0 ? (G/Q)*1000 : 0;
    const steady = cOut+ppmRise;
    const t95 = Math.log(20)/ach; // hours
    $('co2-out-steady').innerHTML = steady.toFixed(0)+'<span class="u">ppm</span>';
    $('co2-out-t95').innerHTML = t95.toFixed(1)+'<span class="u">hrs</span>';

    // plot C(t) from 0 to ~1.2x t95
    const tMax = t95*1.2;
    const pts=[];
    const N=60;
    for(let i=0;i<=N;i++){
      const t=tMax*i/N;
      const c=cOut+ppmRise*(1-Math.exp(-ach*t));
      pts.push([t,c]);
    }
    const yMin=cOut, yMax=steady*1.02;
    const w=640,h=220,padL=60,padB=30,padT=10,padR=10;
    const xScale = t=> padL + (t/tMax)*(w-padL-padR);
    const yScale = c=> (h-padB) - ((c-yMin)/(yMax-yMin))*(h-padB-padT);
    let path = 'M '+pts.map(p=>xScale(p[0]).toFixed(1)+' '+yScale(p[1]).toFixed(1)).join(' L ');
    let gridLines='', yLabels='';
    for(let i=0;i<=4;i++){
      const yVal = yMin+(yMax-yMin)*i/4;
      const yPix = yScale(yVal);
      gridLines += '<line x1="'+padL+'" y1="'+yPix+'" x2="'+(w-padR)+'" y2="'+yPix+'" stroke="#2a3341" stroke-width="1"/>';
      yLabels += '<text x="'+(padL-8)+'" y="'+(yPix+4)+'" fill="#8b96a5" font-family="IBM Plex Mono" font-size="11" text-anchor="end">'+yVal.toFixed(0)+'</text>';
    }
    let xLabels='';
    for(let i=0;i<=2;i++){
      const xVal=tMax*i/2, xPix=xScale(xVal);
      xLabels+='<text x="'+xPix+'" y="'+(h-8)+'" fill="#8b96a5" font-family="IBM Plex Mono" font-size="11" text-anchor="middle">'+xVal.toFixed(1)+'h</text>';
    }
    const t95x = xScale(t95), t95y = yScale(cOut+ppmRise*0.95);
    $('co2-viz').innerHTML = gridLines+yLabels+xLabels
      + '<path d="'+path+'" fill="none" stroke="#ffab2e" stroke-width="2.5"/>'
      + '<line x1="'+t95x+'" y1="'+padT+'" x2="'+t95x+'" y2="'+(h-padB)+'" stroke="#5fd0e0" stroke-width="1.5" stroke-dasharray="4 4"/>'
      + '<circle cx="'+t95x+'" cy="'+t95y+'" r="4" fill="#5fd0e0"/>';
  }
  ['co2-vol','co2-occ','co2-ach','co2-out'].forEach(id=>$(id).addEventListener('input',calc));
  $('co2-activity').addEventListener('change',calc);
  calc();
})();

/* ================= AHU THERMAL LOAD ================= */
(function(){
  function satVaporPressure(tC){ return 610.94*Math.exp(17.625*tC/(tC+243.04)); } // Pa
  function humidityRatio(tC, rh){
    const pSat = satVaporPressure(tC);
    const pv = (rh/100)*pSat;
    return 0.622*pv/(101325-pv); // kg/kg dry air
  }
  function calc(){
    const vol=parseFloat($('ahu-vol').value);
    const ach=parseFloat($('ahu-ach').value);
    const loadKw=parseFloat($('ahu-load').value);
    const hrEff=parseFloat($('ahu-hreff').value);
    const hrMoisture=$('ahu-hrmoisture').checked;
    const tRoom=parseFloat($('ahu-troom').value);
    const rhRoom=parseFloat($('ahu-rhroom').value);
    const tSupMin=parseFloat($('ahu-tsupmin').value);
    const tSupMax=parseFloat($('ahu-tsupmax').value);
    const tOut=parseFloat($('ahu-tout').value);
    const rhOut=parseFloat($('ahu-rhout').value);
    if(!vol||!ach){ ['ahu-out-flow','ahu-out-tsup','ahu-out-sens','ahu-out-lat','ahu-out-total'].forEach(id=>$(id).textContent='–'); $('ahu-out-warn').innerHTML=''; return; }

    const Q = ach*vol/3600; // m3/s
    const rhoAir=1.2, cpAir=1.005; // kJ/kgK
    const massFlow = Q*rhoAir; // kg/s

    // temp after heat recovery
    const t1 = tOut + hrEff*(tRoom-tOut);

    // required supply temp to meet internal load at this airflow (+ve load = heating duty)
    let tSupplyReq = tRoom + (loadKw)/(massFlow*cpAir); // loadKw(kW)=massFlow(kg/s)*cp(kJ/kgK)*dT -> dT=load/(massFlow*cp)
    let warn = '';
    let tSupplyActual = tSupplyReq;
    if(tSupplyReq>tSupMax){ tSupplyActual=tSupMax; warn='<span class="regime warn">Load exceeds what this airflow can deliver within your max supply temp — increase airflow or add local heating.</span>'; }
    else if(tSupplyReq<tSupMin){ tSupplyActual=tSupMin; warn='<span class="regime warn">Required supply temp is below your min limit — increase airflow or add local cooling.</span>'; }
    else { warn='<span class="regime ok">Within supply temp limits</span>'; }

    const sensibleLoad = massFlow*cpAir*(tSupplyActual-t1); // kW

    // latent: humidity after HR (if HR transfers moisture, moves toward room's target humidity ratio)
    const wRoom = humidityRatio(tRoom, rhRoom);
    const wOut = humidityRatio(tOut, rhOut);
    const wAfterHR = hrMoisture ? (wOut + hrEff*(wRoom-wOut)) : wOut;
    const latentLoad = massFlow*Math.abs(wRoom-wAfterHR)*2501; // kW (h_fg approx 2501 kJ/kg)

    const totalLoad = Math.abs(sensibleLoad)+latentLoad;

    $('ahu-out-flow').innerHTML = Q.toFixed(3)+'<span class="u">m³/s</span>';
    $('ahu-out-tsup').innerHTML = tSupplyActual.toFixed(1)+'<span class="u">°C</span>';
    $('ahu-out-sens').innerHTML = sensibleLoad.toFixed(2)+'<span class="u">kW</span>';
    $('ahu-out-lat').innerHTML = latentLoad.toFixed(2)+'<span class="u">kW</span>';
    $('ahu-out-total').innerHTML = totalLoad.toFixed(2)+'<span class="u">kW</span>';
    $('ahu-out-warn').innerHTML = warn;
  }
  ['ahu-vol','ahu-ach','ahu-load','ahu-hreff','ahu-troom','ahu-rhroom','ahu-tsupmin','ahu-tsupmax','ahu-tout','ahu-rhout'].forEach(id=>$(id).addEventListener('input',calc));
  $('ahu-hrmoisture').addEventListener('change',calc);
  calc();
})();

/* ================= HEATING: SPACE HEAT LOSS ================= */
(function(){
  const defaults = [
    {name:'External wall', u:0.18, a:20},
    {name:'Roof', u:0.16, a:15},
    {name:'Floor', u:0.18, a:15},
    {name:'Windows', u:1.4, a:6},
    {name:'External door', u:1.4, a:2},
  ];
  const tbody=$('ht-tbody');
  const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* Default rows: the element name is fixed text (can't be blanked or deleted); only U and A are typed.
     Custom rows (garage door, party wall, rooflight...) come from the panel under the table and carry a remove button. */
  function addRow(d, custom){
    const tr=document.createElement('tr');
    tr.className = custom ? 'ht-custom' : 'ht-default';
    tr.innerHTML = '<td data-label="Element">'
      + (custom ? '<input type="text" value="'+esc(d.name)+'" class="ht-name" aria-label="Element name">' : '<span class="ht-name ht-fixed">'+esc(d.name)+'</span>')
      + '</td>'
      + '<td class="c-u" data-label="U-value (W/m²K)"><input type="number" inputmode="decimal" step="any" min="0" value="'+d.u+'" class="ht-u" aria-label="U-value W/m²K"></td>'
      + '<td class="c-a" data-label="Area (m²)"><input type="number" inputmode="decimal" step="any" min="0" value="'+d.a+'" class="ht-a" aria-label="Area m²"></td>'
      + '<td class="ht-loss num" data-label="Loss">–</td><td class="ht-chk" data-label="TGD L backstop">–'
      + (custom ? ' <button type="button" class="ht-remove" aria-label="Remove '+esc(d.name)+'" title="Remove this element">✕</button>' : '')+'</td>';
    tbody.appendChild(tr);
    tr.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',calc));
    const rm=tr.querySelector('.ht-remove'); if(rm) rm.addEventListener('click',()=>{ tr.remove(); calc(); });
  }
  function rowName(tr){ const n=tr.querySelector('.ht-name'); return n.tagName==='INPUT' ? n.value : n.textContent; }
  defaults.forEach(d=>addRow(d,false));
  function addCustom(){
    const name=$('ht-new-name').value.trim(), u=parseFloat($('ht-new-u').value), a=parseFloat($('ht-new-a').value), msg=$('ht-new-msg');
    if(!name){ msg.textContent='Give the element a name (e.g. Garage door).'; $('ht-new-name').focus(); return; }
    if(!(u>0)||!(a>0)){ msg.textContent='Enter a U-value and an area above zero.'; return; }
    addRow({name, u, a}, true);
    $('ht-new-name').value=''; $('ht-new-u').value=''; $('ht-new-a').value='';
    msg.textContent='Added "'+name+'" - it\'s in the table above with a ✕ to remove it.';
    calc();
  }
  $('ht-addrow').addEventListener('click',addCustom);
  ['ht-new-name','ht-new-u','ht-new-a'].forEach(id=>$(id).addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); addCustom(); } }));

  function calc(){
    const tint = parseFloat($('ht-tint').value);
    const text = parseFloat($('ht-text').value);
    const dT = tint - text;
    let fabricTotal = 0;
    tbody.querySelectorAll('tr').forEach(tr=>{
      const u = parseFloat(tr.querySelector('.ht-u').value);
      const a = parseFloat(tr.querySelector('.ht-a').value);
      const lossCell = tr.querySelector('.ht-loss');
      if(u && a && !isNaN(dT)){
        const loss = u*a*dT;
        lossCell.textContent = loss.toFixed(0)+' W';
        fabricTotal += loss;
      } else { lossCell.textContent = '–'; }
    });
    const vol = parseFloat($('ht-volume').value);
    const ach = parseFloat($('ht-ach').value);
    let ventLoss = 0;
    if(vol && ach && !isNaN(dT)) ventLoss = 0.33*ach*vol*dT;

    $('ht-out-fabric').innerHTML = fabricTotal.toFixed(0)+'<span class="u">W</span>';
    $('ht-out-vent').innerHTML = ventLoss.toFixed(0)+'<span class="u">W</span>';
    $('ht-out-total').innerHTML = (fabricTotal+ventLoss).toFixed(0)+'<span class="u">W</span>';

    /* ---- TGD L 2022 (Dwellings) Table 1 "Maximum elemental U-value" - area-weighted average column.
       Verified against the gov.ie PDF 17 Sep 2026: pitched roof 0.16, flat roof 0.20, walls 0.18, ground and other exposed
       floors 0.18, external doors / windows / rooflights 1.4. (Individual-element maxima are looser: roof 0.3, wall/floor 0.6, glazing 3.0.) ---- */
    const bod = ($('ht-btype')&&$('ht-btype').value)==='bod';
    const TABLE = bod ? 'TGD L 2022 (Buildings other than Dwellings)' : 'TGD L 2022 (Dwellings)';
    const backstop = bod ? [
      {re:/flat\s*roof/i, u:0.20, name:'flat roof'}, {re:/roof|ceiling/i, u:0.16, name:'roof'}, {re:/floor|slab/i, u:0.21, name:'floor'},
      {re:/curtain/i, u:1.8, name:'curtain walling'}, {re:/vehicle|roller|sectional|large door|loading/i, u:1.5, name:'large doors'},
      {re:/window|glaz|rooflight/i, u:1.65, name:'windows'}, {re:/door/i, u:1.65, name:'doors'},
      {re:/wall/i, u:0.21, name:'walls'}
    ] : [
      {re:/flat\s*roof/i, u:0.20, name:'flat roof'}, {re:/roof|ceiling/i, u:0.16, name:'roof'}, {re:/floor|slab/i, u:0.18, name:'floor'},
      {re:/window|glaz|rooflight/i, u:1.40, name:'windows'}, {re:/door/i, u:1.40, name:'doors'},
      {re:/wall/i, u:0.18, name:'walls'}
    ];
    let over=[], unmatched=[];
    tbody.querySelectorAll('tr').forEach(tr=>{
      const name=rowName(tr), u=parseFloat(tr.querySelector('.ht-u').value), chk=tr.querySelector('.ht-chk');
      const rm=chk.querySelector('.ht-remove'); const rmHtml = rm ? ' '+rm.outerHTML : '';
      const b=backstop.find(x=>x.re.test(name));
      if(!b||!u){ chk.innerHTML=(b?'–':'<span class="regime" style="background:#232a35;color:#8b96a5;" title="Name doesn\'t match a TGD L element type - no backstop applied">no match</span>')+rmHtml; chk.className='ht-chk'; if(!b&&name.trim()) unmatched.push(name.trim()); }
      else {
        const ok=u<=b.u+1e-9;
        chk.innerHTML='<span class="regime '+(ok?'ok':'warn')+'">'+(ok?'OK':'Over')+' &le; '+b.u.toFixed(2)+'</span>'+rmHtml;
        chk.className='ht-chk';
        if(!ok) over.push({name:name.trim()||b.name, u, lim:b.u});
      }
      const rm2=chk.querySelector('.ht-remove'); if(rm2) rm2.addEventListener('click',()=>{ tr.remove(); calc(); });
    });
    const vp=$('ht-vizpanel'); const pass=over.length===0;
    vp.classList.toggle('pass',pass); vp.classList.toggle('fail',!pass);
    $('ht-verdict-h').textContent = pass ? 'Fabric meets TGD L backstops' : 'Fails - fabric under-insulated';
    $('ht-verdict-s').textContent = pass ? 'Every named element is at or below the '+TABLE+' Table 1 area-weighted U-value. Specific loss '+((fabricTotal+ventLoss)/(vol||1)).toFixed(1)+' W/m³ at '+dT+' K.'
                                        : over.map(o=>o.name).join(', ')+' above the '+TABLE+' Table 1 area-weighted U-value.';
    const fx=$('ht-fixes');
    if(pass){ fx.innerHTML=''; fx.style.display='none'; }
    else {
      const tips=['<li class="fxh">What to do</li>'];
      over.forEach(o=>{ const dU=o.u-o.lim; tips.push('<li><b>'+esc(o.name)+':</b> U '+o.u+' must come down to '+o.lim.toFixed(2)+' W/m²K - that\'s '+(Math.round(dU*100)/100)+' W/m²K of extra insulation. Thicker or better-λ insulation in the build-up, or a better-rated window/door unit.</li>'); });
      tips.push('<li><b>Use the actual build-up.</b> Work the U-value up from the layers (BS EN ISO 6946) or take the manufacturer\'s certified figure, not a guess.</li>');
      tips.push('<li><b>Existing building?</b> Table 1 applies to new buildings; for extensions, material alterations and major renovation TGD L 2022 gives separate guidance - check the current PDF on gov.ie before using this verdict.</li>');
      tips.push(bod ? '<li><b>Area-weighted, not per element.</b> Table 1 column 2 is an area-weighted average for each element type; an individual element can be up to 0.3 (roof), 0.6 (wall / floor) or 3.0 (openings) if the average still passes. Underfloor heating: floor 0.15.</li>' : '<li><b>Not a dwelling?</b> Change Building type to Buildings other than Dwellings - walls and floors 0.21, windows 1.65, curtain walling 1.8.</li>');
      fx.innerHTML=tips.join(''); fx.style.display='block';
    }
    $('ht-unmatched').textContent = unmatched.length ? 'No TGD L backstop is applied to: '+unmatched.join(', ')+' - the name doesn\'t contain wall / roof / floor / window / door. Include one of those words if a backstop should apply.' : '';
    drawHeatViz(fabricTotal, ventLoss, tint, text, pass);
  }
  function drawHeatViz(fab, vent, tint, text, pass){
    const host=$('ht-viz'); if(!host) return;
    const W=760,H=250;
    const warm = pass ? {a:'#ffab2e',b:'#ffd27a'} : {a:'#ff5a4e',b:'#ffb199'};
    const total=fab+vent || 1;
    const nFab = Math.max(2, Math.min(14, Math.round(fab/150)));
    const nVent = Math.max(1, Math.min(8, Math.round(vent/120)));
    const dFab = Math.max(1.2, 5.5 - Math.min(4, fab/500));
    let arrows='';
    for(let i=0;i<nFab;i++){
      const y=80+(i*(150/nFab))+6; const delay=(-(i*0.37)%1*dFab).toFixed(2);
      arrows+=`<g class="harrow" style="animation-duration:${dFab}s;animation-delay:${delay}s"><path d="M0 ${y} h34" stroke="${warm.b}" stroke-width="3" stroke-linecap="round"/><path d="M34 ${y} l-9 -6 v12 z" fill="${warm.b}"/></g>`;
    }
    let vents='';
    for(let i=0;i<nVent;i++){
      const x=300+i*22; const delay=(-(i*0.29)%1*2.4).toFixed(2);
      vents+=`<circle cx="${x}" cy="0" r="3.5" fill="${warm.b}" opacity=".85" class="varrow" style="animation-delay:${delay}s"/>`;
    }
    host.innerHTML=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Room section showing heat loss">
      <defs>
        <linearGradient id="ht-in" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${warm.a}" stop-opacity=".22"/><stop offset="1" stop-color="${warm.a}" stop-opacity=".04"/></linearGradient>
        <linearGradient id="ht-out" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e7cff" stop-opacity=".04"/><stop offset="1" stop-color="#1e7cff" stop-opacity=".25"/></linearGradient>
        <linearGradient id="ht-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9c7a8"/><stop offset=".3" stop-color="#b59f7b"/><stop offset=".3" stop-color="#e8ede0"/><stop offset=".7" stop-color="#cfd6c4"/><stop offset=".7" stop-color="#8d7a5c"/><stop offset="1" stop-color="#6c5a41"/></linearGradient>
        <filter id="ht-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="ht-soft"><feGaussianBlur stdDeviation="3"/></filter>
        <clipPath id="ht-clipwall"><rect x="360" y="40" width="70" height="190"/></clipPath>
      </defs>
      <!-- outside sky -->
      <rect x="430" y="0" width="330" height="250" fill="url(#ht-out)"/>
      <!-- inside -->
      <rect x="0" y="40" width="360" height="190" fill="url(#ht-in)"/>
      <!-- floor slab and ceiling -->
      <rect x="0" y="230" width="430" height="20" fill="#3b4655"/>
      <rect x="0" y="30" width="430" height="12" fill="#3b4655"/>
      <!-- wall build-up: inner leaf, insulation, outer leaf -->
      <rect x="360" y="42" width="70" height="188" fill="url(#ht-wall)" stroke="#0b1016" stroke-width="2"/>
      <!-- heat flux through wall -->
      <g clip-path="url(#ht-clipwall)">${arrows}</g>
      <!-- radiator -->
      <rect x="40" y="150" width="120" height="60" rx="6" fill="#e6edf3" stroke="#0b1016" stroke-width="2"/>
      ${[0,1,2,3,4,5,6].map(i=>`<rect x="${52+i*15}" y="156" width="8" height="48" rx="3" fill="#c9d3dc"/>`).join('')}
      <ellipse cx="100" cy="150" rx="90" ry="26" fill="${warm.a}" opacity=".35" filter="url(#ht-glow)"/>
      <!-- vent at ceiling, air leaving -->
      <rect x="290" y="30" width="90" height="12" fill="#5c6b7a"/>
      <g>${vents}</g>
      <!-- temperature labels -->
      <text x="24" y="70" fill="${warm.b}" font-family="IBM Plex Mono, monospace" font-size="20" font-weight="600">${isNaN(tint)?'–':tint}°C</text>
      <text x="24" y="90" fill="#8fa0b3" font-family="IBM Plex Sans, sans-serif" font-size="12">inside</text>
      <text x="470" y="70" fill="#5fd0e0" font-family="IBM Plex Mono, monospace" font-size="20" font-weight="600">${isNaN(text)?'–':text}°C</text>
      <text x="470" y="90" fill="#8fa0b3" font-family="IBM Plex Sans, sans-serif" font-size="12">outside</text>
      <text x="470" y="200" fill="#e8eef4" font-family="IBM Plex Mono, monospace" font-size="15">${fab.toFixed(0)} W fabric</text>
      <text x="470" y="222" fill="#e8eef4" font-family="IBM Plex Mono, monospace" font-size="15">${vent.toFixed(0)} W ventilation</text>
      <!-- snow / cold particles outside -->
      ${[0,1,2,3,4,5].map(i=>`<circle cx="${470+i*45}" cy="0" r="2" fill="#5fd0e0" opacity=".6" class="snow" style="animation-delay:${(-i*1.1).toFixed(1)}s;animation-duration:${(5+i%3).toFixed(1)}s"/>`).join('')}
    </svg>`;
  }
  ['ht-volume','ht-ach','ht-tint','ht-text'].forEach(id=>$(id).addEventListener('input',calc));
  $('ht-btype').addEventListener('change',calc);
  calc();
})();

/* ================= REFRIGERATION / HEAT PUMP / CHILLER ================= */
(function(){
  const loadUnits = [
    {label:'kW', kind:'kw'},
    {label:'kPa', kind:'kpa'},
    {label:'l/s', kind:'flow'},
    {label:'m³/h', kind:'flow'},
  ];
  const sel = $('rf-load-unit');
  loadUnits.forEach((u,i)=>{
    const opt=document.createElement('option');
    opt.value=i; opt.textContent=u.label;
    sel.appendChild(opt);
  });

  let basis=null;
  const segBasis=$('rf-seg-basis');
  segBasis.querySelectorAll('button').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const wasActive = btn.classList.contains('active');
      segBasis.querySelectorAll('button').forEach(b=>b.classList.remove('active'));
      if(wasActive){
        // deselect: collapse back to just the "what are you sizing" toggle
        basis=null;
        $('rf-steps').style.display='none';
        return;
      }
      btn.classList.add('active'); basis=btn.dataset.val;
      const isRefrigCycle = (basis==='heatpump' || basis==='accond');
      $('rf-steps').style.display='block';
      $('rf-panel-elec').style.display = isRefrigCycle ? 'block' : 'none';
      $('rf-vizpanel').style.display = isRefrigCycle ? 'block' : 'none';
      $('rf-finder-heading').textContent = isRefrigCycle
        ? '3 · Find a real unit for this load (Ireland suppliers)'
        : '2 · Find a real unit for this load (Ireland suppliers)';
      $('rf-load-note').textContent = isRefrigCycle
        ? 'Enter capacity in kW (feeds the electrical calc and finder below) or a flow rate/kPa if that\'s what you have.'
        : 'Enter airflow in l/s or m³/h (feeds the finder below) — kW/kPa aren\'t matched against AHU ranges.';
      sel.value = isRefrigCycle ? 0 : 2; // kW for heatpump/accond, l/s for ahu
      window.refreshUnitFinderTypes(basis);
      syncLoad();
    });
  });

  function currentLoadUnit(){ return loadUnits[parseInt(sel.value||0)]; }

  function syncLoad(){
    const val=parseFloat($('rf-load').value);
    const unit=currentLoadUnit();
    const kpaNote=$('uf-kpa-note');

    // feed Step 2 duty field when load is in kW
    if(unit.kind==='kw' && !isNaN(val)){
      $('rf-duty2').value = val;
      calcHP();
    }

    // feed Step 3 finder load (converted to its expected basis)
    if(unit.kind==='kpa'){
      kpaNote.style.display='block';
      if(window.setUnitFinderLoad) window.setUnitFinderLoad(null);
    } else {
      kpaNote.style.display='none';
      let converted = val;
      if(unit.label==='m³/h') converted = val/3.6; // m3/h -> l/s
      if(window.setUnitFinderLoad) window.setUnitFinderLoad(converted);
    }
  }
  window.rfSyncLoad = syncLoad;
  $('rf-load').addEventListener('input',syncLoad);
  sel.addEventListener('change',syncLoad);

  let mode='heating';
  const segMode=$('rf-seg-mode');
  segMode.querySelectorAll('button').forEach(btn=>{
    btn.addEventListener('click',()=>{
      segMode.querySelectorAll('button').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active'); mode=btn.dataset.val;
      $('rf-lbl-duty2').textContent = 'Duty (kW)';
      $('rf-lbl-cop').textContent = mode==='heating' ? 'COP' : 'EER';
      $('rf-out-other-label').textContent = mode==='heating' ? 'Evaporator (source) duty' : 'Heat rejected (condenser)';
      if(typeof calcHP==='function') setTimeout(calcHP,0);
      calcHP();
    });
  });
  function calcHP(){
    const duty=parseFloat($('rf-duty2').value);
    const copEer=parseFloat($('rf-cop').value);
    if(!duty||!copEer){ $('rf-out-elec').textContent='–'; $('rf-out-other').textContent='–'; return; }
    const elec = duty/copEer;
    const other = mode==='heating' ? (duty-elec) : (duty+elec);
    $('rf-out-elec').innerHTML = elec.toFixed(2)+'<span class="u">kW</span>';
    $('rf-out-other').innerHTML = other.toFixed(2)+'<span class="u">kW</span>';
    /* Indicative engineering sanity band (not a code limit): air-source COP 2.5-4.5 (heating), EER 2.5-4.0 (cooling); outside that, question the input */
    const band = mode==='heating' ? [2.5,4.5] : [2.5,4.0];
    const sane = copEer>=band[0] && copEer<=band[1];
    const vp=$('rf-vizpanel'); vp.classList.toggle('pass',sane); vp.classList.toggle('fail',!sane);
    $('rf-verdict-h').textContent = sane ? (mode==='heating'?'COP in the expected band':'EER in the expected band') : (copEer<band[0] ? 'Low efficiency - check the figure' : 'Optimistic - check the figure');
    $('rf-verdict-s').textContent = (mode==='heating' ? 'Typical seasonal COP for air-source heat pumps is '+band[0]+'-'+band[1]+' (indicative range, not a code limit). Minimum efficiency in law: Ecodesign Regulation (EU) 813/2013, referenced by TGD L 2022. ' : 'Typical EER for packaged chillers and DX is '+band[0]+'-'+band[1]+' (indicative range, not a code limit). Minimum efficiency in law: Ecodesign Regulation (EU) 2016/2281, referenced by TGD L 2022. ')+'Confirm against the manufacturer\'s data at your design temperatures.';
    const fx=$('rf-fixes');
    if(sane){ fx.innerHTML=''; fx.style.display='none'; }
    else {
      const low = copEer<band[0], lbl = mode==='heating'?'COP':'EER';
      const tips=['<li class="fxh">What to do</li>'];
      if(low){
        tips.push('<li><b>Check the operating point.</b> A '+lbl+' of '+copEer+' is what you get at a very cold outdoor temperature or a high flow temperature'+(mode==='heating'?' (e.g. A-7 / W55)':'')+'. Use the seasonal figure (SCOP / SEER) for energy, the design-point figure only for electrical sizing.</li>');
        if(mode==='heating') tips.push('<li><b>Lower the flow temperature.</b> Underfloor or oversized radiators at 35-45 °C lift the COP - read the gain off the manufacturer\'s capacity table at your flow temperature.</li>');
        tips.push('<li><b>Pick a better unit</b> from the finder below and read its '+lbl+' at your design temperatures from the datasheet, not the headline figure.</li>');
      } else {
        tips.push('<li><b>Check the units.</b> An EER above '+band[1]+' usually means a BTU/hr per W nameplate figure was typed in - divide it by 3.412.</li>');
        tips.push('<li><b>Check the test condition.</b> Headline COP/EER is at A7/W35 or Eurovent standard rating - at your design external temperature (the heating sheet uses -3 °C) the real figure is lower. Use the datasheet value at your temperatures.</li>');
      }
      fx.innerHTML=tips.join(''); fx.style.display='block';
    }
    drawCycle(duty, elec, other, mode, sane);
  }
  function drawCycle(duty, elec, other, mode, sane){
    const host=$('rf-viz'); if(!host) return;
    const hot = sane ? '#ffab2e' : '#ff5a4e', cold='#5fd0e0';
    const dur = Math.max(2.2, 7 - Math.min(4.5, duty/25));
    // loop: evaporator (bottom-left) -> compressor (right) -> condenser (top-right) -> expansion valve (left) -> evaporator
    const path='M120 190 H520 V60 H240 V190';
    let parts='';
    for(let i=0;i<22;i++){
      const delay=(-(i/22)*dur).toFixed(2);
      parts+=`<circle r="4.2" fill="#fff" opacity=".9"><animateMotion dur="${dur}s" repeatCount="indefinite" begin="${delay}s" path="${path}"/><animate attributeName="fill" values="${cold};${cold};${hot};${hot};${cold}" keyTimes="0;.45;.5;.95;1" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></circle>`;
    }
    const srcLabel = mode==='heating' ? 'Evaporator - takes '+other.toFixed(1)+' kW from air / ground' : 'Evaporator - removes '+duty.toFixed(1)+' kW from the building';
    const sinkLabel = mode==='heating' ? 'Condenser - delivers '+duty.toFixed(1)+' kW to the building' : 'Condenser - rejects '+other.toFixed(1)+' kW outside';
    host.innerHTML=`<svg viewBox="0 0 760 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vapour compression cycle">
      <defs>
        <linearGradient id="rf-hotg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hot}" stop-opacity=".9"/><stop offset="1" stop-color="${hot}" stop-opacity=".35"/></linearGradient>
        <linearGradient id="rf-coldg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cold}" stop-opacity=".9"/><stop offset="1" stop-color="${cold}" stop-opacity=".35"/></linearGradient>
        <linearGradient id="rf-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d3dc"/><stop offset=".5" stop-color="#7d8a97"/><stop offset="1" stop-color="#3f4c5a"/></linearGradient>
        <filter id="rf-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <!-- pipework -->
      <path d="${path}" fill="none" stroke="#0b1016" stroke-width="16" stroke-linejoin="round"/>
      <path d="M120 190 H520 V125" fill="none" stroke="${cold}" stroke-opacity=".55" stroke-width="10" stroke-linejoin="round"/>
      <path d="M520 125 V60 H240 V125" fill="none" stroke="${hot}" stroke-opacity=".6" stroke-width="10" stroke-linejoin="round"/>
      <path d="M240 125 V190" fill="none" stroke="${cold}" stroke-opacity=".55" stroke-width="10"/>
      <!-- evaporator coil -->
      <rect x="150" y="160" width="130" height="60" rx="8" fill="url(#rf-coldg)" stroke="#0b1016" stroke-width="2" filter="url(#rf-glow)"/>
      ${[0,1,2,3,4,5].map(i=>`<path d="M${162+i*20} 166 v48" stroke="#0b1016" stroke-opacity=".5" stroke-width="2"/>`).join('')}
      <!-- condenser coil -->
      <rect x="330" y="30" width="130" height="60" rx="8" fill="url(#rf-hotg)" stroke="#0b1016" stroke-width="2" filter="url(#rf-glow)"/>
      ${[0,1,2,3,4,5].map(i=>`<path d="M${342+i*20} 36 v48" stroke="#0b1016" stroke-opacity=".5" stroke-width="2"/>`).join('')}
      <!-- compressor -->
      <circle cx="520" cy="125" r="34" fill="url(#rf-steel)" stroke="#0b1016" stroke-width="3"/>
      <circle cx="520" cy="125" r="18" fill="none" stroke="#0b1016" stroke-width="3" stroke-dasharray="6 6"><animateTransform attributeName="transform" type="rotate" from="0 520 125" to="360 520 125" dur="${(dur/3).toFixed(2)}s" repeatCount="indefinite"/></circle>
      <!-- expansion valve -->
      <path d="M226 118 l14 -12 l14 12 l-14 12 z M226 132 l14 -12 l14 12" fill="#e6edf3" stroke="#0b1016" stroke-width="2"/>
      <!-- refrigerant particles -->
      ${parts}
      <!-- labels -->
      <text x="150" y="238" fill="#8fa0b3" font-family="IBM Plex Sans, sans-serif" font-size="12">${srcLabel}</text>
      <text x="330" y="22" fill="#8fa0b3" font-family="IBM Plex Sans, sans-serif" font-size="12">${sinkLabel}</text>
      <text x="565" y="120" fill="#e8eef4" font-family="IBM Plex Mono, monospace" font-size="15">${elec.toFixed(2)} kW</text>
      <text x="565" y="138" fill="#8fa0b3" font-family="IBM Plex Sans, sans-serif" font-size="12">electrical input</text>
      <text x="565" y="176" fill="#e8eef4" font-family="IBM Plex Mono, monospace" font-size="15">${mode==='heating'?'COP':'EER'} ${(duty/elec).toFixed(2)}</text>
      <text x="150" y="129" fill="#8fa0b3" font-family="IBM Plex Sans, sans-serif" font-size="11" text-anchor="end">expansion valve</text>
    </svg>`;
  }
  ['rf-duty2','rf-cop'].forEach(id=>$(id).addEventListener('input',calcHP));
  calcHP();
  syncLoad();
})();

/* ================= UNIT FINDER (Ireland suppliers, static reference) =================
   Every product page and datasheet link below was opened and checked on 17 Sep 2026.
   min/max are read from the linked datasheet: kW for heat pumps and AC units, l/s airflow for AHUs. */
(function(){
  const catalog = {
    heatpump: [
      {kind:'Monobloc ASHP · R290 · domestic', label:'5–12 kW per unit (cascade to ~72 kW)', min:5, max:12,
        name:'Mitsubishi Electric Ecodan R290 PUZ-WZ Monobloc (WZ50 / 60 / 85 / 100 / 120)', supplier:'Mitsubishi Electric Ireland (LES), Dublin',
        url:'https://les.mitsubishielectric.ie/products/heating/domestic/outdoor/ecodan-r290',
        datasheet:'https://les.mitsubishielectric.ie/assets/Ireland/PI-Sheets/PUZ-WZ85_100_120V-YAA-PI-Sheet.pdf', dsLabel:'PI sheet 8.5–12 kW (PDF)',
        datasheet2:'https://les.mitsubishielectric.ie/assets/Ireland/PI-Sheets/PUZ-WZ50_60VAA-PI-Sheet-compressed.pdf', ds2Label:'PI sheet 5–6 kW (PDF)'},
      {kind:'Monobloc ASHP · R32 · domestic (Irish brand)', label:'6–17 kW (A7/W35)', min:6, max:17,
        name:'Grant Aerona³ R32 (HPID6 / 10 / 13 / 17 R32)', supplier:'Grant Engineering (Ireland), Birr, Co. Offaly',
        url:'https://grant.ie/products/air-source-heat-pump/grant-aerona-r32-air-source-heat-pump-range-grant-ireland/',
        datasheet:'https://grant.ie/media/2178/ashp-terchnical-brochure_rev0110_aug22.pdf', dsLabel:'Technical brochure (PDF)',
        datasheet2:'https://grant.ie/media/1906/grant-aerona-r32-installer-irl-doc0017-rev00.pdf', ds2Label:'Installer manual IRL (PDF)'},
      {kind:'Monobloc ASHP · R290 · light commercial, modular', label:'12–38 kW per unit (modular to 160 kW)', min:12, max:38,
        name:'Mitsubishi Electric MEHP-iB-G09 (13Y–38Y)', supplier:'Mitsubishi Electric Ireland (LES)',
        url:'https://les.mitsubishielectric.ie/products/heating/commercial/mehp-ib-g09',
        datasheet:'https://les.mitsubishielectric.ie/assets/Ireland/Brochure/Product-brochures_MEHP-iB-G09-13Y-38Y.pdf', dsLabel:'Product brochure with technical table (PDF)'},
      {kind:'Commercial monobloc ASHP · R454C · cascade', label:'~43 kW per unit, cascade to 640 kW (A7/W35)', min:43, max:640,
        name:'Mitsubishi Electric Ecodan CAHV-R450YA-HPB', supplier:'Mitsubishi Electric Ireland (LES)',
        url:'https://les.mitsubishielectric.ie/products/heating/commercial/ecodan-cahv-r-commercial-air-source-heat-pump',
        datasheet:'https://library.mitsubishielectric.co.uk/pdf/download_full/4698', dsLabel:'Product information sheet (PDF)'},
      {kind:'Air-cooled scroll heat pump / reversible chiller · R32', label:'81–650 kW heating (74–610 kW cooling), 16 sizes', min:81, max:650,
        name:'Daikin EWYT-B (SS / SL / SR / XS / XL / XR)', supplier:'Daikin Ireland',
        url:'https://www.daikin.ie/en_gb/product-group/chillers/chiller-and-heat-pump-series/ewyt-b.html',
        datasheet:'https://www.daikin.eu/content/dam/document-library/catalogues/as/air-cooled-chiller/ewyt-b-ss/EWYT-B-_Product%20profile_ECPEN20-407_English.pdf', dsLabel:'Product profile ECPEN20-407 (PDF)'}
    ],
    ahu: [
      {kind:'Heat-recovery ventilation unit · commercial MVHR', label:'42–556 l/s (150–2,000 m³/h), 9 sizes', min:42, max:556,
        name:'Mitsubishi Electric Lossnay LGH-RVX3-E (LGH-15 … 200)', supplier:'Mitsubishi Electric Ireland (LES)',
        url:'https://les.mitsubishielectric.ie/products/ventilation/commercial-lossnay/commercial-lossnay-series/lgh-rvx3-e',
        datasheet:'https://library.mitsubishielectric.co.uk/pdf/download_full/4828', dsLabel:'Product information sheet (PDF)'},
      {kind:'Domestic / small-commercial MVHR', label:'up to 175 l/s at 150 Pa (20–100 % modulation)', min:35, max:175,
        name:'Vent-Axia Lo-Carbon Sentinel Kinetic High Flow', supplier:'Vent-Axia (Irish merchants / Vent-Axia Ireland)',
        url:'https://www.vent-axia.com/range/sentinel-kinetic-high-flow-right',
        datasheet:'https://asset.eezybridge.com/nc/ba7b9546-29dd-40c4-87a7-885627281b87/VA_sentinel_kinetic_high_flow.pdf', dsLabel:'Datasheet (PDF)'},
      {kind:'Packaged heat-recovery AHU · counterflow', label:'23–1,500 l/s (XBC10 … XBC85)', min:23, max:1500,
        name:'Nuaire XBOXER XBC (sizes 10–85)', supplier:'Nuaire (UK & Ireland)',
        url:'https://www.nuaire.co.uk/products/commercial-units-and-ecosmart-controls/commercial-heat-recovery-ahu/xboxer-xbc-75-85/',
        datasheet:'http://www.nuaire.info/catalogue/CommercialHeatRecovery-XBOXER-XBC.pdf', dsLabel:'XBC catalogue with duty tables (PDF)'},
      {kind:'Modular plate heat-recovery AHU', label:'194–5,833 l/s (700–21,000 m³/h), 10 sizes', min:194, max:5833,
        name:'Daikin D-AHU Modular P', supplier:'Daikin Ireland',
        url:'https://www.daikin.ie/en_gb/products/product.html/D-AHU%20Modular%20P.html',
        datasheet:'https://www.daikin.eu/content/dam/document-library/catalogues/as/air-handling-application/Air%20Handling%20Units%20-%20Product%20Catalogue%202026_Product%20catalogue_ECPEN26-401_English.pdf', dsLabel:'AHU product catalogue 2026 (PDF)'},
      {kind:'Modular AHU · rotary / counterflow / crossflow', label:'208–30,556 l/s (750–110,000 m³/h), 16 sizes', min:208, max:30556,
        name:'Systemair Geniox (sizes 10–44)', supplier:'Systemair (UK & Ireland)',
        url:'https://www.systemair.com/en/products/air-handling-units/geniox/geniox',
        datasheet:'https://a.storyblok.com/f/108972/x/5bf04c15b9/geniox_brochure_global_092022.pdf', dsLabel:'Geniox brochure with quick-guide tables (PDF)'}
    ],
    accond: [
      {kind:'Split / multi-split · wall-mounted · R32', label:'1.5–7.1 kW cooling (2.0–8.1 kW heating)', min:1.5, max:7.1,
        name:'Mitsubishi Electric M Series MSZ-AY / MSZ-AP (AY15 … AP71)', supplier:'Mitsubishi Electric Ireland (LES)',
        url:'https://les.mitsubishielectric.ie/products/air-conditioning/m-series/wall-mounted/msz-ap-r32-inverter-heat-pump',
        datasheet:'https://library.mitsubishielectric.co.uk/pdf/download_full/4788', dsLabel:'Product information sheet (PDF)'},
      {kind:'Hybrid VRF (HVRF) · heat recovery · R32', label:'22.4–56 kW cooling (25–58 kW heating) per outdoor unit', min:22.4, max:56,
        name:'Mitsubishi Electric City Multi HVRF R2 Series PURY-M200 … M500YNW-A', supplier:'Mitsubishi Electric Ireland (LES)',
        url:'https://les.mitsubishielectric.ie/products/air-conditioning/city-multi-hvrf/hvrf-outdoor/heat-recovery-hvrf-outdoor-unit',
        datasheet:'http://www.mitsubishitech.co.uk/Data/HVRF/PURY/2019-2018/PURY-M-YNW-A/PURY-M-YNW-A_Leaflet.pdf', dsLabel:'Range leaflet with capacities (PDF)'},
      {kind:'VRF · 2-pipe heat pump', label:'22–150 kW per outdoor unit / combination', min:22.4, max:150,
        name:'Mitsubishi Electric City Multi Y Series YNW PUHY-P200 … P1350Y(S)NW-A2', supplier:'Mitsubishi Electric Ireland (LES)',
        url:'https://les.mitsubishielectric.ie/products/air-conditioning/city-multi-vrf/vrf-outdoor/heat-pump-outdoor-unit/y-series-standard-heat-pump-ynw',
        datasheet:'https://library.mitsubishielectric.co.uk/pdf/download_full/3686', dsLabel:'PI sheet 22–45 kW (PDF)',
        datasheet2:'https://library.mitsubishielectric.co.uk/pdf/download_full/3690', ds2Label:'PI sheet 130–150 kW (PDF)'},
      {kind:'Small inverter scroll chiller / reversible · R290', label:'17.6–72.4 kW nominal cooling, 8 sizes', min:17.6, max:72.4,
        name:'Daikin EWA(Y)K-CZ R-290 (020–085)', supplier:'Daikin Ireland',
        url:'https://www.daikin.ie/en_gb/product-group/chillers/ewa-y-k-cz.html',
        datasheet:'https://www.daikin.ie/content/dam/internet-denv/catalogues_brochures/industrial/EWA(Y)K-CZ_Product%20catalogue_ECPEN26-431_English.pdf', dsLabel:'Product catalogue ECPEN26-431 (PDF)'},
      {kind:'Air-cooled scroll chiller · R32 · large', label:'80–700 kW cooling (76–704 kW by model)', min:80, max:700,
        name:'Daikin EWAT-B (SS / SL / SR / XS / XL / XR, 085–700)', supplier:'Daikin Ireland',
        url:'https://www.daikin.ie/en_gb/product-group/chillers/chiller-and-heat-pump-series/ewat-b.html',
        datasheet:'https://www.daikin.eu/content/dam/document-library/catalogues/as/air-cooled-chiller/ewat-b-xs/EWAT-B_product%20catalogue_ECPEN20-406_English.pdf', dsLabel:'Product catalogue ECPEN20-406 (PDF)'}
    ]
  };
  const categoryLabels = {heatpump:'Heat Pumps', ahu:'Air Handling Units', accond:'AC Units'};
  const loadUnitOf = {heatpump:'kW', ahu:'l/s', accond:'kW'};
  const searchHints = {
    heatpump:['air source heat pump','commercial heat pump','R290 monobloc'],
    ahu:['air handling unit','heat recovery ventilation unit','MVHR'],
    accond:['VRF','chiller','split air conditioning']
  };
  const supplierSites = [
    ['Mitsubishi Electric Ireland','https://les.mitsubishielectric.ie/'],
    ['Daikin Ireland','https://www.daikin.ie/'],
    ['Grant Engineering','https://grant.ie/'],
    ['Nuaire','https://www.nuaire.co.uk/'],
    ['Systemair','https://www.systemair.com/en/'],
    ['Vent-Axia','https://www.vent-axia.com/'],
    ['Panasonic Heating & Cooling','https://www.aircon.panasonic.eu/'],
    ['Samsung Climate Solutions','https://samsung-climatesolutions.com/gb/b2c.html'],
    ['LG Air Solution','https://www.lg.com/uk/business/air-solution'],
    ['NIBE','https://www.nibe.eu/'],
    ['Swegon','https://www.swegon.com/'],
    ['Carrier UK','https://www.carrier.uk/en/commercial.html']
  ];

  let currentCategory=null;
  let currentLoad=null;

  function buildTypeButtons(category){
    currentCategory = category;
    render();
  }
  window.refreshUnitFinderTypes = buildTypeButtons;
  window.setUnitFinderLoad = function(val){ currentLoad = val; render(); };

  const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function render(){
    const tbody = $('uf-tbody');
    tbody.innerHTML='';
    if(!currentCategory || !catalog[currentCategory]) return;
    const unit = loadUnitOf[currentCategory];
    let inRange=0, nearest=null;
    catalog[currentCategory].forEach(item=>{
      const tr=document.createElement('tr');
      let matchHtml = '<span class="regime" style="background:#232a35;color:#8b96a5;">enter a load</span>';
      const haveLoad = currentLoad!==null && !isNaN(currentLoad) && currentLoad>0;
      if(haveLoad){
        if(currentLoad>=item.min && currentLoad<=item.max){ matchHtml = '<span class="regime ok">In range</span>'; inRange++; tr.className='uf-in'; }
        else {
          const gap = currentLoad<item.min ? item.min-currentLoad : currentLoad-item.max;
          matchHtml = '<span class="regime warn">Out of range</span><br><span style="color:var(--muted);font-size:11px;">'+(currentLoad<item.min?'below by ':'above by ')+(Math.round(gap*10)/10)+' '+unit+'</span>';
          if(!nearest || gap<nearest.gap) nearest={gap,item};
        }
      }
      const ds2 = item.datasheet2 ? '<br><a href="'+esc(item.datasheet2)+'" target="_blank" rel="noopener" style="color:var(--cyan);">'+esc(item.ds2Label||'Datasheet 2')+' ↗</a>' : '';
      tr.innerHTML = '<td>'+esc(item.label)+'</td>'
        + '<td><span class="regime" style="background:#232a35;color:var(--amber);margin-bottom:6px;display:inline-block;">'+esc(item.kind)+'</span><br>'+esc(item.name)+'<br><span style="color:var(--muted);font-size:11px;">'+esc(item.supplier)+'</span></td>'
        + '<td>'+matchHtml+'</td>'
        + '<td><a href="'+esc(item.url)+'" target="_blank" rel="noopener" style="color:var(--cyan);">Product page ↗</a></td>'
        + '<td><a href="'+esc(item.datasheet)+'" target="_blank" rel="noopener" style="color:var(--cyan);">'+esc(item.dsLabel||'Datasheet (PDF)')+' ↗</a>'+ds2+'</td>';
      tbody.appendChild(tr);
    });
    const sum=$('uf-summary');
    const haveLoad = currentLoad!==null && !isNaN(currentLoad) && currentLoad>0;
    if(!haveLoad) sum.innerHTML='';
    else if(inRange) sum.innerHTML='<span class="regime ok">'+inRange+' of '+catalog[currentCategory].length+' ranges cover '+currentLoad+' '+unit+'</span>';
    else sum.innerHTML='<span class="regime warn">None of the five listed ranges covers '+currentLoad+' '+unit+'</span>'+(nearest?' - nearest is '+esc(nearest.item.name)+' ('+esc(nearest.item.label)+'). Cascade / multiple units, or use the search below.':'');
    renderSearch();
  }
  function renderSearch(){
    const box=$('uf-search-links'); if(!box) return;
    const q=($('uf-search').value||'').trim();
    const cat=currentCategory||'heatpump';
    const unit=loadUnitOf[cat];
    const haveLoad = currentLoad!==null && !isNaN(currentLoad) && currentLoad>0;
    const base = q || (searchHints[cat][0]);
    const loadTxt = haveLoad ? ' '+(Math.round(currentLoad*10)/10)+' '+unit : '';
    const g = s => 'https://www.google.com/search?q='+encodeURIComponent(s);
    const links = [
      ['Search Irish suppliers', g(base+loadTxt+' site:.ie')],
      ['Search datasheets (PDF)', g(base+loadTxt+' datasheet filetype:pdf')],
      ['Search UK & Ireland', g(base+loadTxt+' Ireland OR UK supplier')]
    ];
    box.innerHTML = '<div class="uf-links">'+links.map(l=>'<a class="segbtn" href="'+esc(l[1])+'" target="_blank" rel="noopener">'+esc(l[0])+' ↗</a>').join('')+'</div>'
      + '<p class="note" style="margin:10px 0 4px;">Or go straight to a supplier:</p><div class="uf-sites">'+supplierSites.map(s=>'<a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>').join('')+'</div>';
    $('uf-search').placeholder = 'e.g. '+searchHints[cat].join(', ');
  }
  const si=$('uf-search'); if(si){ si.addEventListener('input',renderSearch); si.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); const a=document.querySelector('#uf-search-links a'); if(a) window.open(a.href,'_blank','noopener'); } }); }
  // no auto-populate — waits for the user to pick a category above
})();

/* ================= v8: 3D scroll heroes, loaded only when their page is open ================= */
(function(){
  const V='/assets/vendor/three-0.147/';
  const LIBS=['three.min.js','RoomEnvironment.js','CopyShader.js','LuminosityHighPassShader.js','EffectComposer.js','ShaderPass.js','RenderPass.js','UnrealBloomPass.js'];
  const HERO_VER='__HV__';
  const load=src=>new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.async=false; s.onload=res; s.onerror=rej; document.head.appendChild(s); });
  let libs=null; const done={};
  function gl(){ try{ const c=document.createElement('canvas'); return !!(c.getContext('webgl2')||c.getContext('webgl')); }catch(e){ return false; } }
  function mount(){
    const sec=document.querySelector('.section.active'); if(!sec) return;
    const h=sec.querySelector('.shero[data-hero]'); if(!h) return;
    const k=h.dataset.hero; if(done[k]) return; done[k]=true;
    if(!gl()) return;
    libs = libs || LIBS.reduce((p,f)=>p.then(()=>load(V+f)),Promise.resolve());
    libs.then(()=>load('/assets/hero/hero-'+k+'.'+HERO_VER+'.js')).catch(()=>{});
  }
  window.addEventListener('bsz:section',mount);
  if(document.readyState!=='loading') mount(); else document.addEventListener('DOMContentLoaded',mount);
  mount();
})();
