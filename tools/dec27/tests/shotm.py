import sys,time
from playwright.sync_api import sync_playwright
# shot.py tag w h dpr c:q c:q ...
tag,w,h,d=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=True,has_touch=True)
    pg.on('pageerror',lambda e:print('ERR',str(e)[:1500])); pg.on('console',lambda m:print(m.type,m.text[:900]) if m.type in('error','warning') and 'ERR_' not in m.text else None)
    pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.goto('http://localhost:8080/product/?lang=en'); t=time.time()
    
    while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(400)
    print('ready',round(time.time()-t,1))
    for a in sys.argv[5:]:
        c,q=a.split(':')
        pg.evaluate(f"(()=>{{const p=document.querySelector('#metorom-film')._parts[{c}];scrollTo({{top:(p.s0+p.w*{q})*innerHeight,behavior:'instant'}})}})()"); pg.wait_for_timeout(6000); pg.screenshot(path=f'/home/claude/work/shots/{tag}_{c}_{q}.png')
    b.close()
