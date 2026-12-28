from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h,m in(('d',1440,900,False),('p',390,844,True)):
        c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m); pg=c.new_page(); er=[]; pg.on('console',lambda x:er.append(x.text[:200]) if x.type=='error' and 'ERR_' not in x.text else None); pg.on('response',lambda r:er.append(r.url) if r.status>=400 else None)
        pg.route('**/*',lambda r:r.continue_() if 'localhost' in r.request.url else r.abort()); pg.goto('http://localhost:8080/products/?lang=en'); pg.wait_for_timeout(1500)
        if m: pg.evaluate("scrollTo(0,470)"); pg.wait_for_timeout(900)
        pg.screenshot(path=f'/home/claude/work/shots/prod-{n}.png'); print(n,er)
