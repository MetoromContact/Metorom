from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for m in(False,True):
        c=b.new_context(viewport={'width':390,'height':400} if m else {'width':640,'height':360},is_mobile=m,has_touch=m); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
        pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
        pg.add_init_script("for(const k of['drawElements','drawArrays','drawArraysInstanced']){const o=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){if(!window.__skip)return o.apply(this,a)}}")
        pg.goto('http://localhost:8080/product/?lang=en')
        while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
        pg.wait_for_timeout(2500)
        r=pg.evaluate("""async()=>{window.__skip=1;const f=document.querySelector('#metorom-film'),q=f._parts[0],el=f.querySelector('.mf__part');const W=t=>new Promise(r=>setTimeout(r,t)),F=()=>new Promise(requestAnimationFrame);
          const start=(q.s0+q.w*.32)*innerHeight;scrollTo({top:start,behavior:'instant'});await W(700);const a=+el.style.getPropertyValue('--v');scrollTo({top:start+q.w*.08*innerHeight,behavior:'instant'});const o=[];for(let i=0;i<30;i++){await F();o.push(+el.style.getPropertyValue('--v'))}await W(500);const z=+el.style.getPropertyValue('--v');
          scrollTo({top:9*innerHeight,behavior:'instant'});await W(600);return {from:a,to:z,frames:o.map(v=>Math.round((v-a)/(z-a)*100)),shownAfterJump:f.querySelectorAll('.mf__part.is-shown').length,y:scrollY/innerHeight}}""")
        print('phone' if m else 'laptop',r,er); c.close()
    b.close()
