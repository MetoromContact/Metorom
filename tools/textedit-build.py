"""Write assets/textedit/text.json: every editable text on the site with its current English and Japanese.

Run from the repository root after any change to site text, so the editor at /textedit/ shows what is live:
    python3 tools/textedit-build.py
"""
import json, os, sys, datetime
sys.path.insert(0, os.path.dirname(__file__))
import textedit_core as C
import textedit_registry as REG

vals = C.read_all()
pages = []
for p in REG.PAGES:
    secs = []
    for s in p["sections"]:
        its = []
        for it in s["items"]:
            o = {"id": it["id"], "label": it["label"], "en": vals[it["id"]]["en"], "ja": vals[it["id"]]["ja"]}
            for k in ("hint", "multiline", "single"):
                if it.get(k):
                    o[k] = it[k]
            for k in ("label", "hint"):
                if it.get(k) and REG.ja_label(it[k]):
                    o[k + "_ja"] = REG.ja_label(it[k])
            its.append(o)
        sec = {"title": s["title"], "title_ja": REG.ja_label(s["title"]), "items": its}
        if s.get("note"):
            sec["note"], sec["note_ja"] = s["note"], REG.ja_label(s["note"])
        secs.append(sec)
    pages.append({"id": p["id"], "name": p["name"], "name_ja": REG.ja_label(p["name"]), "url": p["url"], "sections": secs})
out = {"version": 1, "built": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "pages": pages}
path = os.path.join(C.ROOT, "assets", "textedit", "text.json")
os.makedirs(os.path.dirname(path), exist_ok=True)
with open(path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(f"{sum(len(s['items']) for p in pages for s in p['sections'])} texts -> assets/textedit/text.json")
