import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for nm,js,bn in(('old','/old.js','/oldbin'),('new','/assets/gs1-real.js','/assets/model/gs1-real.bin')):
        pg=b.new_page(viewport={'width':1280,'height':720})
        def rt(r):
            u=r.request.url
            if u.endswith('/old.js'): r.fulfill(path='/home/claude/work/old.js',content_type='text/javascript')
            elif u.endswith('/oldbin'): r.fulfill(path='/home/claude/work/gs1-v2.bin')
            elif u.endswith('/blank'): r.fulfill(body='<canvas></canvas>',content_type='text/html')
            else: r.continue_()
        pg.route('**/*',rt); pg.goto('http://localhost:8080/blank'); pg.add_script_tag(url=js)
        print(nm,pg.evaluate("""async(bn)=>{const c=document.querySelector('canvas');const R=await GS1Real.create(c,bn);R.size(1280,720);const gl=R.gl,px=new Uint8Array(4);
          const eye=[45,16,33],tg=[.3,3,0];const n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
          const f=n(eye.map((v,i)=>v-tg[i])),r=n(x([0,1,0],f)),u=x(f,r),V=[r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-d(r,eye),-d(u,eye),-d(f,eye),1],t=1/Math.tan(.3),P=[t/1.778,0,0,0,0,t,0,0,0,0,-1201/1199,-1,0,0,-2400/1199,0],m=new Float32Array(16);
          for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+j]*V[i*4+k];m[i*4+j]=s}
          const go=(b,q=1)=>{const a=performance.now();for(let i=0;i<5;i++){R.render({vp:m,eye,bg:[.957,.953,.937],lift:0,off:{},blur:b,q});gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}return Math.round((performance.now()-a)/5)};go(0);return [go(0),go(.4),go(.4,.7),go(.4,.5),gl.getError()]}""",bn))
    b.close()
