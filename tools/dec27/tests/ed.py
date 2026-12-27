import json
from playwright.sync_api import sync_playwright
d=json.load(open('/home/claude/metorom/assets/textedit/text.json'))
B='http://localhost:8080'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    for pg in d['pages']:
        cx=b.new_context(viewport={'width':1280,'height':800})
        cx.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort())
        ed=cx.new_page(); errs=[]
        url=pg['url']; ed.on('pageerror',lambda e:errs.append(str(e)))
        ed.goto(B+('/textedit/?page=shared' if pg['id']=='shared' else url+'textedit/')); ed.wait_for_selector('textarea')
        want={'en':{},'ja':{}}; n=0
        for s in pg['sections']:
            for it in s['items']:
                for l in (['en'] if it.get('single') else ['en','ja']):
                    n+=1; v=f'QX{n}Z' if it['id']!='home.punch' else '[QXaZ, QXbZ, QXcZ] end'
                    f=ed.locator(f'[id="f-{it["id"]}-{l}"]')
                    if not f.count(): print('NOFIELD',it['id'],l); continue
                    f.fill(v)
                    for k in (['en','ja'] if it.get('single') else [l]): want[k][it['id']]=(v if it['id']!='home.punch' else 'QXaZ',it[l],it.get('pv'))
        for l in ('en','ja'):
            t=cx.new_page(); t.on('pageerror',lambda e:errs.append(str(e)))
            t.goto(B+url+'?textpreview=1&lang='+l,wait_until='domcontentloaded'); t.wait_for_timeout(6000)
            h=t.evaluate("document.title+' '+document.documentElement.outerHTML")
            miss=[(k,w[1][:40],w[2]) for k,w in want[l].items() if w[0] not in h]
            print(pg['id'],l,'edits',len(want[l]),'missing',len(miss)); [print('   ',m) for m in miss]
            if pg['id']=='product':
                print('   film:',t.evaluate("[...document.querySelectorAll('.mf__part')].map(e=>e.textContent)"))
                # live update while open
                ed.locator(f'[id="f-film.0.title-{l}"]').fill('LIVE'+l); t.wait_for_timeout(1500)
                print('   live:',t.evaluate("document.querySelector('.mf__part').textContent+' | opacity '+getComputedStyle(document.querySelector('.mf__part')).opacity"))
                t.screenshot(path=f'/home/claude/work/film-{l}.png')
            t.close()
        if errs: print('ERR',set(errs))
        cx.close()
    b.close()
