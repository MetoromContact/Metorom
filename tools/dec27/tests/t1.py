import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=await b.new_context(viewport={'width':1280,'height':720}); sent=[]; cnt=[0]
    async def rt(r):
      u=r.request.url
      if 'web3forms' in u:
        if r.request.method=='POST': sent.append(json.loads(r.request.post_data)['subject'])
        return await r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body='{"success":true}')
      if 'waitlist.json' in u and cnt[0]: return await r.fulfill(status=200,content_type='application/json',body='{"count":128}')
      if 'localhost' in u: return await r.continue_()
      if 'fonts.g' in u: return await r.fulfill(status=200,content_type='text/css',body='')
      await r.abort()
    await c.route('**/*',rt)
    async def op(path):
      pg=await c.new_page(); pg.v=[]; pg.on('console',lambda m:pg.v.append(m.text[:200]) if m.type in('error','warning') and 'GL Driver' not in m.text else None); pg.on('pageerror',lambda x:pg.v.append('ERR '+str(x)[:300]))
      await pg.goto('http://localhost:8080'+path,wait_until='load'); await pg.wait_for_timeout(2500); return pg
    # forms, with and without a head count
    for n in(0,1):
      cnt[0]=n; pg=await op('/product/?lang=en'); await pg.wait_for_function("document.querySelector('#metorom-film').dataset.ready==='1'",timeout=60000)
      print('loader gone',await pg.evaluate("!document.querySelector('.mt-load')"))
      await pg.locator('#wl-email').scroll_into_view_if_needed(); await pg.wait_for_timeout(1800); print('count hidden:',await pg.evaluate("document.querySelector('.sc-waitlist__count').hidden"),await pg.evaluate("document.querySelector('.sc-waitlist__count').innerText"))
      if n: await pg.screenshot(path='/tmp/rv/wl.png')
      await pg.fill('#wl-email','bad'); await pg.press('#wl-email','Enter'); print(await pg.inner_text('.sc-waitlist__msg'))
      await pg.fill('#wl-email','a@example.com'); await pg.press('#wl-email','Enter'); await pg.wait_for_timeout(2000); print(await pg.inner_text('.sc-waitlist__msg'),'|',await pg.evaluate("document.querySelector('.sc-waitlist__count b').textContent"))
      if n==0: # one to one: film time follows the scroll in the same frame
        await pg.evaluate("window.scrollTo({top:0,behavior:'instant'})"); await pg.mouse.move(600,400)
        r=await pg.evaluate("""async()=>{const f=document.querySelector('#metorom-film');let worst=0,n=0;for(let i=0;i<40;i++){window.scrollBy({top:150,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const s=scrollY;await new Promise(r=>requestAnimationFrame(r));if(Math.abs(scrollY-s)>1)worst=1;n++}return [worst,scrollY]}"""); print('scroll stays put, no snapping:',r)
      print('problems',pg.v); await pg.close()
    for path in ['/','/products/','/contact/','/textedit/','/products/textedit/','/product/textedit/','/contact/textedit/']:
      pg=await op(path)
      print(path,'problems',pg.v, 'dead links', await pg.evaluate("""async()=>{const o=[];for(const h of new Set([...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute('href').split('#')[0]))){const r=await fetch(h);if(!r.ok)o.push(h)}return o}"""))
      if path in('/','/contact/'):
        if path=='/contact/':
          fs=pg.locator('main form'); await fs.locator('input:not([type=checkbox]):not([tabindex="-1"])').nth(0).fill('T'); await fs.locator('input[type=email]').first.fill('t@example.com'); await fs.locator('textarea').first.fill('hi'); await fs.locator('button[type=submit]').first.click(); await pg.wait_for_timeout(2500)
          await pg.click('.mt-shell .sc-language-toggle'); await pg.wait_for_timeout(600); print('contact lang ->',await pg.evaluate("document.documentElement.lang+' '+document.querySelector('main h1,main h2').innerText"))
        await pg.fill('#mtf-email','n@example.com'); await pg.press('#mtf-email','Enter'); await pg.wait_for_timeout(2200)
      await pg.close()
    print('sent',sent)
    # the text editor's live preview of a home edit
    pg=await op('/textedit/'); await pg.evaluate("""()=>localStorage.setItem('metorom-textedit-preview',JSON.stringify({v:1,t:1,items:[{id:'home.punch',lang:'en',from:'x',to:'Made with\\n*earth*, *craft*\\nand *care*.',home:1},{id:'film.1.title',lang:'en',from:'',to:'Test bass',film:[1,'title']}]}))"""); await pg.close()
    pg=await op('/?textpreview=1&lang=en'); print('preview home:',repr(await pg.evaluate("document.querySelector('.hth-text').innerText"))); await pg.close()
    pg=await op('/product/?textpreview=1&lang=en'); print('preview film:',await pg.evaluate("document.querySelectorAll('.mf__title')[1].innerText")); await pg.close()
    await b.close()
    # no WebGL at all, and reduced motion
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-gpu','--disable-3d-apis']); pg=await b.new_page(); v=[]; pg.on('pageerror',lambda x:v.append(str(x)[:300])); await pg.goto('http://localhost:8080/product/?lang=en'); await pg.wait_for_timeout(3000); print('no webgl:',await pg.evaluate("document.querySelector('#metorom-film').className"),v,await pg.evaluate("!!document.querySelector('.mt-load')")); await pg.screenshot(path='/tmp/rv/nogl.png'); await b.close()
asyncio.run(main())
