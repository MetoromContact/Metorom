import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=await b.new_context(viewport={'width':1280,'height':720}); pg=await c.new_page(); v=[]
    pg.on('pageerror',lambda x:v.append('ERR '+str(x)[:200])); pg.on('console',lambda m:v.append(m.text[:200]) if m.type=='error' else None); pg.on('requestfailed',lambda r:v.append('FAIL '+r.url[:140]) if r.url.startswith('file') else None)
    await pg.goto('file:///tmp/pv/metorom-preview/index.html'); await pg.wait_for_timeout(3000); print(await pg.title(),v); await pg.screenshot(path='/tmp/pv/0.png')
    # walk through it by clicking, like a visitor
    await pg.click('.sc-language-toggle'); await pg.wait_for_timeout(500)
    await pg.click('.sc-desktop-nav a:nth-of-type(2)'); await pg.wait_for_timeout(3500); await pg.screenshot(path='/tmp/pv/1.png')
    await pg.click('.shop__hero'); await pg.wait_for_function("document.querySelector('#metorom-film')&&document.querySelector('#metorom-film').dataset.ready==='1'",timeout=60000); await pg.wait_for_timeout(1500); print(pg.url[-30:]); await pg.screenshot(path='/tmp/pv/2.png')
    await pg.evaluate("window.scrollTo({top:innerHeight*11.3,behavior:'instant'})"); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/pv/3.png')
    await pg.fill('#wl-email','a@example.com'); await pg.press('#wl-email','Enter'); await pg.wait_for_timeout(1500); print(await pg.inner_text('.sc-waitlist__msg'))
    await pg.click('.sc-nav-cta'); await pg.wait_for_timeout(3000); print(pg.url[-30:],await pg.evaluate("document.querySelector('main').innerText.slice(0,60)")); await pg.click('.sc-brand'); await pg.wait_for_timeout(1500); print(pg.url[-30:]); print('problems',[x for x in v if 'ERR_' not in x or 'file' in x]); await b.close()
asyncio.run(main())
