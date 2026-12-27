import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for n,w,h,t,l in(('d',1280,720,False,'en'),('m',390,844,True,'ja')):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=t,is_mobile=t); pg=await cx.new_page()
      pg.on('pageerror',lambda e:print('ERR',str(e)[:300])); pg.on('console',lambda m:print('CON',m.type,m.text[:200]) if m.type in('error','warning') and 'ERR_' not in m.text else None)
      await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
      await pg.goto(f'http://localhost:8080/product/?lang={l}'); await pg.wait_for_function("document.querySelector('#metorom-film').dataset.ready==='1'",timeout=90000); await pg.wait_for_timeout(6000)
      for i in range(11):
        await pg.evaluate(f"(()=>{{const p=document.querySelector('#metorom-film')._parts[{i}];scrollTo({{top:(p.s0+p.w*.5)*innerHeight,behavior:'instant'}})}})()"); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'/tmp/rv/f_{n}_{i}.png')
    await b.close()
asyncio.run(main())
