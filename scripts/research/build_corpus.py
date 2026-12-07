"""Merge raw Zhihu API responses into one deduplicated corpus: data/zhihu/corpus.jsonl.

Each line: {id, kind, title, url, author, badge, votes, comments, authority, time, query, text}
kind: zs = Zhihu search excerpt, gs = web-wide search excerpt, qa = answer summary under a question.

A post's text is pinned to the day it was first fetched: within that day the longest excerpt wins,
and later pulls of the same post never replace it. Search returns a different window of a post on
different days, and annotations were written against the first one.
"""
import json, glob, os, re, html

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "data", "zhihu")
rows, seen = [], {}

def clean(t):
    t = html.unescape(re.sub(r"</?em>", "", t or ""))
    return re.sub(r"[ \t　]+", " ", t).strip()

def key(url):
    m = re.search(r"/answer/(\d+)", url) or re.search(r"zhuanlan\.zhihu\.com/p/(\d+)", url) or re.search(r"/pin/(\d+)", url)
    return ("zh:" + m.group(1)) if m else re.sub(r"[?#].*$", "", url)

import datetime
def day(j): return datetime.datetime.fromtimestamp(j["fetchedAt"], datetime.timezone.utc).date()
files = []
for f in glob.glob(os.path.join(ROOT, "raw", "*.json")):
    kind = os.path.basename(f).split("-")[0]
    if kind not in ("zs", "gs", "qa"): continue
    j = json.load(open(f, encoding="utf-8")); files.append((day(j), os.path.basename(f), kind, j))
first_day = {}
for fday, _name, kind, j in sorted(files, key=lambda x: (x[0], x[1])):
    d = j["response"].get("Data") or {}
    for it in d.get("Items", []):
        url = it.get("Url", ""); k = key(url)
        text = clean(it.get("ContentText") or it.get("Summary"))
        row = {"id": k, "kind": kind, "title": clean(it.get("Title", "")).replace(" - 知乎", ""), "url": re.sub(r"[?&]utm_[^&]+", "", url).rstrip("?"),
               "author": it.get("AuthorName", ""), "badge": it.get("AuthorBadgeText", ""), "votes": it.get("VoteUpCount"), "comments": it.get("CommentCount"),
               "authority": it.get("AuthorityLevel", ""), "time": it.get("CreateTime") or it.get("EditTime"),
               "query": j["request"].get("query") or j["request"].get("url"), "text": text}
        if k in seen:
            old = rows[seen[k]]
            if first_day[k] == fday and len(text) > len(old["text"]):
                row["title"] = row["title"] or old["title"]; row["votes"] = row["votes"] if row["votes"] is not None else old["votes"]; rows[seen[k]] = row
            continue
        seen[k] = len(rows); first_day[k] = fday; rows.append(row)

with open(os.path.join(ROOT, "corpus.jsonl"), "w", encoding="utf-8") as out:
    for i, r in enumerate(rows):
        r["n"] = i
        out.write(json.dumps(r, ensure_ascii=False) + "\n")
print(len(rows), "unique items;", sum(len(r["text"]) for r in rows), "chars;",
      {k: sum(1 for r in rows if r["kind"] == k) for k in ("zs", "gs", "qa")},
      "zhihu-hosted:", sum(1 for r in rows if "zhihu.com" in r["url"]))
