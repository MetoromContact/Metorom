import re,os
CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://api.web3forms.com data: blob:; worker-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://api.web3forms.com; upgrade-insecure-requests"
V='?v=1'
def two(en,ja,tag=''): return f'<span class="en">{en}</span><span class="ja">{ja}</span>'
def page(path,ten,tja,den,dja,body,extra='',scripts='',bodyattr='',footer=True,build=False):
    h=f'''<!doctype html>
<html lang="ja" data-title-en="{ten}" data-title-ja="{tja}" data-desc-en="{den}" data-desc-ja="{dja}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
{'<meta name="build" content="dec27 redesign">' if build else ''}
<script>/* always the secure address, then the visitor's language before anything is drawn */if(location.protocol==="http:"&&/(^|\\.)metorom\\.com$/.test(location.hostname))location.replace("https:"+location.href.slice(5));(function(k,l){{l=new URLSearchParams(location.search).get("lang");try{{if(l==="en"||l==="ja")localStorage.setItem(k,l);else l=localStorage.getItem(k)}}catch(e){{}}document.documentElement.lang=l==="en"?"en":"ja"}})("metorom-sculptural-language")</script>
<script src="/assets/textedit/preview.js?v=4"></script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#ffffff">
<meta name="description" content="{dja}">
<link rel="canonical" href="https://www.metorom.com{path}">
<title>{tja}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+JP:wght@300;400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/fonts/inter.css?v=3">
<link rel="stylesheet" href="/assets/shell.css{V}"><link rel="stylesheet" href="/assets/site.css{V}">
{'<link rel="stylesheet" href="/assets/footer.css?v=5">' if footer else ''}{extra}
</head>
<body{bodyattr}>
{body}
{'<div id="mt-footer"></div>' if footer else ''}
<script src="/assets/shell.js{V}"></script>
{scripts}<script defer src="/assets/nav-pill.js?v=3"></script>{'<script defer src="/assets/dart-send.js?v=2"></script><script defer src="/assets/footer.js?v=11"></script>' if footer else ''}
</body>
</html>
'''
    h=re.sub(r'\n\n+','\n',h); os.makedirs('.'+path,exist_ok=True); open('.'+path+'index.html','w').write(h)
ARROW='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>'
PLUS='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12"/></svg>'
W=lambda s: s
HOME='''<main class="home" id="top">
  <div class="dots">
    <div class="dot"><span><img src="/assets/home/nature.webp" srcset="/assets/home/nature-m.webp 640w, /assets/home/nature.webp 1280w" sizes="(max-width:899px) 58vw, 34vw" width="1280" height="1280" alt="" data-alt-en="A tree whose leaves grow along the lines of a fingerprint" data-alt-ja="指紋の線に沿って葉が茂る木" fetchpriority="high"></span></div>
    <div class="dot"><span><img src="/assets/home/tradition.webp" srcset="/assets/home/tradition-m.webp 640w, /assets/home/tradition.webp 1280w" sizes="(max-width:899px) 58vw, 34vw" width="1280" height="1280" alt="" data-alt-en="A Bon Odori festival tower with a drum and lit paper lanterns" data-alt-ja="太鼓と提灯をのせた盆踊りの櫓"></span></div>
    <div class="dot"><span><img src="/assets/home/quality.webp" srcset="/assets/home/quality-m.webp 640w, /assets/home/quality.webp 1280w" sizes="(max-width:899px) 58vw, 34vw" width="1280" height="1280" alt="" data-alt-en="A face mill cutting a block of aluminium" data-alt-ja="アルミの塊を削るフェイスミル"></span></div>
  </div>
  <h1 class="big"><span class="hth-root"><span class="hth-text"></span><canvas class="hth-dots" aria-hidden="true"></canvas></span></h1>
</main>
<section class="stand">
  <h2 class="big" data-fade>'''+two('What we stand for','私たちが大切にすること')+'''</h2>
  <ul>
    <li data-fade><h3>'''+two('People first','まず、人から')+'''</h3><p class="lead">'''+two('We start with how people sit, move and listen. Then we shape the sound to fit.','人がどう座り、動き、耳を傾けるか。そこから音の形を決めていきます。')+'''</p></li>
    <li data-fade><h3>'''+two('Made to change','変化とともに')+'''</h3><p class="lead">'''+two('Life never stands still. What we make can move, adapt and grow with you.','暮らしは、いつも動いています。私たちのつくるものも、あなたと一緒に動き、変わり、育ちます。')+'''</p></li>
    <li data-fade><h3>'''+two('In harmony','響きあうこと')+'''</h3><p class="lead">'''+two('People, spaces and objects that resonate with each other. That is what we are working towards.','人と、空間と、ものが響きあうこと。それが、私たちの目指すところです。')+'''</p></li>
  </ul>
  <a class="go" href="/about/" data-fade>'''+two('Who we are','私たちについて')+ARROW+'''</a>
</section>'''
HS='''<script src="/assets/dots.js?v=1"></script><script src="/assets/home.js?v=1"></script>
'''
page('/','metorom — People, sound, and space in resonance','metorom — 人と、音と、空間が響きあう。','metorom explores acoustic space design from Kyoto, bringing people, sound, and space into resonance through human-centered and modular design.','京都を拠点に、人と、音と、空間の関係を考えるmetorom。人間中心の視点とモジュラー音響設計から、誰もがくつろぎ、心躍る音の世界を目指します。',HOME,scripts=HS,build=True)
ABOUT='''<main class="about">
  <div class="about__top"><h1 class="big">'''+two('We design sound<br>people can live in.','人が暮らせる音を、<br>デザインする。')+'''</h1></div>
  <div class="about__pic"><img src="/assets/about/field.webp" srcset="/assets/about/field-m.webp 900w, /assets/about/field.webp 1800w" sizes="93vw" width="1800" height="1200" alt="" data-alt-en="Two Ground Sound I speakers in a field below the mountains" data-alt-ja="山のふもとの草原に置かれた2台の地音Ⅰ" fetchpriority="high"></div>
  <ol>
    <li data-fade><h2>'''+two('Why we started','はじまり')+'''</h2><p class="lead">'''+two('The world got loud. Noise, speed and information reach us all at once, and our senses lose their balance. We started metorom to bring that balance back.','世界は、騒がしくなりました。音も、速さも、情報も、いちどに押し寄せて、感覚の調和が崩れていく。それを取り戻すために、metoromを始めました。')+'''</p></li>
    <li data-fade><h2>'''+two('What we make','つくるもの')+'''</h2><p class="lead">'''+two('Speakers shaped by how people sit, move and listen, designed in Kyoto with nature, tradition and quality in mind.','人の座り方、動き方、聴き方から形づくるスピーカー。自然と、伝統と、品質を大切に、京都でデザインしています。')+'''</p></li>
    <li data-fade><h2>'''+two('The future we want','めざす未来')+'''</h2><p class="lead">'''+two('A world where people, spaces and objects are in harmony, with time to play, to remember and to listen together.','人と、空間と、ものが調和する世界。遊び、思い出し、ともに耳を傾ける時間のある世界です。')+'''</p></li>
  </ol>
</main>'''
page('/about/','About — metorom','私たちについて — metorom','Why metorom started, what we make, and the future we want.','metoromのはじまり、つくるもの、めざす未来。',ABOUT)
SHOP='''<main class="shop">
  <h1 class="sr">'''+two('Products','プロダクト')+'''</h1>
  <div class="shop__main">
    <a class="shop__hero" href="/product/"><img src="/assets/lineup/gs1-close.webp" srcset="/assets/lineup/gs1-close-m.webp 900w, /assets/lineup/gs1-close.webp 1900w" sizes="(max-width:899px) 100vw, 65vw" width="1900" height="1300" alt="" fetchpriority="high">
      <span class="shop__txt"><span class="shop__name">'''+two('Ground Sound I','地音Ⅰ')+'''</span><span class="shop__sub">'''+two('Waiting list open','ウェイティングリスト受付中')+'''</span></span>
      <span class="shop__view">'''+PLUS+two('Take a look','詳しく見る')+'''</span></a>
    <footer class="shop__foot">
      <div><p>'''+two('Site','サイト')+'''</p><ul><li><a href="/">'''+two('Home','ホーム')+'''</a></li><li><a href="/about/">'''+two('About','私たちについて')+'''</a></li><li><a href="/contact/">'''+two('Contact','お問い合わせ')+'''</a></li></ul></div>
      <div><p>'''+two('Company','会社情報')+'''</p><ul translate="no"><li>合同会社カタピラ</li><li>京都府京都市富永町139-2</li><li>ギオンサンビル4階A</li></ul></div>
      <div class="shop__brand"><b translate="no">metorom</b><a href="https://www.instagram.com/metorom.kyoto/" target="_blank" rel="noopener">Instagram</a></div>
      <div class="shop__legal"><a href="mailto:contact@metorom.com">contact@metorom.com</a><span translate="no">© 2026 合同会社カタピラ</span></div>
    </footer>
  </div>
  <div class="shop__side">
    <a class="shop__cell shop__cell--link" href="/product/"><span class="box"></span><span class="shop__txt"><span class="shop__name">'''+two('Ground Sound I','地音Ⅰ')+'''</span></span><img src="/assets/lineup/gs1.webp" width="1120" height="960" alt="" data-alt-en="Ground Sound I, a dark green floor speaker on two pine beams" data-alt-ja="2本の角材にのった深緑のフロアスピーカー、地音Ⅰ"><span class="shop__open">'''+two('Open','開く')+'''</span></a>
    <div class="shop__cell"><span class="shop__txt"><span class="shop__name">'''+two('Sandwich Speaker','サンドイッチスピーカー')+'''</span><span class="shop__sub">'''+two('Coming soon','近日公開')+'''</span></span><canvas id="spin" width="560" height="358" role="img" aria-label="Sandwich Speaker"></canvas></div>
    <div class="shop__cell"><span class="shop__txt"><span class="shop__name">'''+two('Taiko','太鼓')+'''</span><span class="shop__sub">'''+two('Coming soon','近日公開')+'''</span></span><img src="/assets/lineup/taiko.webp" width="960" height="800" alt="" loading="lazy"></div>
  </div>
</main>'''
page('/products/','Products — metorom','プロダクト — metorom','The metorom line-up: Ground Sound I, Sandwich Speaker and Taiko.','metoromのラインアップ。地音Ⅰ、サンドイッチスピーカー、太鼓。',SHOP,scripts='<script src="/assets/lineup.js?v=1"></script>\n',footer=False)
GS='''<div id="metorom-film"></div>
<main>
<section class="sc-waitlist" id="waitlist" aria-labelledby="wl-title">
  <h2 class="sc-waitlist__title" id="wl-title">'''+two('Join the waiting list','ウェイティングリストに登録')+'''</h2>
  <p class="sc-waitlist__count" hidden><b>0</b><span>'''+two('people already on the list','人が登録しています')+'''</span></p>
  <form class="sc-waitlist__form" novalidate>
    <label class="sr" for="wl-email">'''+two('Email','メールアドレス')+'''</label>
    <input class="sc-waitlist__email" id="wl-email" name="email" type="email" inputmode="email" autocomplete="email" required data-ph-en="Your email" data-ph-ja="メールアドレス">
    <input class="sr" type="checkbox" name="botcheck" tabindex="-1" aria-hidden="true">
    <button type="submit">'''+two('Join','登録')+'''</button>
  </form>
  <p class="sc-waitlist__msg" role="status" aria-live="polite"></p>
</section>
</main>'''
page('/product/','Ground Sound I — metorom','地音Ⅰ — metorom','Ground Sound I is a three-way speaker made for listening on the floor.','床に座って聴くための3ウェイスピーカー、地音Ⅰ。',GS,extra='<link rel="stylesheet" href="/assets/film.css?v=27"><link rel="preload" as="fetch" crossorigin href="/assets/model/gs1-real.bin?v=1">',scripts='<script src="/assets/gs1-lines.js?v=16"></script><script src="/assets/gs1-real.js?v=1"></script><script src="/assets/film-lines.js?v=45"></script><script defer src="/assets/waitlist.js?v=5"></script>\n',bodyattr=' data-load')
