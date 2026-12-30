from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); sent=[]
    def rt(r):
        if 'web3forms' in r.request.url: sent.append(r.request.post_data[:110]); return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body='{"success":true}')
        return r.continue_() if 'localhost' in r.request.url or 'fonts.g' in r.request.url else r.abort()
    pg=b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); pg.route('**/*',rt)
    pg.goto('http://localhost:8080/product/?lang=en'); pg.wait_for_timeout(5000)
    pg.fill('.sc-waitlist__email','x'); pg.evaluate("document.querySelector('.sc-waitlist__form').noValidate=true;document.querySelector('.sc-waitlist__form').requestSubmit()"); pg.wait_for_timeout(300); print(pg.inner_text('.sc-waitlist__msg >> nth=0'))
    pg.fill('.sc-waitlist__email','a@b.co'); pg.evaluate("document.querySelector('.sc-waitlist__form').requestSubmit()"); pg.wait_for_timeout(900); print(pg.inner_text('.sc-waitlist__msg >> nth=0'))
    pg.goto('http://localhost:8080/contact/?lang=en'); pg.wait_for_timeout(2500); pg.fill('#sc-talk-name','T'); pg.fill('#sc-talk-email','a@b.co'); pg.fill('#sc-talk-message','hi'); pg.click('.sc-talk form button'); pg.wait_for_timeout(5500); print(pg.inner_text('.sc-talk__status'))
    pg.fill('#mtf-email','a@b.co'); pg.evaluate("document.querySelector('.mtf__nl').requestSubmit()"); pg.wait_for_timeout(5500); print(pg.inner_text('.mtf__status')); print(sent)
