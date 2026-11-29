p=open('/home/claude/dc/src/page.html').read(); a=open('/home/claude/dc/src/app.js').read()
assert p.count('/*APP*/')==1
open('/home/claude/dc/data-centre-designer.html','w').write(p.replace('/*APP*/',a))
print('built',len(p)+len(a))
