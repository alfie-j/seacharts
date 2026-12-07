"""Rank corpus items by how much they read like a first-hand trade story. Prints a compact view."""
import json, re, sys, os
ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "data", "zhihu")
rows = [json.loads(l) for l in open(os.path.join(ROOT, "corpus.jsonl"), encoding="utf-8")]
STORY = re.compile(r"我们|我司|我的|客户|后来|结果|当时|损失|美金|美元|万|被骗|货款|提单|尾款|定金|货代|信用证|放货|拒付|弃货|报警|起诉|追不回|钱货两空")
FIRST = re.compile(r"我(们|司|的|就|当时|朋友|同事|有个)|本人|亲身")
LIST = re.compile(r"(^|\n)\s*(\d+[、.．]|[一二三四五六七八九十]+[、.．]|第[一二三四五六七八九十]+)")
AD = re.compile(r"欢迎(咨询|关注|私信)|加(我)?微信|点击|课程|关注公众号|免费领取|我们公司专业")
def score(r):
    t = r["text"]; n = max(len(t), 1)
    s = len(STORY.findall(t)) / (n / 100) + 2.5 * len(FIRST.findall(t)) / (n / 100)
    s -= 0.8 * len(LIST.findall(t)) / (n / 300); s -= 3 * len(AD.findall(t))
    s += min((r.get("votes") or 0), 200) / 100
    return s
if __name__ == "__main__":
    kinds = sys.argv[1].split(","); lo, hi, cut = int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
    minlen = int(sys.argv[5]) if len(sys.argv) > 5 else 300
    pool = sorted([r for r in rows if r["kind"] in kinds and len(r["text"]) >= minlen], key=score, reverse=True)
    print(f"# pool {len(pool)}; showing {lo}..{hi}")
    for r in pool[lo:hi]:
        t = re.sub(r"\s*\n\s*", " / ", r["text"])[:cut]
        print(f"\n[{r['n']}] {r['kind']} v{r.get('votes')} a{r.get('authority')} L{len(r['text'])} | {r['title'][:38]} | {r['author'][:10]}\n{t}")
