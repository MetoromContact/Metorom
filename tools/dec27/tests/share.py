from playwright.sync_api import sync_playwright
from PIL import Image
O='/home/claude/metorom/assets/share/'; S='/home/claude/work/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def shot(u,css,n,wait,sc=2):
        pg=b.new_page(viewport={'width':1200,'height':630},device_scale_factor=sc); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url or 'fonts.g' in r.request.url else r.abort()); pg.goto('http://localhost:8080'+u)
        pg.add_style_tag(content=css); pg.evaluate("document.querySelector('.sc-header')&&document.body.insertAdjacentHTML('beforeend','<img id=lg src=/images/taste-v2/metorom-logo.webp>')")
        if u.startswith('/product/'):
            for _ in range(150):
                if pg.evaluate("document.querySelector('#metorom-film').dataset.ready")=='1': break
                pg.wait_for_timeout(400)
        pg.wait_for_timeout(wait); pg.screenshot(path=S+n+'.png'); Image.open(S+n+'.png').convert('RGB').resize((1200,630),Image.LANCZOS).save(O+n+'.jpg',quality=86,optimize=True,progressive=True); pg.close()
    H='.sc-header{display:none!important}#lg{position:fixed;z-index:9;left:56px;bottom:44px;width:150px}'
    shot('/?lang=en',H+'.home{height:630px;min-height:0;padding:44px 40px 0!important;justify-content:flex-start}.home h1{display:none}.dots{--d:386px!important;flex:none;margin:0}#lg{width:170px;bottom:40px}','home',2500)
    shot('/product/?lang=en',H+'.mf__copy{opacity:0}.mf__mark{opacity:0!important}','product',9000,1.5)
    shot('/products/?lang=en',H+'.shop{height:630px;min-height:0;display:block}.shop__foot,.shop__txt,.shop__open{display:none!important}.shop__row{height:630px}.shop__cell img,.shop__sun{margin-top:0!important}#lg{display:none}','products',1500)
    pg=b.new_page(viewport={'width':180,'height':180}); pg.set_content('<body style="margin:0;background:#fff;display:grid;place-items:center;height:180px"><div style="width:140px">'+open(O+'icon.svg').read()+'</div>'); pg.screenshot(path=O+'icon.png')
m=Image.new('RGB',(1840,340),'#e33')
for i,n in enumerate(('home','product','products')): m.paste(Image.open(O+n+'.jpg').resize((600,315)),(i*612,0))
m.save(S+'share.png')
