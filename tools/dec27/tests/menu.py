import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for path in ['/','/products/','/product/','/contact/']:
      for l in('en','ja'):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200]))
        pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
        pg.goto('http://localhost:8080'+path+'?lang='+l); pg.wait_for_timeout(5000)
        hit="""([x,y])=>{const e=document.elementFromPoint(x,y);let s=[],n=e;while(n&&s.length<4){s.push(n.tagName+'.'+(n.className.baseVal??n.className));n=n.parentElement}return s.join(' < ')}"""
        out=[pg.evaluate(hit,[354,42])]; pg.touchscreen.tap(354,42); pg.wait_for_timeout(1200)
        links=pg.evaluate("""()=>[...document.querySelectorAll('#sc-mobile-menu a')].map(a=>{const r=a.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const e=document.elementFromPoint(x,y);return [a.getAttribute('href'),Math.round(x),Math.round(y),!!e&&(a===e||a.contains(e)),e&&(e.tagName+'.'+(e.className.baseVal??e.className)).slice(0,60)]}).filter(a=>a[1]>0&&a[2]>0&&a[2]<844)""")
        out.append(links); pg.screenshot(path=f'/home/claude/work/shots/mn_{path.strip("/") or "home"}-{l}.png')
        ok=[k for k in links if k[3]]
        if ok: pg.touchscreen.tap(ok[1][1],ok[1][2]); pg.wait_for_timeout(2500); out.append('-> '+pg.url)
        print(path,l,out,er); c.close()
    b.close()
