"""Write assets/textedit/text.json: every editable text on the site with its current English and Japanese.

Run from a checkout of gh-pages after any change to site text, so the editor at /textedit/ shows what is live:
    python3 tools/textedit-build.py
"""
import json, os, sys, datetime
sys.path.insert(0, os.path.dirname(__file__))
import textedit_core as C
import textedit_registry as REG

vals = C.read_all()

FOOT_LINKS = {"foot.linkHome": 0, "foot.linkProduct": 1, "foot.linkContact": 2}
FOOT_CO = {"foot.co1": 0, "foot.co2": 1, "foot.co3": 2}


def preview_of(it):
    """How assets/textedit/preview.js shows this text on the page before it is published."""
    locs = it["loc"] if isinstance(it["loc"], list) else [it["loc"]]
    if all(l["kind"] == "json" for l in locs):
        d = {"json": [[l["file"], l["key"]] for l in locs]}
        # the home hero and chapter titles are drawn from state at load, so the preview reloads for them
        if any(l["file"] == REG.LANDING and not l["key"].startswith("nav") for l in locs):
            d["reload"] = 1
        return d
    l = locs[0]
    if l["kind"] == "film":
        return {"film": [l["n"], l["field"]]}
    if it["id"] in FOOT_LINKS:
        return {"footLink": FOOT_LINKS[it["id"]]}
    if it["id"] in FOOT_CO:
        return {"company": FOOT_CO[it["id"]]}
    if it["id"] in ("wl.sending", "wl.done", "wl.invalid", "wl.error"):
        return {"wl": it["id"].split(".", 1)[1]}
    if it["id"].startswith("foot."):
        return {"foot": it["id"].split(".", 1)[1]}
    return {"dom": 1}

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
            o["pv"] = preview_of(it)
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
