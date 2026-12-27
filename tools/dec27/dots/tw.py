import asyncio,base64
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:500])); await pg.goto('http://localhost:8082/t.html'); await pg.wait_for_function('window.ok',timeout=60000)
    d=await pg.evaluate("go('tradition',1600,2.2)"); open('/tmp/dt/tower.png','wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
