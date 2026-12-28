import json
from playwright.sync_api import sync_playwright
S='/home/claude/work/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-3d-apis'])
    for l,w,h in(('en',1440,900),('ja',390,844)):
        pg=b.new_page(viewport={'width':w,'height':h}); sent=[]; er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200]))
        def rt(r):
            u=r.request.url
            if 'web3forms' in u:
                if r.request.method=='POST': sent.append(json.loads(r.request.post_data)['message'])
                return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body='{"success":true}')
            r.continue_() if 'localhost' in u else r.abort()
        pg.route('**/*',rt); pg.goto('http://localhost:8080/product/?lang='+l); pg.wait_for_timeout(1200)
        q=pg.locator('#waitlist'); q.scroll_into_view_if_needed(); pg.wait_for_timeout(500); q.screenshot(path=f'{S}b0_{l}.png'); pg.click('.sc-buy__open'); pg.wait_for_timeout(300); q.screenshot(path=f'{S}b1_{l}.png')
        m=lambda:pg.inner_text('.sc-buy .sc-waitlist__msg'); o=[]; send=pg.locator('.sc-buy__send'); send.click(); o.append(m()); pg.fill('#buy-name','Test'); pg.fill('#buy-email','a@example.com'); pg.click('[data-step="1"]'); send.click(); pg.wait_for_timeout(500); o.append(m()); pg.click('.sc-buy__open'); print(l,o,sent,er,'closed',pg.evaluate("document.getElementById('buy').hidden"))
    for w,h in((1440,900),(1280,640)):
        pg=b.new_page(viewport={'width':w,'height':h}); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); pg.goto('http://localhost:8080/products/?lang=en'); pg.wait_for_timeout(900); pg.screenshot(path=f'{S}h0_{w}.png'); pg.hover('.shop__cell--link'); pg.wait_for_timeout(1300); pg.screenshot(path=f'{S}h1_{w}.png')
    from PIL import Image
    A=[Image.open(S+x).convert('RGB') for x in('h0_1440.png','h1_1440.png','h1_1280.png','b0_en.png','b1_en.png','b0_ja.png','b1_ja.png')]; m=Image.new('RGB',(2300,1560),'white')
    for i,a in enumerate(A[:3]): m.paste(a.crop((0,0,int(a.width*.55),a.height)).resize((int(760*.55*a.width/a.height*1.0),760)),(i*760,0))
    x=0
    for a in A[3:]: a=a.resize((int(a.width*760/a.height),760)); a=a.crop((0,0,min(a.width,620),760)); m.paste(a,(x,790)); x+=a.width+16
    m.save(S+'both.png')
