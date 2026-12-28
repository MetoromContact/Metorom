import sys
from playwright.sync_api import sync_playwright
from PIL import Image
S='/home/claude/work/shots/'; T=[(5,.5),(7,.5),(8,.6),(9,.5),(10,.5)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for tag in('old','new'):
        pg=b.new_page(viewport={'width':1280,'height':720}); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:300]) if m.type in('error','warning') and 'ReadPix' not in m.text and 'ERR_' not in m.text else None)
        pg.route('**/*',lambda r:(r.fulfill(path='/home/claude/work/gs1-sketch-v9.bin') if tag=='old' and '/gs1.bin' in r.request.url else r.continue_()) if 'localhost' in r.request.url else r.abort())
        pg.goto('http://localhost:8080/product/?lang=en')
        while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
        pg.wait_for_timeout(1500)
        for c,q in T: pg.evaluate(f"(()=>{{const p=document.querySelector('#metorom-film')._parts[{c}];scrollTo({{top:(p.s0+p.w*{q})*innerHeight,behavior:'instant'}})}})()"); pg.wait_for_timeout(2200); pg.screenshot(path=f'{S}c_{tag}_{c}.png')
        print(tag,er)
m=Image.new('RGB',(1800,len(T)*506))
for i,(c,q) in enumerate(T):
    for k,t in enumerate(('old','new')): m.paste(Image.open(f'{S}c_{t}_{c}.png').convert('RGB').resize((900,506)),(k*900,i*506))
m.save(S+'cmp.png')
