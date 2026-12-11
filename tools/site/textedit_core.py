"""Read and write the site text listed in tools/textedit_registry.py.

Run from a checkout of the gh-pages branch (or set METOROM_SITE to one).
  read_all()            -> {item id: {"en": str, "ja": str}}
  apply(changes)        -> report; writes the files. changes = [{"id", "lang" ("en"|"ja"|"both"), "before", "after"}]
"""
import json, re, os
import textedit_registry as REG

# the live site checkout (gh-pages); defaults to the current directory
ROOT = os.path.abspath(os.environ.get("METOROM_SITE", os.getcwd()))


class Files:
    def __init__(self):
        self.text, self.dirty = {}, set()

    def get(self, f):
        if f not in self.text:
            self.text[f] = open(os.path.join(ROOT, f), encoding="utf-8").read()
        return self.text[f]

    def set(self, f, s):
        self.text[f] = s
        self.dirty.add(f)

    def save(self):
        for f in sorted(self.dirty):
            with open(os.path.join(ROOT, f), "w", encoding="utf-8") as fh:
                fh.write(self.text[f])
        return sorted(self.dirty)


# ---- JS string literals -------------------------------------------------------------------------

def decode(lit):
    d, body, out, i = lit[0], lit[1:-1], [], 0
    while i < len(body):
        c = body[i]
        if c != "\\":
            out.append(c); i += 1; continue
        n = body[i + 1]
        if n == "u" and body[i + 2] == "{":
            j = body.index("}", i); out.append(chr(int(body[i + 3:j], 16))); i = j + 1
        elif n == "u":
            out.append(chr(int(body[i + 2:i + 6], 16))); i += 6
        elif n == "x":
            out.append(chr(int(body[i + 2:i + 4], 16))); i += 4
        else:
            out.append({"n": "\n", "t": "\t", "r": "\r", "0": "\0"}.get(n, n)); i += 2
    return "".join(out)


def encode(value, like):
    """Write value as a literal in the same style as the literal `like`."""
    d = like[0]
    escaped = bool(re.search(r"\\[ux]", like)) and not re.search(r"[^\x00-\x7f]", like)
    s = value.replace("\\", "\\\\")
    if d == "`":
        s = s.replace("`", "\\`").replace("${", "\\${")
    else:
        s = s.replace(d, "\\" + d).replace("\n", "\\n")
    if escaped:
        s = "".join(c if ord(c) < 128 else (f"\\u{ord(c):04X}" if ord(c) < 0x10000 else f"\\u{{{ord(c):X}}}") for c in s)
    return d + s + d


def region(src, reg):
    if not reg:
        return 0, len(src)
    afters, end = reg
    a = 0
    for m in afters:
        k = src.find(m, a)
        if k < 0:
            raise LookupError(f"marker not found: {m!r}")
        a = k + len(m)
    b = src.find(end, a) if end else len(src)
    return a, (b if b >= 0 else len(src))


def re_find(src, pattern, reg):
    a, b = region(src, reg)
    ms = list(re.finditer(pattern, src[a:b]))
    if len(ms) != 1:
        raise LookupError(f"{len(ms)} matches for {pattern[:70]!r}")
    m = ms[0]
    return a + m.start("v"), a + m.end("v")


# ---- product film parts -------------------------------------------------------------------------

FILM = "assets/film-lines.js"


def film_line(src, n, lang):
    """(start, end) of the n-th `en: {...}` / `ja: {...}` object in PARTS."""
    a = src.index("const PARTS = [")
    ms = [m for m in re.finditer(r"\b" + lang + r": \{[^\n]*\}", src[a:])]
    m = ms[n]
    return a + m.start(), a + m.end()


def film_get(src, n, lang, field):
    s, e = film_line(src, n, lang)
    m = re.search(r"\b" + field + r": (\"(?:[^\"\\]|\\.)*\")", src[s:e])
    return (decode(m.group(1)), s + m.start(1), s + m.end(1)) if m else ("", None, None)


def film_set(files, n, lang, field, value):
    src = files.get(FILM)
    cur, a, b = film_get(src, n, lang, field)
    if a is not None:
        files.set(FILM, src[:a] + encode(value, '"x"') + src[b:])
        return
    s, e = film_line(src, n, lang)  # field absent: add it before the closing brace
    close = src.rindex("}", s, e)
    files.set(FILM, src[:close].rstrip() + f', {field}: {encode(value, chr(34) + "x" + chr(34))} ' + src[close:])


# ---- generic get / set --------------------------------------------------------------------------

def _json(files, f):
    return json.loads(files.get(f))


def get(files, loc, lang):
    if isinstance(loc, list):
        return get(files, loc[0], lang)
    k = loc["kind"]
    if k == "json":
        d = _json(files, loc["file"])
        v = d.get(lang, {}).get(loc["key"])
        if isinstance(v, str):
            return v
        if loc["default"]:
            return get(files, loc["default"], lang)
        return ""
    if k == "film":
        return film_get(files.get(FILM), loc["n"], lang, loc["field"])[0]
    if k == "re":
        src = files.get(loc["file"])
        pats = loc["both"] or loc[lang]
        a, b = re_find(src, *pats[0])
        return decode(src[a:b])
    raise ValueError(k)


def set_(files, loc, lang, value):
    if isinstance(loc, list):
        for l in loc:
            set_(files, l, lang, value)
        return
    k = loc["kind"]
    if k == "json":
        f = loc["file"]
        d = _json(files, f)
        d.setdefault("version", 1)
        d.setdefault("en", {}); d.setdefault("ja", {})
        d[lang][loc["key"]] = value
        files.set(f, json.dumps(d, ensure_ascii=False, indent=2) + "\n")
        return
    if k == "film":
        film_set(files, loc["n"], lang, loc["field"], value)
        return
    if k == "re":
        f = loc["file"]
        for pat in (loc["both"] or loc[lang]):
            src = files.get(f)
            a, b = re_find(src, *pat)
            files.set(f, src[:a] + encode(value, src[a:b]) + src[b:])
        return
    raise ValueError(k)


def items():
    for p in REG.PAGES:
        for s in p["sections"]:
            for it in s["items"]:
                yield p, s, it


def read_all(files=None):
    files = files or Files()
    out = {}
    for p, s, it in items():
        en = get(files, it["loc"], "en")
        out[it["id"]] = {"en": en, "ja": en if it.get("single") else get(files, it["loc"], "ja")}
    return out


def apply(changes):
    """Apply edits. Returns (written files, notes). An edit whose `before` no longer matches the site is skipped."""
    files = Files()
    byid = {it["id"]: it for _, _, it in items()}
    cur = read_all(files)
    notes = []
    for ch in changes:
        it = byid.get(ch["id"])
        if not it:
            notes.append(f"unknown id {ch['id']} (skipped)"); continue
        lang = "en" if it.get("single") else ch["lang"]
        now = cur[ch["id"]][lang]
        if now == ch["after"]:
            notes.append(f"{ch['id']} {lang}: already the same"); continue
        if now != ch["before"]:
            notes.append(f"{ch['id']} {lang}: the site text changed since this export (now {now!r}); skipped"); continue
        set_(files, it["loc"], lang, ch["after"])
        notes.append(f"{ch['id']} {lang}: {ch['before']!r} -> {ch['after']!r}")
    return files.save(), notes
