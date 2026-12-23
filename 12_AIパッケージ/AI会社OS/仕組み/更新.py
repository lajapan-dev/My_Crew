"""ワークスペースの中身を読み取り、AI会社OS.html を作り直す。
使い方：python3 更新.py （Claude Codeに「AI会社OSを更新して」と頼めばよい）"""
import json, re, subprocess, datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
cfg = json.loads((HERE / "設定.json").read_text("utf-8"))
read = lambda p: (ROOT / p).read_text("utf-8")

def git_date(p):
    r = subprocess.run(["git", "-c", "core.quotepath=off", "log", "-1", "--format=%as", "--", str(p)],
                       cwd=ROOT, capture_output=True, text=True).stdout.strip()
    return r or datetime.date.today().isoformat()

def real_files(d):
    """案内（README）とひな形（_で始まる）を除いた、中身のあるファイル"""
    return [f for f in (ROOT / d).rglob("*") if f.is_file() and f.name != "README.md" and f.name[0] not in "_."]

# 会社の記憶（部屋ごと）
rooms = []
for d in sorted(x for x in ROOT.iterdir() if x.is_dir() and x.name[0].isdigit()):
    files = []
    for f in sorted(d.rglob("*.md")):
        t = f.read_text("utf-8")
        head = re.search(r"^# (.+)$", t, re.M)
        files.append({"path": str(f.relative_to(d)), "title": (head[1] if head else f.stem).split("｜")[0],
                      "chars": len(t), "date": git_date(f.relative_to(ROOT))})
    rooms.append({"name": d.name.split("_", 1)[1], "files": files})
core = [{"path": n, "chars": len(read(n)), "date": git_date(n)} for n in ("CLAUDE.md", "SUMMARY.md")]

# todo
todos = []
for f, area in (("todo_AI研修.md", "AI研修"), ("todo_Shopee.md", "Shopee"), ("todo_仕組み化.md", "仕組み化")):
    for part in re.split(r"^### ", read("08_todo/" + f), flags=re.M)[1:]:
        title = re.sub(r"^\d+\.\s*", "", part.split("\n", 1)[0]).strip()
        if not title or title.startswith("（例）"):
            continue
        get = lambda k: (m[1].strip(" 　") if (m := re.search(r"\*\*" + k + r"\*\*：([^\n]*?)(?=　\*\*|\n|$)", part)) else "")
        todos.append({"title": title, "area": area, "due": get("期限").replace("**", ""), "imp": get("重要度"), "urg": get("緊急度"),
                      "state": get("状態").replace("**", ""), "why": get("目的"), "risk": get("放置リスク"),
                      "label": re.findall(r"【[^】]+】", get("AI判定"))})

# 案件（見本の行「（例）」は除く）
def cases(path, biz, si, ni):
    out, t = [], read(path)
    for line in t.splitlines():
        c = [x.strip().replace("**", "") for x in line.strip().strip("|").split("|")]
        if line.startswith("| 【") and "（例）" not in line:
            out.append({"biz": biz, "name": c[1], "client": c[2], "stage": c[si], "next": c[ni], "date": c[-1],
                        "start": c[4] if biz == "AI研修" else ""})
    return out
deals = cases("02_管理対象/A_AI研修/01_研修案件/_index.md", "AI研修", 3, 6) + \
        cases("02_管理対象/B_Shopee/01_コンサル案件/_index.md", "Shopee", 4, 5)

# AI社員：材料がそろっているか
memo = read("07_雑メモ/雑メモ.md").split("## メモ（ここから下に書く）")[1].split("## AIへの指示")[0]
memo_ok = any(l.startswith("- ") and "ワークスペース初期構築" not in l for l in memo.splitlines())
for dp in cfg["depts"]:
    for a in dp["agents"]:
        n = a.pop("need", None)
        ok = n is None or (memo_ok if "memo" in n else bool(real_files(n["dir"])) if "dir" in n else False)
        a["state"] = "動ける" if ok else n.get("fixed", "材料待ち")
        a["lack"] = "" if ok else n["lack"]

context = "\n\n".join(read("01_会社の土台/" + n) for n in ("04_判断基準.md", "06_DONTリスト.md"))
data = {**cfg, "built": datetime.date.today().isoformat(), "rooms": rooms, "core": core,
        "todos": todos, "deals": deals, "context": context}
html = (HERE / "画面のひな形.html").read_text("utf-8")
html = html.replace("/*DATA*/", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
(HERE.parent / "AI会社OS.html").write_text(html, "utf-8")
ag = [a for d in cfg["depts"] for a in d["agents"]]
print("係", len(ag), "動ける", sum(a["state"] == "動ける" for a in ag), "todo", len(todos), "案件", len(deals),
      "記憶", sum(len(r["files"]) for r in rooms) + 2)
