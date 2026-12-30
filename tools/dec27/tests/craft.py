import re,json,colorsys
R='/home/claude/metorom/'; P='/home/claude/work/tools/tools/dec27/pages.py'
rd=lambda f:open(R+f).read()
def wr(f,s): open(R+f,'w').write(s)
def sub(s,*pairs):
    for a,b in pairs:
        assert a in s,a[:90]; s=s.replace(a,b)
    return s
H=(233.9/360)
def hsl(s,l): r,g,b=colorsys.hls_to_rgb(H,l/100,s/100); return '#%02x%02x%02x'%tuple(round(x*255) for x in(r,g,b))
C=dict(night=hsl(60,13),deep=hsl(66,31),soft=hsl(34,42),line=hsl(42,84),field=hsl(34,62),paper=hsl(45,97),wash=hsl(50,94),onink=hsl(70,88))
print(C)
def ease(rgb,a0,a1,p0=0,p1=100,n=7): # smooth start and end instead of a straight ramp
    o=[]
    for i in range(n+1):
        t=i/n; k=t*t*(3-2*t); o.append(f"rgba({rgb},{round(a0+(a1-a0)*k,3):g}) {round(p0+(p1-p0)*t,1):g}%")
    return ','.join(o)
INK='16,29,143'
wr('assets/tokens.css',f'''/* metorom design system. Every page loads this file first; colours, sizes, corners, shadows and the focus ring live only here.
   One hue: every tint and shade below is the brand navy (hue 234) made lighter or darker. */
:root{{
  --ink:#101d8f;          /* navy: headings, dots, buttons */
  --deep:{C['deep']};         /* full-width dark sections */
  --night:{C['night']};        /* near-black: the Contact button */
  --mut:{C['soft']};          /* running text on white or paper */
  --on-ink:{C['onink']};       /* running text on navy */
  --paper:{C['paper']};        /* quiet sections */
  --wash:{C['wash']};         /* highlight behind a link you point at */
  --line:{C['line']};         /* the few hairlines */
  --field:{C['field']};        /* edge of a form field */
  --glass:rgba(250,250,254,.78);--glass-solid:rgba(250,250,254,.93);
  --gut:max(3.7vw,24px);  /* the one left and right edge of every page */
  --text-s:clamp(.9375rem,1vw,1rem);--text:clamp(1rem,1.2vw,1.2rem); /* nothing readable is smaller than 14px */
  --pill:999px;--round:24px;
  --shadow-s:0 0 0 1px rgba({INK},.07),0 10px 28px rgba({INK},.09);
  --shadow:0 0 0 1px rgba({INK},.08),0 16px 40px rgba({INK},.14);
  --ring:var(--ink)}}
html{{hanging-punctuation:first last;overflow-x:clip}}
/* buttons keep their words on one line */
button,[role=button],.go,.sc-nav-cta,.sc-mobile-menu__cta{{white-space:nowrap}}
/* keyboard focus is always visible */
html body :focus-visible{{outline:2px solid var(--ring)!important;outline-offset:3px}}
.stand,.sc-waitlist,.shop__cell--link{{--ring:#fff}}
code,kbd,samp,pre{{font-variant-numeric:slashed-zero;font-feature-settings:"zero"}}
''')
# ---------- site.css
s=rd('assets/site.css')
s=sub(s,(':root{--ink:#101d8f;--deep:#1f1e87;--paper:#f4f3ef;--mut:rgba(16,29,143,.66);--gut:max(3.7vw,24px)}\n',''),
 ('metorom: shared look of the hand-written pages (home, products, Ground Sound I)','metorom: the hand-written pages (home, products, Ground Sound I). Colours, sizes and the focus ring come from tokens.css'),
 ('scrollbar-color:#7d91c4 #f1f4fb','scrollbar-color:var(--field) var(--paper)'),
 ('.lead{margin:0;font-size:clamp(1rem,1.2vw,1.2rem)','.lead{margin:0;font-size:var(--text)'),
 ('.go:focus-visible{outline:2px solid currentColor;outline-offset:6px}\n',''),
 ('.stand .lead{color:rgba(255,255,255,.78)}','.stand .lead{color:var(--on-ink)}'),
 ('background:#f7f7f5','background:var(--paper)'),
 ('.shop__txt{position:absolute;left:clamp(22px,2.6vw,44px)','.shop__txt{position:absolute;left:var(--gut)'),
 ('.shop__sub{font-size:clamp(.875rem,1vw,1rem)','.shop__sub{font-size:var(--text-s)'),
 ('.shop__cell+.shop__cell{border-left:1px solid rgba(16,29,143,.18)}\n',''),
 ('.shop__cell--link .shop__sub{color:rgba(255,255,255,.82)}','.shop__cell--link .shop__sub{color:var(--on-ink)}'),
 ('.shop a:focus-visible{outline:3px solid var(--ink);outline-offset:-6px}.shop a.shop__cell--link:focus-visible{outline-color:#fff}','html body a.shop__cell--link:focus-visible{outline-offset:-8px}'),
 ('.shop__open{position:absolute;left:clamp(22px,2.6vw,44px)','.shop__open{position:absolute;left:var(--gut)'),
 ('color:rgba(255,255,255,.85)}\n.sc-waitlist__count[hidden]','color:var(--on-ink)}\n.sc-waitlist__count[hidden]'),
 ('color:rgba(255,255,255,.66)}','color:var(--on-ink)}'),
 ('font-size:16px;outline:none;transition:border-color .2s,background .2s}','font-size:16px;transition:border-color .2s,background .2s}'),
 ('font:inherit;font-size:16px;outline:none}','font:inherit;font-size:16px}'),
 ('.sc-waitlist__email:focus{border-color:#fff;background:rgba(255,255,255,.12);box-shadow:0 0 0 3px rgba(255,255,255,.2)}','.sc-waitlist__email:focus{border-color:#fff;background:rgba(255,255,255,.12)}'),
 ('.sc-buy__form input:focus{border-color:#fff;background:rgba(255,255,255,.12);box-shadow:0 0 0 3px rgba(255,255,255,.2)}','.sc-buy__form input:focus{border-color:#fff;background:rgba(255,255,255,.12)}'),
 ('.sc-waitlist__form button:focus-visible{outline:2px solid #fff;outline-offset:4px}\n',''),
 ('.sc-buy__open:focus-visible,.sc-buy button:focus-visible{outline:2px solid #fff;outline-offset:3px}\n',''),
 ('font-size:15px;color:rgba(255,255,255,.88)}','font-size:var(--text-s);color:#fff}'),('font-size:15px;color:rgba(255,255,255,.8)}','font-size:var(--text-s);color:var(--on-ink)}'),
 ('.sc-waitlist__form{display:flex;flex-wrap:wrap;','.sc-waitlist__form{display:flex;'),('.sc-waitlist__email{flex:1 1 260px;','.sc-waitlist__email{flex:1 1 0;width:0;'),
 ('@media (max-width:599px){.sc-waitlist__form{flex-direction:column}.sc-waitlist__email{flex:0 0 56px}}','@media (max-width:599px){.sc-waitlist__form{gap:8px}.sc-waitlist__form button{padding:0 26px}}'),
 ('background:url(/assets/lineup/taiko-glass.webp) center/cover}','background:var(--paper) url(/assets/lineup/taiko-glass.webp) center/cover;background-color:#8f97d0;background-blend-mode:luminosity}'),
 ('linear-gradient(128deg,rgba(255,255,255,.62),rgba(255,255,255,.14) 34%,rgba(255,255,255,.05) 62%,rgba(255,255,255,.34))',f'linear-gradient(128deg,{ease("255,255,255",.6,.06,0,52,6)},{ease("255,255,255",.06,.34,62,100,5)})'),
 ('radial-gradient(58% 34% at 72% 26%,rgba(255,232,190,.34),rgba(255,228,180,.13) 48%,transparent 100%),radial-gradient(46% 40% at 52% 60%,rgba(255,234,196,.20),rgba(255,230,186,.07) 55%,transparent 100%)',f'radial-gradient(58% 34% at 72% 26%,{ease("255,230,186",.34,0)}),radial-gradient(46% 40% at 52% 60%,{ease("255,232,192",.2,0)})'),
 ('linear-gradient(transparent,rgba(255,234,194,.05) 18%,rgba(255,236,200,.17) 38%,rgba(255,238,204,.24) 50%,rgba(255,236,200,.17) 62%,rgba(255,234,194,.05) 82%,transparent)',f'linear-gradient({ease("255,236,200",0,.24,0,50,6)},{ease("255,236,200",.24,0,50,100,6)})'))
s=s.replace('linear-gradient(90deg,transparent,rgba(0,0,0,.5) 22%,#000 55%)',f'linear-gradient(90deg,{ease("0,0,0",0,1,0,55,6)})')
i=s.index('.shop__foot{background:#fff;border-top'); j=s.index('@media (max-width:899px),(max-aspect-ratio:11/10){\n  .shop{')
s=s[:i]+'''/* the three columns of the footer stand under the three boxes */
.shop__foot{background:#fff;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:16px;padding:clamp(22px,2.4vw,34px) 0 clamp(18px,2vw,28px);font-size:var(--text-s);line-height:1.5}
.shop__foot>div,.shop__legal>*{padding-left:var(--gut);justify-self:start}
.shop__foot p{margin:0 0 4px;color:var(--mut)}
.shop__foot ul{list-style:none;margin:0;padding:0;display:grid;gap:2px;justify-items:start}
.shop__brand b{display:block;font-size:20px;line-height:1.3;letter-spacing:-.02em;margin-bottom:4px}
.shop__legal{grid-column:1/-1;display:grid;grid-template-columns:subgrid;color:var(--mut)}
.shop__legal>:last-child{grid-column:3}
/* the highlight sticks out past the words, so the words stay on the edge */
.shop__foot a>span,.shop__foot a:not(:has(span)){border-radius:var(--pill);padding:3px 10px;margin:-3px -10px;transition:background-color .2s}
@media (hover:hover){.shop__foot a:hover>span,.shop__foot a:not(:has(span)):hover{background:var(--wash)}}
'''+s[j:]
s=sub(s,('.shop__cell+.shop__cell{border-left:0;border-top:1px solid rgba(16,29,143,.18)}',''),('.shop__cell .shop__txt{left:22px;top:20px}','.shop__cell .shop__txt{top:24px}'),('.shop__open{left:auto;right:22px;bottom:18px}','.shop__open{left:auto;right:var(--gut);bottom:18px}'))
i=s.index('  .shop__foot{background:#fff;border-top'); j=s.index('\n}',i)
s=s[:i]+'''  .shop__foot{grid-template-columns:repeat(2,minmax(0,1fr));padding:28px 0}.shop__foot a{display:inline-flex;min-height:40px;align-items:center}.shop__foot ul{gap:0}.shop__brand{grid-column:1/-1}.shop__legal{display:block}.shop__legal>*{display:block}'''+s[j:]
wr('assets/site.css',s)
# ---------- footer.css
s=rd('assets/footer.css')
s=sub(s,('background:linear-gradient(to bottom,#fff,rgba(16,29,143,.08));color:#101d8f',f'background:linear-gradient(to bottom,{ease("236,238,248",0,1)});background-color:#fff;color:var(--ink)'),
 ('max-width:1200px;margin:0 auto;padding:64px 40px 40px;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:48px','padding:clamp(64px,6vw,96px) var(--gut) 48px;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px'),
 ('.mtf__intro{grid-column:span 5}','.mtf__intro{grid-column:1/8}'),
 ('max-width:320px;font-size:14px;line-height:22px;color:rgba(16,29,143,.68)','max-width:24em;font-size:var(--text-s);line-height:1.6;color:var(--mut)'),
 ('.mtf__nlTitle{display:block;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}','.mtf__nlTitle{display:block;font-size:var(--text-s);font-weight:600}'),
 ('font-size:13px;line-height:20px;color:rgba(16,29,143,.68)','font-size:var(--text-s);line-height:1.5;color:var(--mut)'),
 ('height:44px;padding:0 14px;border:1px solid rgba(16,29,143,.25)','height:48px;padding:0 20px;border:1px solid var(--field)'),
 ('font-size:16px;outline:none;transition','font-size:16px;transition'),('color:rgba(16,29,143,.45)','color:var(--mut)'),
 ('.mtf__nlRow input:focus-visible{border-color:#101d8f;box-shadow:0 0 0 3px rgba(16,29,143,.15)}\n',''),
 ('.mtf__nlRow button{height:44px;padding:0 22px;','.mtf__nlRow button{height:48px;padding:0 24px;'),('font-size:14px;font-weight:600;cursor:pointer;transition:opacity .2s','font-size:16px;font-weight:600;cursor:pointer;transition:background-color .2s'),
 ('button:hover{opacity:.88}','button:hover{background:var(--deep)}'),
 ('min-height:20px;margin:10px 0 0;font-size:13px;line-height:20px','min-height:24px;margin:10px 0 0;font-size:var(--text-s);line-height:24px'),
 ('.mtf__cols{grid-column:7/span 6;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px}','.mtf__cols{grid-column:8/13;display:grid;grid-template-columns:2fr 3fr;gap:24px}'),
 ('margin:0;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:rgba(16,29,143,.6)','margin:0;font-size:var(--text-s);font-weight:600;color:var(--ink)'),
 ('margin:16px 0 0;padding:0;display:grid;gap:10px;font-size:14px;line-height:20px;color:rgba(16,29,143,.75)','margin:14px 0 0;padding:0;display:grid;gap:8px;justify-items:start;font-size:var(--text-s);line-height:1.5;color:var(--mut)'),
 ('.mtf__cols a:hover{color:#101d8f;text-decoration:underline;text-underline-offset:3px}','/* the highlight sticks out past the words, so the words stay on the edge */\n.mtf__cols a,.mtf__bottom a{padding:4px 12px;margin:-4px -12px;border-radius:var(--pill);transition:background-color .2s,color .2s}\n@media (hover:hover){.mtf__cols a:hover,.mtf__bottom a:hover{color:var(--ink);background:rgba(16,29,143,.09)}}'),
 ('.mtf__strong{font-weight:600;color:#101d8f}','.mtf__strong{font-weight:600}'),
 ('max-width:1200px;margin:0 auto;padding:0 40px 24px;display:flex;align-items:center;gap:24px;font-size:13px;color:rgba(16,29,143,.6)','padding:0 var(--gut) 24px;display:flex;align-items:center;gap:28px;font-size:var(--text-s);color:var(--mut)'),
 ('.mtf__bottom a:hover{color:#101d8f}\n',''),
 ('linear-gradient(to bottom,rgba(16,29,143,.34),rgba(16,29,143,0) 85%)',f'linear-gradient(to bottom,{ease(INK,.34,0,0,90)})'),
 ('.mtf__top{display:block;padding:48px 24px 24px}','.mtf__top{display:block;padding:48px var(--gut) 24px}'),('margin:28px -8px 0','margin:28px -12px 0'),
 ('.mtf__fold li{padding:10px 0;font-size:15px}','.mtf__fold li{padding:10px 0;font-size:16px}'),('padding:0 24px 20px}','padding:0 var(--gut) 20px}'),
 ('.mtf__wave--a{opacity:.05;','/* solid tints: see-through ones would show a darker patch where they cross */\n.mtf__wave--a{fill:#e6e8f5;'),('.mtf__wave--b{opacity:.07;','.mtf__wave--b{fill:#d8dcf0;'))
s=s.replace('font-family:Manrope,"Hiragino Sans","Noto Sans JP","Helvetica Neue",Arial,sans-serif','')
wr('assets/footer.css',s)
# ---------- shell.css, nav-pill.js, film.css
s=rd('assets/shell.css')
s=sub(s,('white-space:nowrap;font-size:13px;font-weight:500','white-space:nowrap;font-size:15px;font-weight:500'),('min-height:39px;padding:0 20px;border-radius:999px;font-size:13px;font-weight:600;color:#fff;background:#171a18','min-height:42px;padding:0 20px;border-radius:var(--pill);font-size:15px;font-weight:600;color:#fff;background:var(--night)'),
 ('min-height:39px;padding:0 12px;font-size:12px;font-weight:600;color:#1d2433;background:none;border:1px solid #bcc3da','min-height:42px;padding:0 16px;font-size:14px;font-weight:600;color:var(--ink);background:var(--wash);border:0'),
 ('display:none;color:#171a18','display:none;color:var(--ink)'),('.mt-shell :focus-visible{outline:2px solid #101d8f;outline-offset:4px}\n',''),('stroke:#101d8f','stroke:var(--ink)'),('color:#dfe4f3','color:var(--line)'))
s=s.replace('color:#101d8f','color:var(--ink)'); wr('assets/shell.css',s)
s=rd('assets/nav-pill.js')
s=sub(s,('background:rgba(251,251,248,.74)!important','background:var(--glass)!important'),('box-shadow:0 0 0 1px rgba(16,29,143,.07),0 10px 28px rgba(16,29,143,.08)!important','box-shadow:var(--shadow-s)!important'),
 ('.mt-scrolled .sc-nav-shell{background:rgba(251,251,248,.9)!important;box-shadow:0 0 0 1px rgba(16,29,143,.08),0 16px 40px rgba(16,29,143,.13)!important}','.mt-scrolled .sc-nav-shell{background:var(--glass-solid)!important;box-shadow:var(--shadow)!important}'),
 ('linear-gradient(90deg,transparent,rgba(255,255,255,.95),transparent)',f'linear-gradient(90deg,{ease("255,255,255",0,.95,0,50,5)},{ease("255,255,255",.95,0,50,100,5)})'),
 ('color:#5b6182!important','color:var(--mut)!important'),('.sc-nav-cta{transition:opacity .2s,transform .15s}\n  .sc-nav-cta:hover{opacity:.88}','.sc-nav-cta{transition:background-color .2s,transform .15s}\n  .sc-nav-cta:hover{background:var(--ink)}'),
 ('background:rgba(251,251,248,.9)!important','background:var(--glass-solid)!important'),('box-shadow:0 0 0 1px rgba(16,29,143,.08),0 18px 44px rgba(16,29,143,.16)','box-shadow:var(--shadow)'),('background:#16181a!important','background:var(--night)!important'))
s=s.replace('#101d8f','var(--ink)'); wr('assets/nav-pill.js',s)
s=rd('assets/film.css'); s=sub(s,('16vh','16svh'),('background:rgba(251,251,248,.95)!important','background:rgba(250,250,254,.95)!important'),('font-family:Manrope,"Helvetica Neue",Arial,sans-serif;color:#101d8f','color:var(--ink)')); wr('assets/film.css',s)
# ---------- send button overlay
s=rd('assets/dart-send.js'); s=sub(s,('border-radius:6px;color:#fff','border-radius:999px;color:#fff'),('font:500 14px/1 Manrope,sans-serif','font:600 16px/1 Inter,sans-serif'),('font:600 15px/1 Manrope,sans-serif','font:600 16px/1 Inter,sans-serif')); wr('assets/dart-send.js',s)
# ---------- contact page
wr('assets/contact.css','''/* contact: the same grid as the rest of the site, heading on the left, form on the right; no frame, no corner marks */
body{margin:0}
.sc-talk{display:block!important;min-height:100svh;padding:clamp(128px,18svh,188px) var(--gut) clamp(72px,8vw,128px)!important;color:var(--ink)}
.sc-talk>div{max-width:none!important;margin:0!important}
.sc-talk>div>div{display:grid!important;grid-template-columns:repeat(12,minmax(0,1fr))!important;gap:24px;border:0!important;box-shadow:none!important;background:none!important}
.sc-talk>div>div>svg{display:none}
.sc-talk>div>div>div:nth-of-type(1){grid-column:1/8!important}
.sc-talk>div>div>div:nth-of-type(1)>div{padding:0!important}
.sc-talk h1{margin:0;font-size:clamp(2.3rem,5.6vw,6rem)!important;letter-spacing:-.03em!important;line-height:1.02!important;text-wrap:balance}
html:not([lang="en"]) .sc-talk h1{letter-spacing:-.01em!important;line-height:1.2!important}
.sc-talk h1+p{margin:24px 0 0!important;max-width:26em!important;font-size:var(--text)!important;line-height:1.6!important;color:var(--mut)!important;text-wrap:pretty}
.sc-talk>div>div>div:nth-of-type(2){grid-column:8/13!important;padding:0!important;border:0!important;background:none!important;align-items:flex-start!important}
.sc-talk form{display:grid;gap:20px}.sc-talk form>*{margin:0!important}
.sc-talk label{font-size:var(--text-s)!important;font-weight:600!important;line-height:1.4!important}
.sc-talk :is(input:not(.sc-talk__trap),select){height:52px!important;padding:0 22px!important;border-radius:var(--pill)!important}
.sc-talk textarea{padding:14px 22px!important;border-radius:var(--round)!important;line-height:1.5!important;resize:vertical}
.sc-talk :is(input:not(.sc-talk__trap),select,textarea){font-size:16px!important;border:1px solid var(--field)!important;background-color:#fff!important;box-shadow:none!important;color:var(--ink)}
.sc-talk .sc-talk__topic{background-position:right 20px center!important}
.sc-talk form button{height:56px!important;border-radius:var(--pill)!important;font-size:16px!important;font-weight:600!important;box-shadow:none!important;cursor:pointer}
@media (hover:hover){.sc-talk form button:hover{background:var(--deep)!important}}
.sc-talk__status{font-size:var(--text-s)!important;line-height:1.5!important;color:var(--mut)!important}
@media (max-width:899px){.sc-talk{padding-top:112px!important}.sc-talk>div>div{display:block!important}.sc-talk>div>div>div:nth-of-type(2){margin-top:36px}}
''')
# ---------- words
s=rd('assets/waitlist.js'); f=rd('assets/footer.js'); d=json.loads(rd('assets/textedit/text.json')); I={x['id']:x for p in d['pages'] for q in p['sections'] for x in q['items']}
W={'wl.done':("You’re in line. When Ground Sound I is ready to play, you’ll hear it from us first.",None),'wl.invalid':("Not sent yet. Please enter a valid email address.","まだ送信されていません。正しいメールアドレスを入力してください。"),'wl.error':("Not sent yet. Please try again in a moment.","まだ送信されていません。少し時間をおいて、もう一度お試しください。"),
 'buy.done':("Thank you. We’ll write to you soon with the price and delivery.",None),'foot.nlDone':("You’re in. Our next letter is yours.",None),'foot.nlInvalid':("Not sent yet. Please enter a valid email address.","まだ送信されていません。正しいメールアドレスを入力してください。"),'foot.nlError':("Not sent yet. Please try again, or write to contact@metorom.com.","まだ送信されていません。もう一度お試しいただくか、contact@metorom.com までご連絡ください。")}
for k,(e,j) in W.items():
    for l,n in(('en',e),('ja',j)):
        if n is None: continue
        o=I[k][l]; t=s if not k.startswith('foot') else f; assert o in t,(k,o); t=t.replace(o,n); I[k][l]=n
        if k.startswith('foot'): f=t
        else: s=t
s=sub(s,('"Please enter your name."','"Not sent yet. Please enter your name."'),('"お名前を入力してください。"','"まだ送信されていません。お名前を入力してください。"'))
wr('assets/waitlist.js',s); wr('assets/footer.js',f); wr('assets/textedit/text.json',json.dumps(d,ensure_ascii=False,indent=1)+'\n')
# ---------- the dots never drop under 24 pictures a second
s=rd('assets/dot-scenes.js')
s=sub(s,('let raf = 0, last = 0, seen = true;','let raf = 0, last = 0, seen = true, slow = 0, cut = 1; // cut: a device that falls under 24 pictures a second draws fewer pixels'),
 ('Math.min(3, window.devicePixelRatio || 1)','Math.min(3, window.devicePixelRatio || 1) * cutBy()'),
 ('function size() {','let cutBy = () => 1;\n    function size() {'),
 ('raf = 0; const dt = Math.min(60, now - last); last = now;','raf = 0; const gap = now - last, dt = Math.min(60, gap); last = now;\n      if (gap < 250) { slow = gap > 38 ? slow + 1 : Math.max(0, slow - 0.25); if (slow > 10 && cut > 0.4) { cut *= 0.75; slow = 0; cutBy = () => cut; size(); } }'))
wr('assets/dot-scenes.js',s)
# ---------- editor
s=rd('assets/textedit/editor.css')
s=sub(s,('--bg:#f4f3ef;--card:#fbfbf8;--ink:#111a4d;--soft:#5b6283;--navy:#101d8f;--line:rgba(16,29,143,.13)','--bg:var(--paper);--card:#fff;--ink:var(--night);--soft:var(--mut);--navy:#101d8f;--line:rgba(16,29,143,.13)'),('rgba(244,243,239,.92)','rgba(245,246,251,.92)'),('box-shadow:0 0 0 3px rgba(16,29,143,.1)',''))
s=s.replace('outline:none;','').replace('outline:none}','}').replace(';}','}')
s=re.sub(r'font-size:1[123](\.5)?px','font-size:14px',s)
s=s.replace('.te-orig q{','.te-orig q{display:inline-block;text-indent:-.45em;'); s+='\n.te-link{white-space:nowrap}\n'
s=s.replace('--ink:var(--night)','--te-ink:var(--night)').replace('color:var(--ink)','color:var(--te-ink)').replace('background:var(--ink)','background:var(--te-ink)')
wr('assets/textedit/editor.css',s)
# ---------- pages
s=open(P).read()
s=sub(s,('<meta name="theme-color" content="#ffffff">','<meta name="theme-color" content="#ffffff">\n{share(path,tja,dja)}'),('<link rel="stylesheet" href="/assets/fonts/inter.css?v=3">','<link rel="stylesheet" href="/assets/fonts/inter.css?v=3"><link rel="stylesheet" href="/assets/tokens.css?v=1">'))
share='''def share(path,t,d):
    """what a link to the page looks like in LINE, Instagram, Slack or a search result, and the tab icon"""
    n={'/product/':'product','/products/':'products'}.get(path,'home'); im=f'https://www.metorom.com/assets/share/{n}.jpg?v=1'
    alt={'home':'metorom','product':'Ground Sound I','products':'Ground Sound I, Sandwich Speaker'}[n]
    return f\'\'\'<link rel="icon" href="/assets/share/icon.svg?v=1" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/share/icon.png?v=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="metorom"><meta property="og:url" content="https://www.metorom.com{path}">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:locale" content="ja_JP"><meta property="og:locale:alternate" content="en_US">
<meta property="og:image" content="{im}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{im}">\'\'\'
def page('''
s=s.replace('def page(',share,1)
s=re.sub(r'<div class="say"><h2 class="big" data-fade>(.*?)</h2><p class="lead" data-fade>',r'<div class="say" data-fade><h2 class="big">\1</h2><p class="lead">',s)
s=re.sub(r'(<meta name="build" content=")dec28[^"]*',r'\1dec30 craft',s).replace('dec28 story text','dec30 craft')
B={'site.css?v=10':'site.css?v=11','shell.css?v=1':'shell.css?v=2','footer.css?v=5':'footer.css?v=6','film.css?v=33':'film.css?v=34'}
for a,b in B.items(): assert a in s,a; s=s.replace(a,b)
def bump(s,n,opt=False):
    m=re.search(re.escape(n)+r'\?v=(\d+)',s)
    if not m: assert opt,n; return s
    return s.replace(m.group(0),f'{n}?v={int(m.group(1))+1}')
for n in('nav-pill.js','footer.js','waitlist.js','dot-scenes.js','dart-send.js'): s=bump(s,n,True)
open(P,'w').write(s)
c=rd('contact/index.html')
exec(share.rsplit('def page(',1)[0])
c=sub(c,('<meta name="theme-color" content="#ffffff" />','<meta name="theme-color" content="#ffffff" />\n    '+share('/contact/','お問い合わせ — metorom','部屋のこと、疑問、アイデア。どんなことでもお聞かせください。')),('<link rel="stylesheet" href="/assets/fonts/inter.css?v=3">','<link rel="stylesheet" href="/assets/fonts/inter.css?v=3"><link rel="stylesheet" href="/assets/tokens.css?v=1">'),('<link rel="stylesheet" href="/assets/shell.css?v=1">','<link rel="stylesheet" href="/assets/shell.css?v=2"><link rel="stylesheet" href="/assets/contact.css?v=1">'),('footer.css?v=5','footer.css?v=6'))
for n in('nav-pill.js','footer.js','dart-send.js'): c=bump(c,n)
wr('contact/index.html',c)
import glob
for f in glob.glob(R+'**/textedit/index.html',recursive=True):
    t=open(f).read(); t=t.replace('<link rel="stylesheet" href="/assets/textedit/editor.css?v=4">','<link rel="stylesheet" href="/assets/tokens.css?v=1"><link rel="stylesheet" href="/assets/textedit/editor.css?v=5">'); open(f,'w').write(t)
