from playwright.sync_api import sync_playwright
from PIL import Image
S='/home/claude/work/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); x=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True,device_scale_factor=2); pg=x.new_page(); pg.on('pageerror',lambda e:print('ERR',e)); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); pg.goto('http://localhost:8080/product/?lang=en')
    while pg.evaluate("document.querySelector('#metorom-film').dataset.ready")!='1': pg.wait_for_timeout(300)
    m=Image.new('RGB',(5*400,760))
    for i,t in enumerate((0,1.7,3.4,5.2,9.8)): pg.evaluate(f"scrollTo({{top:{t}*innerHeight,behavior:'instant'}})"); pg.wait_for_timeout(5000); pg.screenshot(path=S+'c.png'); m.paste(Image.open(S+'c.png').convert('RGB').resize((390,760)),(i*400,0))
    m.save(S+'ph.png')
