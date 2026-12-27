import asyncio,base64,io,struct,numpy as np,sys
from playwright.async_api import async_playwright
from PIL import Image
S=1600
# name, unit (px of 1600), centre y shift, time, extra
SC=[('nature',16.2,-1.2,5.3),('tradition',24,-2.5,.6),('quality',20,5.4,float(sys.argv[1]) if len(sys.argv)>1 else 12.2)]
JS='''([n,u,dy,te,S])=>{const c=document.createElement('canvas');c.width=c.height=S;const a=c.getContext('2d');a.lineCap='round';a.lineJoin='round';a.strokeStyle=a.fillStyle='#fff';
const st={cx:S/2,cy:S/2+dy*u,w:S,h:S,u},N={ctx:a,W:1280,H:S,lw:n==='quality'?3.6:3.8,stage:st,te,p:.5,X:e=>S/2+e*u,Y:e=>S/2+(e+dy)*u};
({nature:()=>__F.jC(N),tradition:()=>__F.BoYf(N,te),quality:()=>__F.FaceQ(N)})[n]();return c.toDataURL()}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=await b.new_page(viewport={'width':1280,'height':720})
    await pg.route('**/*',lambda r: r.abort() if 'localhost' not in r.request.url else r.continue_())
    await pg.goto('http://localhost:8083/h.html'); await pg.wait_for_function('window.__F')
    for n,u,dy,te in SC:
      d=await pg.evaluate(JS,[n,u,dy,te,S]); Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).save(f'{n}.png')
    await b.close()
asyncio.run(main())
W=Image.new('RGB',(1500,500))
for i,(n,*_) in enumerate(SC):
  im=Image.open(f'{n}.png'); bg=Image.new('RGBA',im.size,'#101d8f'); bg.alpha_composite(im); W.paste(bg.convert('RGB').resize((500,500)),(i*500,0))
W.save('src.png')
