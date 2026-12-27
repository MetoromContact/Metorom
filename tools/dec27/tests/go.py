import asyncio,sys,time
from playwright.async_api import async_playwright
# go.py out path w h touch lang dpr y1,y2..
async def main():
  out,path,w,h,touch,lang,dpr,ys=sys.argv[1:9]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=await b.new_context(viewport={'width':int(w),'height':int(h)},has_touch=touch=='1',is_mobile=touch=='1',device_scale_factor=float(dpr))
    pg=await c.new_page(); er=[]
    pg.on('pageerror',lambda x:er.append('ERR '+str(x)[:300])); pg.on('console',lambda m: er.append(m.text[:250]) if m.type in('error',) and 'ERR_FAILED' not in m.text else None)
    await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    await pg.goto('http://localhost:8080'+path+'?lang='+lang,wait_until='load')
    if 'product/' in path: await pg.wait_for_function("document.querySelector('#metorom-film').dataset.ready==='1'",timeout=90000)
    await pg.wait_for_timeout(2500)
    H=await pg.evaluate("document.documentElement.scrollHeight"); print('height',H,'screens',H/int(h),'xoverflow',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
    for i,y in enumerate(ys.split(',')):
      if y.startswith('c'): # chapter c<i>:<q>
        k,q=y[1:].split(':'); v=await pg.evaluate(f"(()=>{{const p=document.querySelector('#metorom-film')._parts[{k}];return (p.s0+p.w*{q})*document.querySelector('.mf__stage').offsetHeight}})()")
      else: v=float(y); v=v*(H-int(h)) if v<=1 else v
      await pg.evaluate("y=>window.scrollTo({top:y,behavior:'instant'})",v); await pg.wait_for_timeout(1800)
      await pg.screenshot(path=f'{out}_{i}.png')
    print('errors',er); await b.close()
asyncio.run(main())
