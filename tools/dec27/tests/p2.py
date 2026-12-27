import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for n,w,h,t in(('d',1440,810,False),('m',390,844,True)):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=t,is_mobile=t); pg=await cx.new_page()
      pg.on('pageerror',lambda e:print('ERR',str(e)[:300])); pg.on('console',lambda m:print('CON',m.text[:200]) if m.type=='error' and 'ERR_' not in m.text else None)
      await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
      for l in('en','ja'):
        await pg.goto(f'http://localhost:8080/?lang={l}'); await pg.wait_for_timeout(2600); await pg.screenshot(path=f'/tmp/rv/h_{n}_{l}_0.png')
        tx=[]
        for _ in range(3): await pg.wait_for_timeout(3000); tx.append(await pg.evaluate("document.querySelector('.hth-text').textContent"))
        print(n,l,tx,await pg.evaluate("document.querySelector('h1').ariaLabel"))
        await pg.screenshot(path=f'/tmp/rv/h_{n}_{l}_1.png')
        await pg.evaluate("document.querySelector('.stand').scrollIntoView({behavior:'instant'})"); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'/tmp/rv/h_{n}_{l}_2.png'); print(await pg.evaluate("[scrollY,document.querySelector('.stand').getBoundingClientRect().top,document.documentElement.scrollWidth]"))
        await pg.goto(f'http://localhost:8080/products/?lang={l}'); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'/tmp/rv/h_{n}_{l}_3.png',full_page=t)
    await b.close()
asyncio.run(main())
