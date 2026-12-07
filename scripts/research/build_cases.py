"""Join the hand annotations with the corpus and write the files the app loads.

data/annotations/cases.jsonl -> src/lib/data/cases.json   (precedent base, Zhihu-hosted posts only)
data/annotations/tests.jsonl -> src/lib/data/tests.json   (held-out stories from other sites)
Annotations refer to corpus rows by their stable `id` (a Zhihu content id or a URL), so the corpus can be rebuilt freely.
"""
import hashlib, json, os, re
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
PAIRS = {",": "，", "?": "？", ":": "：", ";": "；", "!": "！", "(": "（", ")": "）"}
PAIRS.update({v: k for k, v in PAIRS.items()})
def _char(ch):
    return "[" + re.escape(ch) + re.escape(PAIRS[ch]) + "]" if ch in PAIRS else re.escape(ch)

def loose(text, marker):
    """Find a cut marker, ignoring whitespace and treating half- and full-width punctuation alike (these pages are full of stray spaces). Returns the start index or -1."""
    m = re.search(r"\s*".join(_char(ch) for ch in marker if not ch.isspace()), text)
    return m.start() if m else -1

rows = {r["id"]: r for r in (json.loads(l) for l in open(os.path.join(ROOT, "data/zhihu/corpus.jsonl"), encoding="utf-8"))}

def cred(r):
    v = min((r.get("votes") or 0), 200) / 200
    a = {"1": 0.2, "2": 0.45, "3": 0.7, "4": 0.9}.get(str(r.get("authority") or ""), 0.5)
    return round(0.35 + 0.45 * a + 0.2 * v, 3)

cases = []
for l in open(os.path.join(ROOT, "data/annotations/cases.jsonl"), encoding="utf-8"):
    a = json.loads(l); r = rows[a["id"]]
    assert "zhihu.com" in r["url"], f"case {a['id']} is not Zhihu-hosted"
    cases.append({
        "id": r["id"].replace("zh:", "zh-") + ("-" + a["part"] if a.get("part") else ""),
        "reef": a["reef"], "outcome": a["outcome"], "market": a["market"], "industry": a["industry"],
        "signals": a["signals"], "safe": a.get("safe", []),
        "title": {"en": a["en"], "zh": r["title"]}, "lesson": a["lesson"], "lossUsd": a.get("loss"),
        "text": r["text"], "credibility": cred(r), "kind": a.get("kind", "story"),
        **{k: a[k] for k in ("startAt", "cutAt") if k in a},
        "source": {"kind": "zhihu", "url": r["url"], "author": r["author"], "badge": r.get("badge") or "", "votes": r.get("votes") or 0,
                   "authority": str(r.get("authority") or ""), "time": r.get("time")},
    })
tests = []
for l in open(os.path.join(ROOT, "data/annotations/tests.jsonl"), encoding="utf-8"):
    a = json.loads(l); r = rows[a["id"]]
    assert "zhihu.com" not in r["url"], f"test {a['id']} is Zhihu-hosted"
    t = {"id": "web-" + hashlib.md5(a["id"].encode()).hexdigest()[:8], "truth": a["truth"], "title": r["title"], "url": r["url"],
         "host": re.sub(r"^https?://([^/]+).*", r"\1", r["url"]), "text": r["text"], "kind": a.get("kind", "story")}
    for k in ("startAt", "cutAt", "drop"):
        if k in a:
            for marker in ([a[k]] if isinstance(a[k], str) else a[k]): assert loose(r["text"], marker) >= 0, f"{k} marker not found in {a['id']}: {marker}"
            t[k] = a[k]
    tests.append(t)
os.makedirs(os.path.join(ROOT, "src/lib/data"), exist_ok=True)
json.dump(cases, open(os.path.join(ROOT, "src/lib/data/cases.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(tests, open(os.path.join(ROOT, "src/lib/data/tests.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
import collections
print(len(cases), "cases", dict(collections.Counter(c["reef"] for c in cases)))
print(len(tests), "tests", dict(collections.Counter(t["truth"][0] for t in tests)))
