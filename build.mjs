// Build: src/{app.css,app.js,body.html} -> site/ (deploy folder for Netlify)
import fs from 'node:fs';
import path from 'node:path';
import { minify } from 'terser';
import { transform } from 'lightningcss';

const ORIGIN = 'https://bsmadeezbyjez.com';
const OUT = 'site';
const VERSION = 'v8-' + new Date().toISOString().slice(0,10).replace(/-/g,'');

const PAGES = [
  { sec:'home', path:'/', file:'index.html',
    title:'bsmadeezbyjez — Free building services engineering calculators',
    desc:'Free building services engineering calculators: space heat loss (fabric + ventilation), pipe sizing, duct sizing, CO₂ build-up, AHU coil load and heat pump / chiller duty. CIBSE methods with the source cited on every sheet.',
    img:'/img/og.jpg', imgAlt:'bsmadeezbyjez — building services engineering calculators',
    crumbs:[['Home','/']] },
  { sec:'heating', path:'/heating/', file:'heating/index.html',
    title:'Space Heat Loss Calculator (fabric + ventilation, TGD L check) — bsmadeezbyjez',
    desc:'Free space heat loss calculator: fabric loss per element (U·A·ΔT) plus ventilation and infiltration, with an automatic TGD L 2022 backstop U-value check. CIBSE Guide A method, exportable calc sheet.',
    img:'/img/heating.jpg', imgAlt:'Commercial boiler cascade and heating pipework',
    crumbs:[['Home','/'],['Heating','/heating/']] },
  { sec:'water', path:'/water-services/', file:'water-services/index.html',
    title:'Pipe Sizing Calculator — velocity, pressure drop, loading units — bsmadeezbyjez',
    desc:'Free water pipe sizing calculator: velocity and pressure drop (Darcy-Weisbach, Colebrook-White) for copper, steel and plastic, design flow from BS 8558 loading units, CIBSE, TGD (Ireland), BS EN 806-3 or your own company limits, a fix-it checklist on every fail, and a sizing table.',
    img:'/img/water.jpg', imgAlt:'Copper water services pipework with brass fittings',
    crumbs:[['Home','/'],['Water Services','/water-services/']] },
  { sec:'ventilation', path:'/ventilation/', file:'ventilation/index.html',
    title:'Duct Sizing Calculator — circular, rectangular, flat oval, CO₂, AHU load — bsmadeezbyjez',
    desc:'Free duct sizing calculator: velocity and Pa/m for circular, rectangular and flat oval ducts against CIBSE Guide B noise limits (switchable to TGD, BS or company limits), plus CO₂ build-up and a simplified AHU sensible and latent coil load.',
    img:'/img/ventilation.jpg', imgAlt:'Galvanised steel ductwork in a ceiling void',
    crumbs:[['Home','/'],['Ventilation','/ventilation/']] },
  { sec:'refrig', path:'/refrigeration/', file:'refrigeration/index.html',
    title:'Heat Pump, AHU & Chiller Duty Calculator with Irish supplier finder — bsmadeezbyjez',
    desc:'Free plant duty calculator: electrical input and source or rejected heat from duty and COP/EER, sanity-checked against typical efficiency ranges, then matched to five verified Irish supplier ranges per category (Mitsubishi Electric, Daikin, Grant, Nuaire, Systemair, Vent-Axia) with datasheet links.',
    img:'/img/refrig.jpg', imgAlt:'Rooftop chiller and heat pump units at dusk',
    crumbs:[['Home','/'],['Refrigeration & Heat Pumps','/refrigeration/']] },
  { sec:'pro', path:'/pro/', file:'pro/index.html',
    title:'Pro — PDF calc sheets, offline app, €10 once — bsmadeezbyjez',
    desc:'bsmadeezbyjez Pro: a one-off €10 licence that adds signed-off PDF calc sheets, an installable offline app and your own defaults to every free calculator. Team licence €100 for 16 seats.',
    img:'/img/pro.jpg', imgAlt:'Engineer\'s desk with calculation sheets and a services drawing',
    crumbs:[['Home','/'],['Pro','/pro/']] },
];

const esc = s => String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const mk = p => fs.mkdirSync(path.dirname(p), {recursive:true});

// --- assets ---
const cssSrc = fs.readFileSync('src/app.css');
const css = transform({filename:'app.css', code:cssSrc, minify:true}).code.toString();
const jsSrc = fs.readFileSync('src/app.js','utf8').replace('__HV__', VERSION);
const js = (await minify(jsSrc, {compress:{passes:2}, mangle:true, format:{comments:false}})).code;
mk(`${OUT}/assets/x`);
fs.writeFileSync(`${OUT}/assets/app.${VERSION}.css`, css);
fs.writeFileSync(`${OUT}/assets/app.${VERSION}.js`, js);
// clean old hashed assets
for (const f of fs.readdirSync(`${OUT}/assets`)) if (/^app\..*\.(css|js)$/.test(f) && !f.includes(VERSION)) fs.unlinkSync(`${OUT}/assets/${f}`);

const body = fs.readFileSync('src/body.html','utf8');

function head(p){
  const url = ORIGIN + p.path;
  const ld = [
    { "@context":"https://schema.org", "@type":"WebSite", "name":"bsmadeezbyjez", "url":ORIGIN+"/" },
    { "@context":"https://schema.org", "@type":"BreadcrumbList",
      "itemListElement": p.crumbs.map(([name,href],i)=>({ "@type":"ListItem", "position":i+1, "name":name, "item":ORIGIN+href })) },
    { "@context":"https://schema.org", "@type":"SoftwareApplication", "name": p.sec==='home' ? "bsmadeezbyjez calculators" : p.title.split(' — ')[0],
      "applicationCategory":"EngineeringApplication", "operatingSystem":"Web", "url":url, "description":p.desc,
      "offers":{ "@type":"Offer", "price":"0", "priceCurrency":"EUR" } }
  ];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0b1016">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="bsmadeezbyjez">
<meta property="og:locale" content="en_IE">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:image" content="${ORIGIN}${p.img}">
<meta property="og:image:width" content="${p.sec==='home'?1200:2016}">
<meta property="og:image:height" content="${p.sec==='home'?630:864}">
<meta property="og:image:alt" content="${esc(p.imgAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${ORIGIN}${p.img}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="bsmadeez">
<link rel="preload" href="/assets/fonts/archivo-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/plex-sans-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/plex-mono-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${p.img}" as="image">
<link rel="stylesheet" href="/assets/app.${VERSION}.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body data-page="${p.sec}">
<a class="sr-only" href="#main">Skip to content</a>
`;
}
const tail = `
<script src="/assets/app.${VERSION}.js" defer></script>
</body>
</html>
`;

for (const p of PAGES) {
  // pre-activate the right section server-side so the page renders correctly before JS runs
  let b = body.replace(`<section class="section" id="section-${p.sec}"`, `<section class="section active" id="section-${p.sec}"`);
  // mark current nav link
  b = b.replace(`<a class="nl" href="${p.path}" data-sec="${p.sec}">`, `<a class="nl" href="${p.path}" data-sec="${p.sec}" aria-current="page">`)
       .replace(`<a class="nl pro" href="${p.path}" data-sec="${p.sec}" id="nav-pro">`, `<a class="nl pro" href="${p.path}" data-sec="${p.sec}" id="nav-pro" aria-current="page">`);
  // images on non-active sections: lazy
  b = b.replace(/<img src="\/img\/(hero|heating|water|ventilation|refrig|pro)\.jpg"([^>]*?)loading="eager"/g, (m, name, rest) => {
    const owner = {hero:'home',heating:'heating',water:'water',ventilation:'ventilation',refrig:'refrig',pro:'pro'}[name];
    return `<img src="/img/${name}.jpg"${rest}loading="${owner===p.sec?'eager':'lazy'}"`;
  });
  if (p.sec!=='home') b = b.replace('fetchpriority="high"', 'loading="lazy"');
  mk(`${OUT}/${p.file}`);
  fs.writeFileSync(`${OUT}/${p.file}`, head(p) + b + tail);
}

// --- 404 ---
const nf = {sec:'404', path:'/404', title:'Page not found — bsmadeezbyjez', desc:'That page doesn\'t exist. Pick a calculator instead.', img:'/img/og.jpg', imgAlt:'bsmadeezbyjez', crumbs:[['Home','/']]};
const nfBody = `
<nav class="top" aria-label="Main"><div class="in">
  <a class="brand" href="/">bsmadeez<span>byjez</span></a>
  <a class="nl" href="/">Home</a><a class="nl" href="/heating/">Heating</a><a class="nl" href="/water-services/">Water Services</a><a class="nl" href="/ventilation/">Ventilation</a><a class="nl" href="/refrigeration/">Refrigeration &amp; Heat Pumps</a><a class="nl" href="/data-centre/">Data Centres</a><a class="nl pro" href="/pro/">Pro</a>
</div></nav>
<main class="wrap" id="main"><div class="nf">
  <div class="code" aria-hidden="true">404</div>
  <h1>That sheet isn't in the register.</h1>
  <p>The page you asked for doesn't exist or has moved. Every calculator is one click away:</p>
  <ul>
    <li><a href="/heating/">Space heat loss<small>Fabric + ventilation, TGD L check</small></a></li>
    <li><a href="/water-services/">Pipe sizing<small>Velocity, Pa/m, loading units</small></a></li>
    <li><a href="/ventilation/">Duct sizing<small>Circular, rectangular, oval; CO₂; AHU load</small></a></li>
    <li><a href="/refrigeration/">Plant duty<small>Heat pump, AHU, chiller + supplier finder</small></a></li>
    <li><a href="/data-centre/">Data centre designer<small>Layout, cooling, welfare, 3D</small></a></li>
    <li><a href="/pro/">Pro<small>PDF calc sheets, €10 once</small></a></li>
    <li><a href="/">Home<small>Calculation register</small></a></li>
  </ul>
</div></main>
`;
fs.writeFileSync(`${OUT}/404.html`, head(nf).replace('<meta name="robots" content="index,follow,max-image-preview:large">','<meta name="robots" content="noindex">').replace(`<link rel="canonical" href="${ORIGIN}/404">\n`,'').replace(`<link rel="preload" href="/img/og.jpg" as="image">\n`,'') + nfBody + '</body>\n</html>\n');

// --- sitemap / robots ---
const today = new Date().toISOString().slice(0,10);
fs.writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${ORIGIN}/data-centre/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
${PAGES.map(p=>`  <url><loc>${ORIGIN}${p.path}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${p.sec==='home'?'1.0':p.sec==='pro'?'0.6':'0.9'}</priority><image:image><image:loc>${ORIGIN}${p.img}</image:loc><image:title>${esc(p.imgAlt)}</image:title></image:image></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /.netlify/\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// --- service worker (network-first for pages, cache-first for assets/images) ---
fs.writeFileSync(`${OUT}/sw.js`, `// bsmadeezbyjez service worker - offline shell. Cache name is bumped by the build on every deploy.
const CACHE='bsz-${VERSION}';
const SHELL=['/','/heating/','/water-services/','/ventilation/','/refrigeration/','/data-centre/','/pro/','/404.html','/manifest.webmanifest','/icon-192.png','/icon-512.png','/favicon.svg',
  '/assets/app.${VERSION}.css','/assets/app.${VERSION}.js',
  '/assets/fonts/archivo-var.woff2','/assets/fonts/plex-sans-400.woff2','/assets/fonts/plex-sans-500.woff2','/assets/fonts/plex-sans-600.woff2','/assets/fonts/plex-mono-400.woff2','/assets/fonts/plex-mono-500.woff2','/assets/fonts/plex-mono-600.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url); if(url.origin!==location.origin || url.pathname.startsWith('/.netlify/')) return;
  const isPage=req.mode==='navigate';
  if(isPage){
    e.respondWith(fetch(req).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy));return r;})
      .catch(()=>caches.match(req).then(r=>r||caches.match('/'))));
  } else {
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));return res;})));
  }
});
`);

// --- manifest / netlify / favicon ---
fs.writeFileSync(`${OUT}/manifest.webmanifest`, JSON.stringify({
  name:'bsmadeezbyjez - Engineering Calculators', short_name:'bsmadeez',
  description:'Building services engineering calculators: heat loss, pipe sizing, duct sizing, plant duty.',
  start_url:'/', scope:'/', display:'standalone', background_color:'#0b1016', theme_color:'#0b1016',
  icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]
}, null, 2));
fs.writeFileSync(`${OUT}/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#0b1016"/><text x="32" y="43" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" font-size="34" fill="#ffab2e">bz</text></svg>`);
fs.writeFileSync(`${OUT}/netlify.toml`, `[build]
  publish = "."
  functions = "netlify/functions"

# Fingerprinted assets: cache for a year. Pages: always revalidate.
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
[[headers]]
  for = "/img/*"
  [headers.values]
    Cache-Control = "public, max-age=2592000"
[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache"
[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "DENY"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"

# Old single-page hash links and trailing-slash variants
[[redirects]]
  from = "/index.html"
  to = "/"
  status = 301
[[redirects]]
  from = "/heating"
  to = "/heating/"
  status = 301
[[redirects]]
  from = "/water-services"
  to = "/water-services/"
  status = 301
[[redirects]]
  from = "/water"
  to = "/water-services/"
  status = 301
[[redirects]]
  from = "/ventilation"
  to = "/ventilation/"
  status = 301
[[redirects]]
  from = "/refrigeration"
  to = "/refrigeration/"
  status = 301
[[redirects]]
  from = "/refrig"
  to = "/refrigeration/"
  status = 301
[[redirects]]
  from = "/pro"
  to = "/pro/"
  status = 301
[[redirects]]
  from = "/data-centre"
  to = "/data-centre/"
  status = 301
[[redirects]]
  from = "/datacentre"
  to = "/data-centre/"
  status = 301
[[redirects]]
  from = "/upgrade"
  to = "/pro/"
  status = 301
`);
mk(`${OUT}/netlify/functions/x`);
// Static inputs (icons, Netlify function, photos, fonts) live in the previous deploy folder ../site
// (or ../v5in on the original build machine). Copy whatever is missing from there.
const IN = fs.existsSync('../v5in') ? '../v5in' : '../site';
mk(`${OUT}/netlify/functions/x`);
fs.copyFileSync(`${IN}/netlify/functions/license.js`, `${OUT}/netlify/functions/license.js`);
fs.copyFileSync(`${IN}/icon-192.png`, `${OUT}/icon-192.png`);
fs.copyFileSync(`${IN}/icon-512.png`, `${OUT}/icon-512.png`);
for (const d of ['img','assets/fonts']) if (!fs.existsSync(`${OUT}/${d}`) && fs.existsSync(`../site/${d}`)) fs.cpSync(`../site/${d}`, `${OUT}/${d}`, {recursive:true});

const kb = f => (fs.statSync(f).size/1024).toFixed(1)+' KB';
console.log('built', VERSION, '| css', kb(`${OUT}/assets/app.${VERSION}.css`), '| js', kb(`${OUT}/assets/app.${VERSION}.js`), '| home', kb(`${OUT}/index.html`));
