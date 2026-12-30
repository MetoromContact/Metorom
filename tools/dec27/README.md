# metorom.com tools (December 2026 redesign)

Nothing here is served on the site. Paths inside the scripts point to `/tmp/...`; copy the files there or change the paths.

- `pages.py`: writes `index.html`, `products/index.html`, `product/index.html`. Run it from the root of a `gh-pages` checkout. Matches the live site as of PR #108. The page texts and the `?v=` numbers are in here.
- `bake.py` (+ `load.py`): bakes the realistic speaker into `assets/model/gs1-real.bin`. Needs bpy, trimesh, embreex, scipy.
- `upgrade.py`: run after `bake.py`. Adds the studio HDRI (Poly Haven "Studio Small 03", CC0, `studio_small_03_1k.hdr`), the displacement map and finer cones and beams to `gs1-real.bin`.
- `sketch.py`: makes the lighter sketch model `gs1.bin` from the one `tools/site/gs1-build.py` writes.
- `rims.py`: run last, on both models. Puts the thick half-round green rings around the drivers, as on the real speaker. Then make the products pictures again: `tests/still.py`, `tests/still-lit.py` (with `still-lit.js` copied to `/tmp/lit.js`), `tests/comp.py`.
- `dots/`: `ex.py` and `tw.py` draw the three scenes, `pts.py` turns them into points (`assets/home/dots.bin`). `ex.py` needs the site as it was before PR #106 (commit `aae8016^1`), with the scene functions exposed. `t.html` is the tower scene.
- `scene.py`, `export.py`, `lineup.py`: product pictures for the line-up.
- `tests/`: Playwright checks against `localhost:8080`. `t1.py` is the main one (forms with a fake service, console and CSP problems, dead links, no WebGL). `p2.py` takes screenshots of the landing and products pages, `f2.py` of every film chapter, `al.py` of the speaker close up. `go.py` / `G.sh` take screenshots at given scroll positions.
  `shot.py <name> <w> <h> <dpr> <chapter>:<0-1> …` photographs film chapters, `perf.py` compares the renderer's speed with an older one.
  `ed.py` edits every text in the editor and checks that it shows on the real page.
- `preview/`: `build.py` makes the offline version that opens by double click, `t.py` clicks through it.

- Design system: `assets/tokens.css` on the site. `tests/audit.py` measures text sizes, colours, wrapped buttons and sideways scroll on every page; `tests/focus.py` tabs through every page and checks the focus ring; `tests/share.py` makes the share previews in `assets/share/`; `tests/forms.py` sends every form against a stand-in; `tests/craft.py` is the one-time change of Dec 30 (do not run it again).
