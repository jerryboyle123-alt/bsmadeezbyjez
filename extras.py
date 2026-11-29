import os,re,shutil,subprocess,glob
OUT='site'; HS='/home/claude/heroes/src/'
js=[f for f in os.listdir(OUT+'/assets') if re.match(r'app\.v8-\d+\.js$',f)][0]
VER=js[4:-3]
vd=OUT+'/assets/vendor/three-0.147'; os.makedirs(vd,exist_ok=True)
for f in glob.glob('/home/claude/dc/vendor/*.js'): shutil.copy(f,vd)
hd=OUT+'/assets/hero'; shutil.rmtree(hd,ignore_errors=True); os.makedirs(hd)
E=open(HS+'engine.js').read(); S=open(HS+'site.js').read()
assert 'const $=id=>document.getElementById(id);' in E
for key,pfx,files in [('vent','vent-',['site.js','vent.js']),('water','water-',['water.js']),('refrig','refrig-',['site.js','ahu.js'])]:
    e=E.replace('const $=id=>document.getElementById(id);',f"const PFX='{pfx}'; const $=id=>document.getElementById(PFX+id);")
    src='(function(){\n'+e+''.join(open(HS+f).read() for f in files)+'\n})();\n'
    tmp=f'/tmp/hero-{key}.js'; open(tmp,'w').write(src)
    dst=f'{hd}/hero-{key}.{VER}.js'
    subprocess.run(['npx','terser',tmp,'-c','-m','-o',dst],check=True)
    print(dst,os.path.getsize(dst))
# data centre page
d=open('/home/claude/dc/data-centre-designer.html').read()
d=re.sub(r'https://cdn\.jsdelivr\.net/npm/three@0\.147\.0/(?:build|examples/js/[a-z]+)/','/assets/vendor/three-0.147/',d)
d=d.replace('https://bsmadeezbyjez.com/','/')
i=d.index('</style>')+len('</style>')
t=re.search(r'<title>(.*?)</title>',d).group(1)
head='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Free data centre designer for building services engineers: hall layout, cooling per hall with N+1 / 2N redundancy, chilled water flow, welfare and ventilation checked against Irish regulations, with a 3D walk-through.">
<link rel="canonical" href="https://bsmadeezbyjez.com/data-centre/">
<meta name="theme-color" content="#080a0c">
<meta property="og:title" content="Data Centre Designer — bsmadeezbyjez">
<meta property="og:url" content="https://bsmadeezbyjez.com/data-centre/">
<meta property="og:image" content="https://bsmadeezbyjez.com/img/og.jpg">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
'''
d=head+d[:i].replace('<title>'+t+'</title>','<title>Data Centre Designer — bsmadeezbyjez</title>')+'\n</head>\n<body>\n'+d[i:]+'\n</body>\n</html>\n'
os.makedirs(OUT+'/data-centre',exist_ok=True); open(OUT+'/data-centre/index.html','w').write(d)
print('dc',len(d), 'ver',VER)
