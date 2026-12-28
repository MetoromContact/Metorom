from playwright.sync_api import sync_playwright
from PIL import Image
S='/home/claude/work/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':960,'height':600}); er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); pg.goto('http://localhost:8080/product/?lang=en')
    while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
    pg.wait_for_timeout(1000); T=pg.evaluate("document.querySelector('#metorom-film')._parts.at(-1).s1"); n=int(T/.75)+1; m=Image.new('RGB',(6*386,((n+5)//6)*244),'white')
    for i in range(n):
        pg.evaluate(f"scrollTo({{top:{i*.75}*innerHeight,behavior:'instant'}})"); pg.wait_for_timeout(1500); pg.screenshot(path=S+'s.png'); m.paste(Image.open(S+'s.png').convert('RGB').resize((380,238)),((i%6)*386,(i//6)*244))
    m.save(S+'strip.png'); print('screens',T,er)
