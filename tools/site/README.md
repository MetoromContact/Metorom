# Site tools (not served)

Scripts for the live site on the `gh-pages` branch. They live here, on a branch GitHub Pages does not serve,
so they are not downloadable from metorom.com. Run them from a checkout of `gh-pages`
(or set `METOROM_SITE` to one):

    cd ~/metorom            # gh-pages checkout
    python3 ~/metorom-tools/tools/site/textedit-build.py          # refresh assets/textedit/text.json
    python3 ~/metorom-tools/tools/site/textedit-apply.py edits.json [--dry-run]

- `textedit_registry.py` / `textedit_core.py` — where every editable text lives, read/write helpers
- `gs1-build.py`, `gs1-parse-obj.py` — build `assets/model/gs1.bin` for the product film
- `fbx-bake.py`, `fbx-bake.html` — bake Mixamo FBX poses
