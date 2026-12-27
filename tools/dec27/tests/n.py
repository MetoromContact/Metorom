import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=await b.new_page(viewport={'width':1280,'height':720}); pg.on('pageerror',lambda e:print('ERR',e))
    await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    cur="[...document.querySelectorAll('.sc-desktop-nav a[aria-current]')].map(a=>a.getAttribute('href'))"
    await pg.goto('http://localhost:8080/?lang=en'); await pg.wait_for_timeout(1500); print(await pg.evaluate(cur))
    await pg.click('.sc-desktop-nav a[href="/#about"]'); await pg.wait_for_timeout(2500); print(await pg.evaluate(cur),await pg.evaluate('scrollY')); await pg.mouse.move(600,600); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/rv/n.png')
    await pg.goto('http://localhost:8080/product/?lang=en'); await pg.wait_for_timeout(1500); print(await pg.evaluate(cur)); await pg.click('.sc-desktop-nav a[href="/#about"]'); await pg.wait_for_timeout(4000); print(pg.url,await pg.evaluate('[scrollY,innerHeight]'))
    # home text editor preview
    await pg.goto('http://localhost:8080/textedit/'); await pg.wait_for_timeout(1500); print((await pg.evaluate("document.body.innerText"))[:900])
    await b.close()
asyncio.run(main())
