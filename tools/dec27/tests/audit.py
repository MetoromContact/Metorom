from playwright.sync_api import sync_playwright
import json,collections
JS='''()=>{const R={thin:{},colors:{},shadow:{},wrapBtn:[],lines:{},vh:[]};const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!="hidden"&&c.display!="none"};
for(const e of document.querySelectorAll("body *")){if(!vis(e))continue;const c=getComputedStyle(e);const own=[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim());
if(own){const s=parseFloat(c.fontSize),w=+c.fontWeight;if(s<14||(s<18&&w<400)){const k=s+"px/"+w+" "+(e.className||e.tagName);R.thin[k]=e.textContent.trim().slice(0,30)}R.colors[c.color]=(R.colors[c.color]||0)+1}
if(c.backgroundColor!="rgba(0, 0, 0, 0)")R.colors["bg "+c.backgroundColor]=(R.colors["bg "+c.backgroundColor]||0)+1;
if(c.boxShadow!="none")R.shadow[c.boxShadow]=e.className+"";
for(const s of["Top","Right","Bottom","Left"])if(parseFloat(c["border"+s+"Width"])>0&&c["border"+s+"Style"]!="none"){const k=(e.className||e.tagName)+" "+s;R.lines[k]=c["border"+s+"Color"]}
if((e.tagName=="BUTTON"||e.tagName=="A")&&own){const g=document.createRange();g.selectNodeContents(e);const t=new Set([...g.getClientRects()].map(r=>Math.round(r.top/8)));if(t.size>1)R.wrapBtn.push([e.className,e.textContent.trim().slice(0,30),t.size])}}
R.sw=document.documentElement.scrollWidth;R.iw=innerWidth;const xs=[...document.querySelectorAll("body *")].filter(e=>vis(e)&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className+"").slice(0,6);R.over=xs;return R}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for u in('/','/products/','/product/','/contact/','/textedit/'):
        for w,h in((1440,900),(1024,700),(390,844),(320,640)):
            for l in('en','ja'):
                pg=b.new_page(viewport={'width':w,'height':h}); pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url or 'fonts.g' in r.request.url else r.abort()); pg.goto('http://localhost:8080'+u+'?lang='+l); pg.wait_for_timeout(2500); pg.evaluate("scrollTo(0,1e6)"); pg.wait_for_timeout(500); r=pg.evaluate(JS); pg.evaluate("scrollTo(500,0)"); sx=pg.evaluate("scrollX")
                print('##',u,w,l,'scrollW',r['sw'],r['iw'],'scrollX',sx,'wrap',r['wrapBtn'])
                if (w in(1440,390)) and l=='en':
                    for k in('thin','colors','shadow','lines'): print('  ',k,json.dumps(r[k],ensure_ascii=False)[:2600])
                    print('   over',r['over'])
                pg.close()
