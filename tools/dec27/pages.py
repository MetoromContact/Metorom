import re,os
CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://api.web3forms.com data: blob:; worker-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://api.web3forms.com; upgrade-insecure-requests"
V='?v=1'
def two(en,ja,tag=''): return f'<span class="en">{en}</span><span class="ja">{ja}</span>'
def share(path,t,d):
    """what a link to the page looks like in LINE, Instagram, Slack or a search result, and the tab icon"""
    n={'/product/':'product','/products/':'products'}.get(path,'home'); im=f'https://www.metorom.com/assets/share/{n}.jpg?v=1'
    alt={'home':'metorom','product':'Ground Sound I','products':'Ground Sound I, Sandwich Speaker'}[n]
    return f'''<link rel="icon" href="/assets/share/icon.svg?v=1" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/share/icon.png?v=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="metorom"><meta property="og:url" content="https://www.metorom.com{path}">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:locale" content="ja_JP"><meta property="og:locale:alternate" content="en_US">
<meta property="og:image" content="{im}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{im}">'''
def page(path,ten,tja,den,dja,body,extra='',scripts='',bodyattr='',footer=True,build=False):
    h=f'''<!doctype html>
<html lang="ja" data-title-en="{ten}" data-title-ja="{tja}" data-desc-en="{den}" data-desc-ja="{dja}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
{'<meta name="build" content="dec30 craft">' if build else ''}
<script>/* always the secure address, then the visitor's language before anything is drawn */if(location.protocol==="http:"&&/(^|\\.)metorom\\.com$/.test(location.hostname))location.replace("https:"+location.href.slice(5));(function(k,l){{l=new URLSearchParams(location.search).get("lang");try{{if(l==="en"||l==="ja")localStorage.setItem(k,l);else l=localStorage.getItem(k)}}catch(e){{}}document.documentElement.lang=l==="en"?"en":"ja"}})("metorom-sculptural-language")</script>
<script src="/assets/textedit/preview.js?v=5"></script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#ffffff">
{share(path,tja,dja)}
<meta name="description" content="{dja}">
<link rel="canonical" href="https://www.metorom.com{path}">
<title>{tja}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+JP:wght@300;400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/fonts/inter.css?v=3"><link rel="stylesheet" href="/assets/tokens.css?v=1">
<link rel="stylesheet" href="/assets/shell.css?v=2"><link rel="stylesheet" href="/assets/site.css?v=11">
{'<link rel="stylesheet" href="/assets/footer.css?v=6">' if footer else ''}{extra}
</head>
<body{bodyattr}>
{body}
{'<div id="mt-footer"></div>' if footer else ''}
<script src="/assets/shell.js?v=3"></script>
{scripts}<script defer src="/assets/nav-pill.js?v=7"></script>{'<script defer src="/assets/dart-send.js?v=3"></script><script defer src="/assets/footer.js?v=14"></script>' if footer else ''}
</body>
</html>
'''
    h=re.sub(r'\n\n+','\n',h); os.makedirs('.'+path,exist_ok=True); open('.'+path+'index.html','w').write(h)
ARROW='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>'
PLUS='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12"/></svg>'
W=lambda s: s
HOME='''<main class="home" id="top">
  <div class="dots">
    <div class="dot" role="img" data-label-en="A tree whose crown is a fingerprint" data-label-ja="指紋の形に茂る木"><canvas></canvas></div>
    <div class="dot" role="img" data-label-en="A festival tower with a drum and paper lanterns" data-label-ja="太鼓と提灯をのせた盆踊りの櫓"><canvas></canvas></div>
    <div class="dot" role="img" data-label-en="A face mill cutting a block of metal" data-label-ja="金属の塊を削るフェイスミル"><canvas></canvas></div>
  </div>
  <h1 class="big"><span class="hth-root"><span class="hth-text"></span><canvas class="hth-dots" aria-hidden="true"></canvas></span></h1>
</main>
<section class="story">
  <div class="say" data-fade><h2 class="big"><span class="en">Why we started</span><span class="ja">はじまり</span></h2><p class="lead"><span class="en">The world got loud. Globalization, digitalization, consumption: everything speeds up and arrives at once. It drives us forward, but too much of it quietly breaks the harmony of our senses. We started metorom to bring that harmony back.</span><span class="ja">世界は、騒がしくなりました。国際化、電子化、消費化。あらゆるものが加速し、同時に押し寄せます。刺激は人を前進させますが、過剰な刺激は、感覚の調和を静かに崩していきます。その調和を取り戻すために、metoromを始めました。</span></p></div>
</section>
<section class="phil">
  <div class="say" data-fade><h2 class="big"><span class="en">What we provide</span><span class="ja">私たちが届けるもの</span></h2><p class="lead"><span class="en">We make speakers with nature, tradition and quality in one design. We study how people and nature move, and let that shape the form. From the Japanese way of living close to the floor comes the height, so everyone can sit down and listen at the same level. And bass, midrange and horn each get their own body and their own footing, so nothing disturbs what you hear.</span><span class="ja">自然と、伝統と、品質。その三つをひとつに重ねたスピーカーを届けます。人と自然の動きを深く見つめ、そこから形を導く。床に座る日本の暮らしに高さを合わせ、誰もが腰を下ろし、同じ目線で耳を傾けられるように。そして低音、中域、ホーンのそれぞれに専用の箱と支えを与え、聴こえる音を何にも邪魔させません。</span></p></div>
</section>
<section class="stand">
  <div class="say" data-fade><h2 class="big"><span class="en">Our dream for the future</span><span class="ja">めざす未来</span></h2><p class="lead"><span class="en">We don’t want to cut people off from the noise. We want people, sound and space to resonate naturally. As the noise fades, ears open and we begin to sense each other. That is where sharing begins, and happiness with it.</span><span class="ja">私たちが目指すのは、人を雑音から切り離すことではなく、人と音と空間を自然に共鳴させること。雑音が減ると耳が開き、人は互いに気配を感じ始めます。そこから共有が生まれ、幸福な時間が始まります。</span></p></div>
</section>'''
HS='''<script src="/assets/dots.js?v=1"></script><script src="/assets/home.js?v=2"></script><script src="/assets/dot-scenes.js?v=2"></script>
'''
page('/','metorom — People, sound, and space in resonance','metorom — 人と、音と、空間が響きあう。','metorom explores acoustic space design from Kyoto, bringing people, sound, and space into resonance through human-centered and modular design.','京都を拠点に、人と、音と、空間の関係を考えるmetorom。人間中心の視点とモジュラー音響設計から、誰もがくつろぎ、心躍る音の世界を目指します。',HOME,scripts=HS,build=True)
SHOP='''<main class="shop">
  <h1 class="sr"><span class="en">Products</span><span class="ja">プロダクト</span></h1>
  <div class="shop__row">
    <a class="shop__cell shop__cell--link" href="/product/"><span class="shop__txt"><span class="shop__name"><span class="en">Ground Sound I</span><span class="ja">地音Ⅰ</span></span><span class="shop__sub"><span class="en">Waiting list open</span><span class="ja">ウェイティングリスト受付中</span></span></span><span class="shop__sun"><img src="/assets/lineup/gs1.webp?v=3" width="1120" height="960" alt="" data-alt-en="Ground Sound I, a dark green floor speaker" data-alt-ja="深緑のフロアスピーカー、地音Ⅰ"><img class="shop__lit" src="/assets/lineup/gs1-lit.webp?v=2" width="1120" height="960" alt="" aria-hidden="true"><i class="shop__ray" aria-hidden="true"></i></span><span class="shop__open"><span class="en">Open</span><span class="ja">開く</span></span></a>
    <div class="shop__cell"><span class="shop__txt"><span class="shop__name"><span class="en">Sandwich Speaker</span><span class="ja">サンドイッチスピーカー</span></span><span class="shop__sub"><span class="en">Coming soon</span><span class="ja">近日公開</span></span></span><img src="/assets/lineup/sandwich.webp?v=2" width="560" height="358" alt="Sandwich Speaker" loading="lazy"></div>
    <div class="shop__cell"><span class="shop__txt"><span class="shop__name"><span class="en">Taiko</span><span class="ja">太鼓</span></span><span class="shop__sub"><span class="en">Coming soon</span><span class="ja">近日公開</span></span></span><span class="shop__glass" aria-hidden="true"></span></div>
  </div>
  <footer class="shop__foot">
    <div><p><span class="en">Site</span><span class="ja">サイト</span></p><ul><li><a href="/"><span class="en">Home</span><span class="ja">ホーム</span></a></li><li><a href="/contact/"><span class="en">Contact</span><span class="ja">お問い合わせ</span></a></li></ul></div>
    <div><p><span class="en">Company</span><span class="ja">会社情報</span></p><ul translate="no"><li>合同会社カタピラ</li><li>京都府京都市富永町139-2</li><li>ギオンサンビル4階A</li></ul></div>
    <div class="shop__brand"><b translate="no">metorom</b><a href="https://www.instagram.com/metorom.kyoto/" target="_blank" rel="noopener">Instagram</a></div>
    <div class="shop__legal"><a href="mailto:contact@metorom.com"><span>contact@metorom.com</span></a><span translate="no">© 2026 合同会社カタピラ</span></div>
  </footer>
</main>'''
page('/products/','Products — metorom','プロダクト — metorom','The metorom line-up: Ground Sound I, Sandwich Speaker and Taiko.','metoromのラインアップ。地音Ⅰ、サンドイッチスピーカー、太鼓。',SHOP,footer=False)
GS='''<div id="metorom-film"></div>
<main>
<section class="sc-waitlist" id="waitlist" aria-labelledby="wl-title">
  <h2 class="sc-waitlist__title" id="wl-title"><span class="en">Join the waiting list</span><span class="ja">ウェイティングリストに登録</span></h2>
  <p class="sc-waitlist__count" hidden><b>0</b><span><span class="en">people already on the list</span><span class="ja">人が登録しています</span></span></p>
  <form class="sc-waitlist__form" novalidate>
    <label class="sr" for="wl-email"><span class="en">Email</span><span class="ja">メールアドレス</span></label>
    <input class="sc-waitlist__email" id="wl-email" name="email" type="email" inputmode="email" autocomplete="email" required data-ph-en="Your email" data-ph-ja="メールアドレス">
    <input class="sr" type="checkbox" name="botcheck" tabindex="-1" aria-hidden="true">
    <button type="submit"><span class="en">Join</span><span class="ja">登録</span></button>
  </form>
  <p class="sc-waitlist__msg" role="status" aria-live="polite"></p>
  <button class="sc-buy__open" type="button" aria-expanded="false" aria-controls="buy"><span class="en">Buy Ground Sound I</span><span class="ja">地音Ⅰを購入</span></button>
  <div class="sc-buy" id="buy" hidden>
  <form class="sc-buy__form" data-kind="buy" novalidate>
    <label for="buy-name"><span class="en">Name</span><span class="ja">お名前</span></label><input id="buy-name" name="name" type="text" autocomplete="name" maxlength="80" required>
    <label for="buy-email"><span class="en">Email</span><span class="ja">メールアドレス</span></label><input id="buy-email" name="email" type="email" inputmode="email" autocomplete="email" required>
    <span class="sc-buy__label" id="buy-qty"><span class="en">Quantity</span><span class="ja">数量</span></span>
    <div class="sc-buy__qty" role="group" aria-labelledby="buy-qty"><button type="button" data-step="-1" aria-label="−1">−</button><output aria-live="polite">1</output><button type="button" data-step="1" aria-label="+1">+</button></div>
    <input class="sr" type="checkbox" name="botcheck" tabindex="-1" aria-hidden="true">
    <button class="sc-buy__send" type="submit"><span class="en">Request to buy</span><span class="ja">購入を希望する</span></button>
  </form>
  <p class="sc-buy__note"><span class="en">Nothing is paid now. We reply with the price and delivery.</span><span class="ja">この時点でお支払いはありません。価格とお届けについて、メールでご案内します。</span></p>
  <p class="sc-waitlist__msg" role="status" aria-live="polite"></p>
  </div>
</section>
</main>'''
page('/product/','Ground Sound I — metorom','地音Ⅰ — metorom','Ground Sound I is a three-way speaker made for listening on the floor.','床に座って聴くための3ウェイスピーカー、地音Ⅰ。',GS,extra='<link rel="stylesheet" href="/assets/film.css?v=34"><link rel="preload" as="fetch" crossorigin href="/assets/model/gs1-real.bin?v=6">',scripts='<script src="/assets/gs1-lines.js?v=17"></script><script src="/assets/gs1-real.js?v=8"></script><script src="/assets/film-lines.js?v=55"></script><script defer src="/assets/waitlist.js?v=8"></script>\n',bodyattr=' data-load')
