import sys
from playwright.sync_api import sync_playwright
out=sys.argv[1]; ts=[float(x) for x in sys.argv[2:]]
from PIL import Image
S='/home/claude/work/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1200,'height':750}); pg.on('pageerror',lambda e:print('ERR',e)); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); pg.goto('http://localhost:8080/product/?lang=en')
    while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
    n=len(ts); m=Image.new('RGB',(2*1000,((n+1)//2)*625))
    for i,t in enumerate(ts):
        pg.evaluate(f"scrollTo({{top:{t}*innerHeight,behavior:'instant'}})"); pg.wait_for_timeout(5000); pg.screenshot(path=S+'c.png'); m.paste(Image.open(S+'c.png').convert('RGB').resize((1000,625)),((i%2)*1000,(i//2)*625))
    m.save(S+out)
