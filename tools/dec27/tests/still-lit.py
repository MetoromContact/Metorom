from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page()
    pg.route('**/*',lambda r:r.fulfill(body='<canvas></canvas>',content_type='text/html') if r.request.url.endswith('/blank') else r.continue_()); pg.goto('http://localhost:8080/blank'); pg.add_script_tag(content=open('/tmp/lit.js').read())
    d=pg.evaluate("""async()=>{const c=document.querySelector('canvas'),W=1680,H=1440;const R=await GS1Real.create(c,'/assets/model/gs1-real.bin');R.size(W,H);
      const tg=[.3,2.9,0],eye=[tg[0]+62*Math.cos(.22)*Math.cos(.56),tg[1]+62*Math.sin(.22),62*Math.cos(.22)*Math.sin(.56)];const n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      const f=n(eye.map((v,i)=>v-tg[i])),r=n(x([0,1,0],f)),u=x(f,r),V=[r[0],u[0],f[0],0,r[1],u[1],f[1],0,r[2],u[2],f[2],0,-d(r,eye),-d(u,eye),-d(f,eye),1],t=1/Math.tan(.225),P=[t*H/W,0,0,0,0,t,0,0,0,0,-1201/1199,-1,0,0,-2400/1199,0],m=new Float32Array(16);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+j]*V[i*4+k];m[i*4+j]=s}
      const pr=q=>{const w=[0,1,2,3].map(i=>m[i]*q[0]+m[4+i]*q[1]+m[8+i]*q[2]+m[12+i]);return [(w[0]/w[3]*.5+.5)*W,(.5-w[1]/w[3]*.5)*H]};
      R.render({vp:m,eye,bg:[.957,.953,.937],lift:0,off:{},paper:0});let u2=c.toDataURL();while(R.refine())u2=c.toDataURL();u2=c.toDataURL();
      return [u2,[[5.5,-6,12],[5.5,-6,-12],[-4.8,-6,-12],[-4.8,-6,12]].map(pr)]}""")
    open('/home/claude/work/shots/lit.png','wb').write(base64.b64decode(d[0].split(',')[1])); open('/home/claude/work/shots/lit.txt','w').write(repr(d[1])); b.close()
