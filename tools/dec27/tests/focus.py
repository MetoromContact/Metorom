from playwright.sync_api import sync_playwright
# tab through every page: each stop must show an outline of 2px or more; also narrow/landscape overflow and pictures per second
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for u in('/','/products/','/product/','/contact/','/textedit/'):
        pg=b.new_page(viewport={'width':1280,'height':800}); pg.on('pageerror',lambda e:print('ERR',u,e)); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url or 'fonts.g' in r.request.url else r.abort()); pg.goto('http://localhost:8080'+u+'?lang=en'); pg.wait_for_timeout(2500); bad=[];n=0
        for _ in range(26):
            pg.keyboard.press('Tab'); r=pg.evaluate("(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const c=getComputedStyle(e);return [e.tagName+'.'+e.className,c.outlineStyle,parseFloat(c.outlineWidth),c.outlineColor]})()")
            if r: n+=1
            if r and(r[1]=='none' or r[2]<2): bad.append(r)
        print(u,'stops',n,'without ring',bad)
        for w,h in((280,600),(768,1024),(844,390),(1920,1080)):
            pg.set_viewport_size({'width':w,'height':h}); pg.wait_for_timeout(500); pg.evaluate("scrollTo(400,0)"); s=pg.evaluate("[scrollX,document.documentElement.scrollWidth-innerWidth]")
            if s!=[0,0]: print('  sideways',w,h,s)
        if u=='/':
            pg.set_viewport_size({'width':1280,'height':800}); pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(4000); print('  fps software',pg.evaluate("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<3000?requestAnimationFrame(f):r(n/3)};f()})"))
        pg.close()
