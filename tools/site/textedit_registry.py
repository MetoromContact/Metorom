"""Every piece of visible text the text editor (/textedit/) offers, and where it lives in the site.

Locator kinds
  J(file, key, default=R(...))   a key in a content/*.json file ({"en": {...}, "ja": {...}}); the React pages
                                 read these at load. default: where the built-in text is when the key is absent.
  R(file, en=[...], ja=[...])    string literals found by regex; each pattern has one group "v" that captures the
                                 literal with its quotes; a (start, end) marker pair limits the search region.
  F(n)                           part n of the product film (assets/film-lines.js PARTS), title or body.
A single=True item is the same text in both languages (one field in the editor).
"""

def J(file, key, default=None):
    return {"kind": "json", "file": file, "key": key, "default": default}

def R(file, en=None, ja=None, both=None):
    return {"kind": "re", "file": file, "en": en or [], "ja": ja or [], "both": both or []}

def F(n, field):
    return {"kind": "film", "n": n, "field": field}

LANDING = "content/sculptural-v3-landing.json"
HOMEJ = "content/sculptural-v3-home.json"
CONTACTJ = "content/sculptural-v3-contact.json"
FOOT = "assets/footer.js"
FOOT_EN = (["    en: {"], "    ja: {")
FOOT_JA = (["    ja: {"], "  const COMPANY")
PROD = "assets/metorom-product-v9.js"
CONTACT_EN = (["Wb={en:{"], ",ja:{")
CONTACT_JA = (["Wb={en:{", ",ja:{"], "}}")

LIT = r'(?P<v>"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)'
NG = r'(?:"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)'

def contact_default(key):
    p = r"(?<=[{,])" + key + r":" + LIT
    return R("contact/index.html", en=[(p, CONTACT_EN)], ja=[(p, CONTACT_JA)])

def C(key):
    return J(CONTACTJ, key, default=contact_default(key))

def foot(key):
    p = r"\b" + key + r": " + LIT
    return R(FOOT, en=[(p, FOOT_EN)], ja=[(p, FOOT_JA)])

def foot_link(path):
    p = r'\[' + LIT + r', "' + path + r'"\]'
    return R(FOOT, en=[(p, FOOT_EN)], ja=[(p, FOOT_JA)])

def tern(anchor):
    """n?"JA":"EN" right after an anchor in the product bundle."""
    ja = (anchor + r'n\?' + LIT + ':' + NG, None)
    en = (anchor + r'n\?' + NG + ':' + LIT, None)
    return R(PROD, en=[en], ja=[ja])

FILM_NAMES = [
    "Opening", "Bass cabinet", "Midrange pods", "Midrange leg", "The horn", "Horn leg", "Tuned to your room",
    "Three parts, one system", "Scene: sitting on the floor", "Scene: people together", "Scene: ears at horn height",
    "Back panel", "Back panel: sound profile", "Back panel: room correction",
]

def film_items():
    out = []
    for n, name in enumerate(FILM_NAMES):
        out.append({"id": f"film.{n}.title", "label": f"{n + 1}. {name} — heading", "multiline": True, "loc": F(n, "title"),
                    "hint": "Leave it empty to remove the heading." if n else "Line breaks are kept."})
        out.append({"id": f"film.{n}.body", "label": f"{n + 1}. {name} — text", "loc": F(n, "body"),
                    "hint": "Leave it empty for no text under the heading."})
    return out

NAV_FILES = [LANDING, HOMEJ, CONTACTJ]

PAGES = [
    {"id": "home", "name": "Home", "url": "/", "sections": [
        {"title": "Hero", "items": [
            {"id": "home.heroBefore", "label": "Words before the changing word", "loc": J(LANDING, "heroBefore"),
             "hint": "English reads “Designing relationships between ___”. Japanese puts its words after the changing word (next field down)."},
            {"id": "home.heroWord1", "label": "Changing word 1", "loc": J(LANDING, "heroWord1")},
            {"id": "home.heroWord2", "label": "Changing word 2", "loc": J(LANDING, "heroWord2")},
            {"id": "home.heroWord3", "label": "Changing word 3", "loc": J(LANDING, "heroWord3")},
            {"id": "home.heroWord4", "label": "Changing word 4", "loc": J(LANDING, "heroWord4")},
            {"id": "home.heroAfter", "label": "Words after the changing word", "loc": J(LANDING, "heroAfter"), "multiline": True},
            {"id": "home.heroTitle", "label": "Whole hero sentence (read out by screen readers and search engines)", "loc": J(LANDING, "heroTitle")},
        ]},
        {"title": "Chapters", "note": "In English everything after “Building” or “Building with” is coloured. In Japanese everything before “して、つくる。”, “と、ともにつくる。” or “とともに、つくる。” is coloured. A title without those words is coloured all the way through.",
         "items": [
            {"id": "home.natureTitle", "label": "I — nature", "multiline": True, "loc": J(LANDING, "natureTitle")},
            {"id": "home.traditionTitle", "label": "II — tradition and culture", "multiline": True, "loc": J(LANDING, "traditionTitle")},
            {"id": "home.qualityTitle", "label": "III — quality", "multiline": True, "loc": J(LANDING, "qualityTitle")},
        ]},
        {"title": "Browser tab and search results", "items": [
            {"id": "home.metaTitle", "label": "Tab title", "loc": J(LANDING, "metaTitle")},
            {"id": "home.metaDescription", "label": "Description in search results", "multiline": True, "loc": J(LANDING, "metaDescription")},
        ]},
    ]},
    {"id": "product", "name": "Product", "url": "/product/", "sections": [
        {"title": "Film captions", "note": "The captions that appear as the speaker film plays, in order.", "items": film_items()},
        {"title": "Specifications", "items": [
            {"id": "spec.title", "label": "Heading", "loc": R(PROD, en=[(r'\(r,\{id:t,children:n\?(?:"(?:[^"\\]|\\.)*"):' + LIT, None)], ja=[(r'\(r,\{id:t,children:n\?' + LIT, None)])},
            {"id": "spec.systemLabel", "label": "Row 1 — label", "loc": J(HOMEJ, "specSystemLabel")},
            {"id": "spec.systemValue", "label": "Row 1 — value", "loc": J(HOMEJ, "specSystemValue")},
            {"id": "spec.lowLabel", "label": "Row 2 — label", "loc": J(HOMEJ, "pathLowTitle")},
            {"id": "spec.lowValue", "label": "Row 2 — value", "single": True, "loc": R(PROD, both=[(r'label:d\.pathLowTitle,value:' + LIT, None)])},
            {"id": "spec.midLabel", "label": "Row 3 — label", "loc": J(HOMEJ, "pathMidTitle")},
            {"id": "spec.midValue", "label": "Row 3 — value", "loc": tern(r'label:d\.pathMidTitle,value:')},
            {"id": "spec.highLabel", "label": "Row 4 — label", "loc": J(HOMEJ, "pathHighTitle")},
            {"id": "spec.highValue", "label": "Row 4 — value", "loc": tern(r'label:d\.pathHighTitle,value:')},
            {"id": "spec.dspLabel", "label": "Row 5 — label", "loc": R(PROD, ja=[(r'\{label:n\?' + LIT + ':' + NG + r',value:n\?', None)], en=[(r'\{label:n\?' + NG + ':' + LIT + r',value:n\?', None)])},
            {"id": "spec.dspValue", "label": "Row 5 — value", "loc": tern(r'\{label:n\?' + NG + ':' + NG + r',value:')},
            {"id": "spec.dimLabel", "label": "Row 6 — label", "loc": R(PROD, ja=[(r'\{label:n\?' + LIT + ':' + NG + r',value:' + NG + r'\},\.\.\.e\]', None)], en=[(r'\{label:n\?' + NG + ':' + LIT + r',value:' + NG + r'\},\.\.\.e\]', None)])},
            {"id": "spec.dimValue", "label": "Row 6 — value", "single": True, "loc": R(PROD, both=[(r'\{label:n\?' + NG + ':' + NG + r',value:' + LIT + r'\},\.\.\.e\]', None)])},
            {"id": "spec.materialsLabel", "label": "Row 7 — label", "loc": J(HOMEJ, "specMaterialsLabel")},
            {"id": "spec.materialsValue", "label": "Row 7 — value", "multiline": True, "loc": J(HOMEJ, "specMaterialsValue")},
            {"id": "spec.finishLabel", "label": "Row 8 — label", "loc": J(HOMEJ, "specFinishLabel")},
            {"id": "spec.finishValue", "label": "Row 8 — value", "multiline": True, "loc": J(HOMEJ, "specFinishValue")},
        ]},
        {"title": "Photo carousel", "items": [
            {"id": "product.environmentTitle", "label": "Heading", "loc": R(PROD,
                en=[(r'id:"sc-environment-title",className:"sc-environment__title",children:e==="ja"\?' + NG + ':' + LIT, None)],
                ja=[(r'id:"sc-environment-title",className:"sc-environment__title",children:e==="ja"\?' + LIT + ':' + NG, None)])},
        ]},
        {"title": "Ending", "items": [
            {"id": "product.comingSoon", "label": "Last line of the page", "loc": R("assets/metorom-wip-v2.js",
                en=[(r'fm=\{en:\{title:' + LIT, None)], ja=[(r'fm=\{en:\{title:(?:"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)\},ja:\{title:' + LIT, None)])},
        ]},
        {"title": "Browser tab and search results", "items": [
            {"id": "product.tabTitle", "label": "Tab title (shown after “METOROM — ”)", "loc": J(HOMEJ, "heroTitle")},
            {"id": "product.description", "label": "Description in search results", "multiline": True, "loc": J(HOMEJ, "heroBody")},
        ]},
    ]},
    {"id": "contact", "name": "Contact", "url": "/contact/", "sections": [
        {"title": "Contact card", "items": [
            {"id": "contact.cardTitle", "label": "Heading", "loc": C("cardTitle")},
            {"id": "contact.cardDescription", "label": "Text under the heading", "multiline": True, "loc": C("cardDescription")},
        ]},
        {"title": "Form", "items": [
            {"id": "contact.topicLabel", "label": "Topic — label", "loc": C("topicLabel")},
            {"id": "contact.topicInquiry", "label": "Topic — choice 1", "loc": C("topicInquiry")},
            {"id": "contact.topicWork", "label": "Topic — choice 2", "loc": C("topicWork")},
            {"id": "contact.topicPurchase", "label": "Topic — choice 3", "loc": C("topicPurchase")},
            {"id": "contact.topicPress", "label": "Topic — choice 4", "loc": C("topicPress")},
            {"id": "contact.nameLabel", "label": "Name — label", "loc": C("nameLabel")},
            {"id": "contact.emailLabel", "label": "Email — label", "loc": C("emailLabel")},
            {"id": "contact.messageLabel", "label": "Message — label", "loc": C("messageLabel")},
            {"id": "contact.sendButton", "label": "Send button", "loc": C("sendButton")},
        ]},
        {"title": "After sending", "items": [
            {"id": "contact.sent", "label": "Word on the button after the paper plane lands", "loc": R("assets/dart-send.js",
                en=[(r'sent: ja \? "[^"]*" : ' + LIT, None), (r'o\.sent \|\| ' + LIT, None)], ja=[(r'sent: ja \? ' + LIT, None)])},
            {"id": "contact.sentMessage", "label": "Message after it is sent", "multiline": True, "loc": C("sentMessage")},
            {"id": "contact.failedMessage", "label": "Message if sending fails", "multiline": True, "loc": C("failedMessage"),
             "hint": "Keep {email} — it is replaced by the contact address."},
        ]},
        {"title": "Form errors", "items": [
            {"id": "contact.vName", "label": "Name missing", "loc": C("validationNameRequired")},
            {"id": "contact.vEmail", "label": "Email missing", "loc": C("validationEmailRequired")},
            {"id": "contact.vEmailInvalid", "label": "Email not valid", "loc": C("validationEmailInvalid")},
            {"id": "contact.vMessage", "label": "Message missing", "loc": C("validationMessageRequired")},
        ]},
        {"title": "Browser tab and search results", "items": [
            {"id": "contact.pageTitle", "label": "Tab title", "loc": C("pageTitle")},
            {"id": "contact.pageDescription", "label": "Description in search results", "multiline": True, "loc": C("pageDescription")},
        ]},
    ]},
    {"id": "shared", "name": "Navbar & footer", "url": "/", "sections": [
        {"title": "Navbar", "note": "Shown on every page.", "items": [
            {"id": "nav.home", "label": "Home link", "loc": [J(f, "navHome") for f in NAV_FILES]},
            {"id": "nav.product", "label": "Product link", "loc": [J(f, "navProduct") for f in NAV_FILES]},
            {"id": "nav.contact", "label": "Contact button", "loc": [J(f, "navStartConversation") for f in NAV_FILES]},
            {"id": "nav.language", "label": "Language button", "loc": [J(f, "navLanguageLabel") for f in NAV_FILES],
             "hint": "English pages show the Japanese label and the other way round."},
        ]},
        {"title": "Footer", "note": "Shown at the bottom of every page.", "items": [
            {"id": "foot.desc", "label": "Line under “metorom”", "multiline": True, "loc": foot("desc")},
            {"id": "foot.nlTitle", "label": "Newsletter — heading", "loc": foot("nlTitle")},
            {"id": "foot.nlBody", "label": "Newsletter — text", "multiline": True, "loc": foot("nlBody")},
            {"id": "foot.nlPlaceholder", "label": "Newsletter — email box", "loc": foot("nlPlaceholder")},
            {"id": "foot.nlButton", "label": "Newsletter — button", "loc": foot("nlButton")},
            {"id": "foot.nlJoined", "label": "Newsletter — button after joining", "loc": foot("nlJoined")},
            {"id": "foot.nlDone", "label": "Newsletter — thank-you message", "loc": foot("nlDone")},
            {"id": "foot.nlInvalid", "label": "Newsletter — email not valid", "loc": foot("nlInvalid")},
            {"id": "foot.nlError", "label": "Newsletter — sending failed", "multiline": True, "loc": foot("nlError")},
            {"id": "foot.site", "label": "Column heading 1", "loc": foot("site")},
            {"id": "foot.linkHome", "label": "Column 1 — Home link", "loc": foot_link("/")},
            {"id": "foot.linkProduct", "label": "Column 1 — Product link", "loc": foot_link("/product/")},
            {"id": "foot.linkContact", "label": "Column 1 — Contact link", "loc": foot_link("/contact/")},
            {"id": "foot.company", "label": "Column heading 2", "loc": foot("company")},
            {"id": "foot.co1", "label": "Column 2 — line 1", "single": True, "loc": R(FOOT, both=[(r'COMPANY_ = \[' + LIT, None)])},
            {"id": "foot.co2", "label": "Column 2 — line 2", "single": True, "loc": R(FOOT, both=[(r'COMPANY_ = \["[^"]*", ' + LIT, None)])},
            {"id": "foot.co3", "label": "Column 2 — line 3", "single": True, "loc": R(FOOT, both=[(r'COMPANY_ = \[(?:"[^"]*", ){2}' + LIT, None)])},
        ]},
    ]},
]

# Japanese for the editor's own labels (the text being edited is shown as it is on the site).
JA = {
    "Home": "ホーム", "Product": "プロダクト", "Contact": "お問い合わせ", "Navbar & footer": "ナビバーとフッター",
    "Hero": "ヒーロー", "Chapters": "チャプター", "Browser tab and search results": "ブラウザーのタブと検索結果",
    "Film captions": "フィルムのキャプション", "Photo carousel": "写真のカルーセル", "Specifications": "仕様", "Ending": "ページの最後",
    "Contact card": "お問い合わせカード", "Form": "フォーム", "After sending": "送信後", "Form errors": "入力エラー",
    "Navbar": "ナビバー", "Footer": "フッター",
    "Words before the changing word": "切り替わる語の前の言葉", "Changing word 1": "切り替わる語 1", "Changing word 2": "切り替わる語 2",
    "Changing word 3": "切り替わる語 3", "Changing word 4": "切り替わる語 4", "Words after the changing word": "切り替わる語の後の言葉",
    "Whole hero sentence (read out by screen readers and search engines)": "ヒーローの文全体（読み上げソフトと検索エンジン用）",
    "I — nature": "I — 自然", "II — tradition and culture": "II — 伝統と文化", "III — quality": "III — 品質",
    "Tab title": "タブのタイトル", "Description in search results": "検索結果の説明文",
    "Tab title (shown after “METOROM — ”)": "タブのタイトル（「METOROM — 」の後）",
    "Heading": "見出し", "Last line of the page": "ページ最後の一文", "Text under the heading": "見出しの下の文",
    "Topic — label": "ご用件 — 項目名", "Topic — choice 1": "ご用件 — 選択肢 1", "Topic — choice 2": "ご用件 — 選択肢 2",
    "Topic — choice 3": "ご用件 — 選択肢 3", "Topic — choice 4": "ご用件 — 選択肢 4", "Name — label": "お名前 — 項目名",
    "Email — label": "メール — 項目名", "Message — label": "メッセージ — 項目名", "Send button": "送信ボタン",
    "Word on the button after the paper plane lands": "紙飛行機が着いた後のボタンの言葉", "Message after it is sent": "送信後のメッセージ",
    "Message if sending fails": "送信できなかった時のメッセージ", "Name missing": "お名前が未入力", "Email missing": "メールが未入力",
    "Email not valid": "メールの形式が正しくない", "Message missing": "メッセージが未入力",
    "Home link": "ホームのリンク", "Product link": "プロダクトのリンク", "Contact button": "お問い合わせボタン", "Language button": "言語ボタン",
    "Line under “metorom”": "「metorom」の下の一文", "Newsletter — heading": "ニュースレター — 見出し", "Newsletter — text": "ニュースレター — 文",
    "Newsletter — email box": "ニュースレター — メール欄", "Newsletter — button": "ニュースレター — ボタン",
    "Newsletter — button after joining": "ニュースレター — 登録後のボタン", "Newsletter — thank-you message": "ニュースレター — お礼のメッセージ",
    "Newsletter — email not valid": "ニュースレター — メールの形式が正しくない", "Newsletter — sending failed": "ニュースレター — 送信できなかった時",
    "Column heading 1": "列の見出し 1", "Column heading 2": "列の見出し 2", "Column 1 — Home link": "列 1 — ホームのリンク",
    "Column 1 — Product link": "列 1 — プロダクトのリンク", "Column 1 — Contact link": "列 1 — お問い合わせのリンク",
    "Column 2 — line 1": "列 2 — 1行目", "Column 2 — line 2": "列 2 — 2行目", "Column 2 — line 3": "列 2 — 3行目",
    # notes and hints
    "Shown on every page.": "すべてのページに表示されます。", "Shown at the bottom of every page.": "すべてのページの一番下に表示されます。",
    "The captions that appear as the speaker film plays, in order.": "スピーカーのフィルムに合わせて現れるキャプション（順番どおり）。",
    "Leave it empty to remove the heading.": "空にすると見出しが消えます。", "Line breaks are kept.": "改行はそのまま反映されます。",
    "Leave it empty for no text under the heading.": "空にすると見出しの下の文がなくなります。",
    "Keep {email} — it is replaced by the contact address.": "{email} は残してください。お問い合わせ先のアドレスに置き換わります。",
    "English pages show the Japanese label and the other way round.": "英語のページでは日本語の表記が、日本語のページでは英語の表記が表示されます。",
    "English reads “Designing relationships between ___”. Japanese puts its words after the changing word (next field down).":
        "英語は「Designing relationships between ___」の形です。日本語は切り替わる語の後に言葉が続きます（下の欄）。",
    "In English everything after “Building” or “Building with” is coloured. In Japanese everything before “して、つくる。”, “と、ともにつくる。” or “とともに、つくる。” is coloured. A title without those words is coloured all the way through.":
        "英語では「Building」「Building with」の後ろがすべて色付きになります。日本語では「して、つくる。」「と、ともにつくる。」「とともに、つくる。」の前がすべて色付きになります。これらの言葉がないタイトルは全体が色付きになります。",
}
FILM_JA = ["オープニング", "低域キャビネット", "中域ポッド", "中域の脚", "ホーン", "ホーンの脚", "部屋に合わせて整える", "3つのパート、ひとつのシステム",
           "シーン：床に座る", "シーン：みんなで", "シーン：耳とホーンの高さ", "背面", "背面：サウンドプロファイル", "背面：ルーム補正"]


def ja_label(text):
    import re
    if text in JA:
        return JA[text]
    m = re.match(r"(\d+)\. (.+) — (heading|text)$", text)
    if m:
        n = int(m.group(1))
        return f"{n}. {FILM_JA[n - 1]} — " + ("見出し" if m.group(3) == "heading" else "文")
    m = re.match(r"Row (\d+) — (label|value)$", text)
    if m:
        return f"{m.group(1)}行目 — " + ("項目名" if m.group(2) == "label" else "内容")
    return None
