# what a scroll costs outside the 3D drawing: script, style, layout, paint; and how many GL calls each part of the film makes
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True); pg=c.new_page()
    pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.add_init_script("""const P=WebGL2RenderingContext.prototype;window.G={d:0,tri:0,tx:0,px:0};for(const k of['drawElements','drawArrays','drawArraysInstanced']){const o=P[k];P[k]=function(...a){G.d++;if(k==='drawElements')G.tri+=a[1]/3;const v=this.__v||[0,0];if(k!=='drawElements'&&a[2]===4)G.px+=v[0]*v[1];if(!window.__skip)return o.apply(this,a)}}
      const vp=P.viewport;P.viewport=function(x,y,w,h){this.__v=[w,h];return vp.call(this,x,y,w,h)};for(const k of['texImage2D','renderbufferStorageMultisample']){const o=P[k];P[k]=function(...a){G.tx++;return o.apply(this,a)}}""")
    pg.goto('http://localhost:8080/product/?lang=en')
    while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
    pg.wait_for_timeout(5000); pg.evaluate("window.__skip=true"); s=c.new_cdp_session(pg); s.send('Performance.enable'); s.send('Emulation.setCPUThrottlingRate',{'rate':4})
    m=lambda:{x['name']:x['value'] for x in s.send('Performance.getMetrics')['metrics']}
    for ch in (0,1,2,3,4,5,6,7,8,9,10):
        ok=pg.evaluate(f"(()=>{{const q=document.querySelector('#metorom-film')._parts[{ch}];if(!q)return 0;scrollTo({{top:q.s0*innerHeight,behavior:'instant'}});return q.w}})()")
        if not ok: break
        pg.wait_for_timeout(1500); a=m(); g=pg.evaluate("({...G})")
        r=pg.evaluate("async(w)=>{const n=40,t=performance.now();for(let i=0;i<n;i++){scrollBy({top:w*innerHeight/n,behavior:'instant'});await new Promise(r=>requestAnimationFrame(r))}return (performance.now()-t)/n}",ok)
        z=m(); h=pg.evaluate("({...G})"); f=lambda k:round((z[k]-a[k])*1000/40,2)
        print(ch,'ms/frame',round(r,1),'script',f('ScriptDuration'),'style',f('RecalcStyleDuration'),'layout',f('LayoutDuration'),'task',f('TaskDuration'),'| per frame draws',round((h['d']-g['d'])/40,1),'tris',round((h['tri']-g['tri'])/40),'fullscreen Mpx',round((h['px']-g['px'])/40/1e6,2),'rebuilds',h['tx']-g['tx'])
    b.close()
