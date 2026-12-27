import asyncio,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':1440,'height':810},device_scale_factor=1.5); pg.on('pageerror',lambda e:print('ERR',str(e)[:700])); pg.on('console',lambda m:print(m.text[:300]) if m.type=='error' and 'FAILED' not in m.text else None)
    await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    await pg.goto('http://localhost:8080/product/?lang=en'); await pg.wait_for_function("document.querySelector('#metorom-film').dataset.ready==='1'",timeout=90000)
    for i,(c,q) in enumerate([(3,.02),(3,.5),(1,.5)]):
      await pg.evaluate(f"(()=>{{const p=document.querySelector('#metorom-film')._parts[{c}];scrollTo({{top:(p.s0+p.w*{q})*innerHeight,behavior:'instant'}})}})()"); await pg.wait_for_timeout(float(sys.argv[2]) if len(sys.argv)>2 else 3000); await pg.screenshot(path=f'/tmp/rv/{sys.argv[1]}_{i}.png')
    await b.close()
asyncio.run(main())
