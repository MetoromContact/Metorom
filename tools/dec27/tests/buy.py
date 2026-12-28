import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-3d-apis'])
    for l,w,h in(('en',1440,900),('ja',1440,900),('en',390,844),('ja',390,844)):
        pg=b.new_page(viewport={'width':w,'height':h}); sent=[]; er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200]))
        def rt(r):
            u=r.request.url
            if 'web3forms' in u:
                if r.request.method=='POST': sent.append({k:v for k,v in json.loads(r.request.post_data).items() if k!='access_key'})
                return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body='{"success":true}')
            r.continue_() if 'localhost' in u else r.abort()
        pg.route('**/*',rt); pg.goto('http://localhost:8080/product/?lang='+l); pg.wait_for_timeout(1200)
        pg.locator('.offer').scroll_into_view_if_needed(); pg.evaluate("window.scrollTo({top:document.querySelector('.offer').offsetTop+document.querySelector('.offer').offsetParent.offsetTop-0,behavior:'instant'})"); pg.wait_for_timeout(700); pg.locator('.offer').screenshot(path=f'/home/claude/work/shots/buy_{l}{w}.png')
        send=pg.locator('.sc-buy__send'); m=lambda:pg.inner_text('.sc-buy .sc-waitlist__msg'); o=[]
        send.click(); o.append(m()); pg.fill('#buy-name','Test'); pg.fill('#buy-email','x'); send.click(); o.append(m()); pg.fill('#buy-email','a@example.com'); pg.click('[data-step="1"]'); send.click(); pg.wait_for_timeout(500); o.append(m())
        print(l,w,o,sent,er,'overflow',pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
