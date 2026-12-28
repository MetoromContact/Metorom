from playwright.sync_api import sync_playwright
from PIL import Image
S='/home/claude/work/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for n,w,h,l in(('d-en',1440,900,'en'),('d-ja',1440,900,'ja'),('m-en',390,844,'en'),('m-ja',390,844,'ja')):
        pg=b.new_page(viewport={'width':w,'height':h}); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('response',lambda r:r.status>399 and print(r.status,r.url)); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url or 'fonts.g' in r.request.url else r.abort()); pg.goto('http://localhost:8080/?lang='+l); pg.wait_for_timeout(1500)
        H=pg.evaluate('document.documentElement.scrollHeight'); print(n,H,pg.evaluate('document.documentElement.scrollWidth')); y=0
        while y<H: pg.evaluate(f"scrollTo({{top:{y},behavior:'instant'}})"); pg.wait_for_timeout(250); y+=h//2
        pg.evaluate("scrollTo({top:0,behavior:'instant'})"); pg.wait_for_timeout(900); pg.screenshot(path=S+n+'.png',full_page=True)
    def col(n,w,parts):
        z=Image.open(S+n+'.png').convert('RGB'); z=z.resize((w,round(z.height*w/z.width))); k=-(-z.height//parts); m=Image.new('RGB',(w*parts+20*(parts-1),k),'red')
        for i in range(parts): m.paste(z.crop((0,i*k,w,min(z.height,(i+1)*k))),(i*(w+20),0))
        return m
    col('d-en',900,2).save(S+'h-en.png'); col('d-ja',900,2).save(S+'h-ja.png'); a=col('m-en',300,3);c=col('m-ja',300,3); m=Image.new('RGB',(a.width+c.width+30,max(a.height,c.height))); m.paste(a,(0,0)); m.paste(c,(a.width+30,0)); m.save(S+'h-m.png')
