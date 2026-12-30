import sys
from playwright.sync_api import sync_playwright
from PIL import Image
S='/home/claude/work/shots/'
# pg.py out  "url|w|h|scroll|lang" ...
out=sys.argv[1]; ims=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for a in sys.argv[2:]:
        u,w,h,y,l=a.split('|'); pg=b.new_page(viewport={'width':int(w),'height':int(h)}); pg.on('pageerror',lambda e:print('ERR',u,e)); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url or 'fonts.g' in r.request.url else r.abort()); pg.goto('http://localhost:8080'+u+'?lang='+l); pg.wait_for_timeout(3000)
        if u=='/product/':
            for _ in range(80):
                if pg.evaluate("document.querySelector('#metorom-film').dataset.ready")=='1': break
                pg.wait_for_timeout(400)
        pg.evaluate("y=>scrollTo({top:y<0?document.documentElement.scrollHeight+y+innerHeight:y*innerHeight,behavior:'instant'})",float(y)); pg.wait_for_timeout(4500 if u=='/product/' else 1300); pg.screenshot(path=S+'t.png'); ims.append(Image.open(S+'t.png').convert('RGB').copy()); pg.close()
H=620; r=[i.resize((round(i.width*H/i.height),H)) for i in ims]; rows=[];cur=[];x=0
for i in r:
    if cur and x+i.width>2000: rows.append(cur);cur=[];x=0
    cur.append(i);x+=i.width+12
rows.append(cur); m=Image.new('RGB',(2000,len(rows)*(H+12)),'#e33')
for k,row in enumerate(rows):
    x=0
    for i in row: m.paste(i,(x,k*(H+12)));x+=i.width+12
m.save(S+out)
