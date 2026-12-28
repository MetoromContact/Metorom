# scrolls like a wheel and records what the page shows
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':480,'height':300}); er=[]; pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text[:300]) if m.type in('error','warning') and 'ReadPixels' not in m.text and 'ERR_' not in m.text else None)
    pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.add_init_script("""const g=HTMLCanvasElement.prototype.getContext;window.__sz=0;const d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');Object.defineProperty(HTMLCanvasElement.prototype,'width',{get:d.get,set(v){window.__sz++;d.set.call(this,v)}});const t=WebGL2RenderingContext.prototype.texImage2D;window.__tx=0;WebGL2RenderingContext.prototype.texImage2D=function(...a){window.__tx++;return t.apply(this,a)}""")
    pg.goto('http://localhost:8080/product/?lang=en')
    while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
    pg.wait_for_timeout(4000)
    print(pg.evaluate("""async()=>{const a=[__sz,__tx];let n=0,off=0;for(let k=0;k<4;k++){for(let i=0;i<10;i++){scrollBy({top:14,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));n++}await new Promise(r=>setTimeout(r,900))}return {steps:n,canvasResizes:__sz-a[0],bufferRebuilds:__tx-a[1]}}""")); pg.wait_for_timeout(5000)
    pg.screenshot(path='/home/claude/work/shots/after.png'); print('problems',er); b.close()
