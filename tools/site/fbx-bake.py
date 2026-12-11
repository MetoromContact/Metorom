import json, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=b.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type in ("error","warning") else None)
    pg.goto("http://localhost:8090/bake.html"); pg.wait_for_function("document.title=='ready'", timeout=30000)
    for f, fr in [("idle.fbx",0.0),("idle.fbx",0.5),("pose0.fbx",0),("pose1.fbx",0)]:
        r=pg.evaluate("([f,fr])=>bake('/'+f,fr)", [f,fr])
        name=f.replace('.fbx','')+('_%d'%int(fr*10) if f=='idle.fbx' else '')
        json.dump(r, open(name+'.json','w'))
        import numpy as np; P=np.array(r['P']).reshape(-1,3)
        print(name, r['info'], 'verts', len(P), 'tris', len(r['I'])//3, 'min', P.min(0).round(1), 'max', P.max(0).round(1), 'head', [round(x,1) for x in r['bones'].get('Head',[0,0,0])], 'hips', [round(x,1) for x in r['bones'].get('Hips',[0,0,0])])
    print(errs[:5]); b.close()
