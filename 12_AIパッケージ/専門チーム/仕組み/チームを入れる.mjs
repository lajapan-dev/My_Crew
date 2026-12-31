// 選んだチームの社員と手順書だけを、パソコンのClaude Codeに入れる・外す。
// 使い方: node チームを入れる.mjs --一覧 ／ node チームを入れる.mjs 税理士事務所 ／ node チームを入れる.mjs --外す 税理士事務所  （--home DIR は試験用）
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const a = process.argv.slice(2), 止 = m => { console.error(m); process.exit(1); };
let 家 = os.homedir(); const h = a.indexOf("--home"); if (h >= 0) { if (!a[h + 1]) 止("--home の場所がありません"); 家 = path.resolve(a[h + 1]); a.splice(h, 2); }
const 中 = fileURLToPath(new URL("../中身/", import.meta.url));
if (!fs.existsSync(path.join(中, "チーム一覧.json"))) 止("中身がありません。README の「中身の置き方」を見てください");
const 組 = JSON.parse(fs.readFileSync(path.join(中, "チーム一覧.json"), "utf8")), 外す = a[0] === "--外す"; if (外す) a.shift();
if (a[0] === "--一覧" || !a[0]) { for (const t of 組) console.log(`${t.分類}｜${t.名前}（${t.key}）`); process.exit(); }
const 候補 = 組.filter(t => t.key === a[0] || t.名前 === a[0]), 似 = 候補.length ? 候補 : 組.filter(t => t.名前.includes(a[0]) || a[0].includes(t.名前));
if (似.length !== 1) 止(似.length ? "どれか1つを選んでください: " + 似.map(t => t.名前).join("、") : "そのチームはありません。--一覧 で確かめてください");
const t = 似[0], 控場 = path.join(家, ".claude", "senmon-team.json");
const 控 = fs.existsSync(控場) ? JSON.parse(fs.readFileSync(控場, "utf8")) : { チーム: [], 入れた物: [] };
const 物 = t => [...t.社員.map(k => [path.join("社員", k + ".md"), path.join("agents", k + ".md")]).filter(([x]) => fs.existsSync(path.join(中, x))), [path.join("手順書", "team-" + t.key, "SKILL.md"), path.join("skills", "team-" + t.key, "SKILL.md")]];
const 同じ = (x, y) => fs.readFileSync(x, "utf8") === fs.readFileSync(y, "utf8"), 残 = [];
if (外す) {
  if (!控.チーム.includes(t.key)) 止(t.名前 + "チームは入っていません");
  控.チーム = 控.チーム.filter(k => k !== t.key);
  const 要 = new Set(組.filter(x => 控.チーム.includes(x.key)).flatMap(物).map(([, y]) => y)); let n = 0;
  for (const [x, y] of 物(t)) {
    const to = path.join(家, ".claude", y);
    if (要.has(y) || !控.入れた物.includes(y)) continue;
    if (fs.existsSync(to)) { if (!同じ(path.join(中, x), to)) { 残.push(y); continue; } fs.rmSync(to); n++; if (y.startsWith("skills")) fs.rmdirSync(path.dirname(to)); }
    控.入れた物 = 控.入れた物.filter(k => k !== y);
  }
  console.log(`${t.名前}チームを外しました（${n}件）。ほかのチームも使う社員は残しています`);
} else {
  let n = 0;
  for (const [x, y] of 物(t)) {
    const to = path.join(家, ".claude", y);
    if (fs.existsSync(to) && !同じ(path.join(中, x), to)) { 残.push(y); continue; }
    if (!fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(中, x), to); n++; if (!控.入れた物.includes(y)) 控.入れた物.push(y); }
  }
  if (!控.チーム.includes(t.key)) 控.チーム.push(t.key);
  const 不 = t.社員.filter(k => !fs.existsSync(path.join(家, ".claude", "agents", k + ".md")));
  console.log(`${t.名前}チームを入れました（新しく${n}件）。次の会話から「${t.名前}チームで」と頼めます`);
  if (不.length) console.log("まだいない社員（AIパッケージの54名の側。入れるか、休みから戻す）: " + 不.join(", "));
}
fs.mkdirSync(path.dirname(控場), { recursive: true }); fs.writeFileSync(控場, JSON.stringify(控, null, 1) + "\n");
if (残.length) console.log("手直しされているので触らなかったもの: " + 残.join(", "));
