from playwright.sync_api import sync_playwright
from PIL import Image
V=[('a',1440,900,0),('b',1920,1080,0),('c',1280,640,0),('d',820,1180,1),('e',390,844,1),('f',360,640,1)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); ims=[]
    for n,w,h,m in V:
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=bool(m),has_touch=bool(m)); pg=c.new_page(); er=[]; pg.on('response',lambda r:er.append(r.url) if r.status>=400 else None)
        pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); pg.goto('http://localhost:8080/products/?lang=en'); pg.wait_for_timeout(1300)
        pg.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); pg.wait_for_timeout(400)
        pg.screenshot(path=f'/home/claude/work/shots/p_{n}.png',full_page=True); print(n,er,pg.evaluate("[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight]"))
        i=Image.open(f'/home/claude/work/shots/p_{n}.png').convert('RGB'); ims.append(i.resize((int(i.width*620/i.height),620)))
    W=2200; m=Image.new('RGB',(W,1260),'white'); x=y=0
    for i in ims:
        if x+i.width>W: x=0; y+=640
        m.paste(i,(x,y)); x+=i.width+20
    m.save('/home/claude/work/shots/prod.png')
