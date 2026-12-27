import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    cx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=3,has_touch=True,is_mobile=True); pg=await cx.new_page()
    await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    await pg.goto('http://localhost:8080/?lang=en'); await pg.wait_for_timeout(2500)
    for i in range(3): await pg.screenshot(path=f'/tmp/rv/v{i}.png',clip=dict(x=20,y=140,width=240,height=240)); await pg.wait_for_timeout(90)
    # reduced motion and no webgl
    for kw,init in(({'reduced_motion':'reduce'},''),({},"const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}")):
      c2=await b.new_context(viewport={'width':1280,'height':720},**kw); q=await c2.new_page(); q.on('pageerror',lambda e:print('ERR',e)); 
      if init: await q.add_init_script(init)
      await q.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
      await q.goto('http://localhost:8080/?lang=en'); await q.wait_for_timeout(2000); x=await q.screenshot(clip=dict(x=100,y=110,width=1080,height=400)); await q.wait_for_timeout(300); y=await q.screenshot(path='/tmp/rv/vv.png',clip=dict(x=100,y=110,width=1080,height=400)); print('still:',x==y)
    await b.close()
asyncio.run(main())
