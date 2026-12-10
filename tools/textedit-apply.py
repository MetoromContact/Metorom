"""Apply a file exported from the text editor (/textedit/) to the site, then refresh assets/textedit/text.json.

    python3 tools/textedit-apply.py metorom-text-edits-2026-12-11.json [--dry-run]

Each change carries the text it replaces; a change whose text on the site has moved on since the export is
skipped and reported, never forced.
"""
import json, os, sys, subprocess
sys.path.insert(0, os.path.dirname(__file__))
import textedit_core as C

src = json.load(open(sys.argv[1], encoding="utf-8"))
assert src.get("format") == "metorom-text-edits", "not a metorom text editor export"
changes = src["changes"]
if "--dry-run" in sys.argv:
    cur = C.read_all()
    for ch in changes:
        lang = ch["lang"] if ch["lang"] in ("en", "ja") else "en"
        ok = cur.get(ch["id"], {}).get(lang) == ch["before"]
        print(("ok   " if ok else "MOVED"), ch["id"], lang, repr(ch["before"])[:50], "->", repr(ch["after"])[:50])
    sys.exit(0)
files, notes = C.apply(changes)
print("\n".join(notes))
print("written:", ", ".join(files) or "nothing")
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "textedit-build.py")], check=True)
