"""Research pull from the Zhihu open platform. Saves each raw response to data/zhihu/raw/.

Usage: python3 scripts/research/pull_zhihu.py plan.json
The plan is a list of {"kind": "zhihu_search"|"global_search"|"question_answers"|"zhida"|"quota"|"kb_list", ...}.
The Access Secret is read from ZHIHU_ACCESS_SECRET. Behind a key-injecting proxy the
network proxy injects the real secret, so the placeholder default is enough there.
"""
import json, os, re, subprocess, sys, time, hashlib

BASE = "https://developer.zhihu.com"
SECRET = os.environ.get("ZHIHU_ACCESS_SECRET", "proxy-injected")
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "data", "zhihu", "raw")


def call(method, path, params=None, body=None, timeout=150):
    cmd = ["curl", "-sS", "-m", str(timeout), "-X", method, BASE + path,
           "-H", f"Authorization: Bearer {SECRET}",
           "-H", f"X-Request-Timestamp: {int(time.time())}",
           "-H", "Content-Type: application/json"]
    if params:
        cmd.insert(1, "-G")
        cmd.remove("-X"); cmd.remove(method)
        for k, v in params.items():
            cmd += ["--data-urlencode", f"{k}={v}"]
    if body is not None:
        cmd += ["--data", json.dumps(body, ensure_ascii=False)]
    raw = subprocess.run(cmd, capture_output=True, text=True).stdout
    try:
        return json.loads(raw)
    except Exception:
        return {"_unparsed": raw[:2000]}


def slug(s):
    return re.sub(r"[^0-9A-Za-z一-鿿]+", "-", s)[:40].strip("-") + "-" + hashlib.md5(s.encode()).hexdigest()[:6]


def run(step):
    kind = step["kind"]
    if kind == "quota":
        return "quota", call("GET", "/api/v1/quota")
    if kind == "zhihu_search":
        p = {"Query": step["query"], "Count": 10}
        if step.get("sort"): p["SortBy"] = step["sort"]
        return f"zs-{slug(step['query'] + step.get('sort', ''))}", call("GET", "/api/v1/content/zhihu_search", p)
    if kind == "global_search":
        p = {"Query": step["query"], "Count": 20}
        if step.get("filter"): p["Filter"] = step["filter"]
        return f"gs-{slug(step['query'] + step.get('filter', ''))}", call("GET", "/api/v1/content/global_search", p)
    if kind == "question_answers":
        p = {"QuestionUrl": step["url"], "Offset": step.get("offset", 0), "Limit": 50}
        qid = re.search(r"question/(\d+)", step["url"]).group(1)
        return f"qa-{qid}-{p['Offset']}", call("GET", "/api/v1/content/question_answers", p)
    if kind == "zhida":
        body = {"model": step.get("model", "zhida-fast-1p5"), "stream": False,
                "messages": [{"role": "user", "content": step["query"]}]}
        return f"zd-{step.get('model', 'fast')}-{slug(step['query'])}", call("POST", "/v1/chat/completions", body=body, timeout=300)
    if kind == "kb_list":
        return "kb-list", call("GET", "/api/v1/knowledge/bases", {"Scope": "all"})
    raise SystemExit(f"unknown kind {kind}")


if __name__ == "__main__":
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    for step in plan:
        name, res = run(step)
        path = os.path.join(OUT, name + ".json")
        json.dump({"request": step, "fetchedAt": int(time.time()), "response": res}, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        d = res.get("Data") if isinstance(res, dict) else None
        n = len(d.get("Items", [])) if isinstance(d, dict) else (len(d) if isinstance(d, list) else "-")
        print(f"{name}: code={res.get('Code', res.get('error', '?'))} items={n}")
        time.sleep(1.2)
