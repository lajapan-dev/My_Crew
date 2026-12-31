// Claude Codeの環境（AI社員・手順書・運用ルール・安全装置・外部接続）をCodexから使えるようにする。
// 使い方:
//   node うつす.mjs --work 仕事フォルダ            下見だけ（何も書かない）
//   node うつす.mjs --work 仕事フォルダ --write    実際に写す（元からあるファイルは控えを取る）
//   --only-work  仕事フォルダの中だけを写す（パソコン全体の設定には触らない）
//   --home DIR   ホームの場所を変える（試験用）
// 元の ~/.claude は読むだけで、変更しない。鍵や合言葉の中身は、写しも表示もしない。
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) {
  if (["--work", "--home"].includes(argv[i])) { opt[argv[i].slice(2)] = argv[++i]; if (!argv[i]) 終了("場所の指定がありません"); }
  else if (["--write", "--only-work"].includes(argv[i])) opt[argv[i].slice(2)] = true;
  else 終了("知らない指定です: " + argv[i]);
}
function 終了(m) { console.error(m); process.exit(1); }
const 家 = path.resolve(opt.home || os.homedir());
const 仕事 = opt.work ? path.resolve(opt.work) : null;
if (仕事 && !fs.existsSync(仕事)) 終了("仕事フォルダが見つかりません: " + 仕事);
if (opt["only-work"] && !仕事) 終了("--only-work には --work が必要です");
const 元 = path.join(家, ".claude"), 先 = path.join(家, ".codex");
if (!opt["only-work"] && !fs.existsSync(元)) 終了("Claude Codeの設定が見つかりません: " + 元);

const 印 = "claude-code-kara-utsushita"; // この道具が作ったファイルの目印。目印のあるものだけ上書きする
const 刻 = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const 記録 = { 社員: [], 手順書: [], 設定: [], 要確認: [], 写せない: [] };
const 読む = f => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const ある = f => fs.existsSync(f);
const 斜 = f => f.replace(/\\/g, "/");
const 文字 = s => JSON.stringify(String(s)).replace(/\u007f/g, "\\u007F"); // TOMLの基本文字列はJSONの書き方で通る

function 書く(f, 中身, { 目印必須 = true } = {}) {
  if (ある(f)) {
    const 今 = 読む(f);
    if (今 === 中身) return true;
    if (目印必須 && !今.includes(印)) { 記録.要確認.push(`${f} は元からあるので、触っていません`); return false; }
    if (opt.write) fs.copyFileSync(f, `${f}.hikae-${刻}`);
  }
  if (opt.write) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 中身); }
  return true;
}

// 先頭の --- 〜 --- を読む。1行の値、引用符、>・| の複数行に対応
function 分ける(t) {
  const m = t.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return null;
  const 頭 = {}, 行 = m[1].split("\n");
  for (let i = 0; i < 行.length; i++) {
    const k = 行[i].match(/^([A-Za-z_-]+):[ \t]*(.*)$/);
    if (!k) continue;
    let v = k[2].trim();
    if (/^[>|][+-]?$/.test(v) || v === "") {
      const 続き = [];
      while (i + 1 < 行.length && (/^\s+/.test(行[i + 1]) || 行[i + 1] === "")) 続き.push(行[++i].trim());
      v = 続き.join(v.startsWith("|") ? "\n" : " ").trim();
    } else if (/^"[\s\S]*"$/.test(v)) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
    else if (/^'[\s\S]*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    頭[k[1]] = v;
  }
  return { 頭, 本文: t.slice(m[0].length).trim() };
}

const 読み替え = `## Codexで動くときの読み替え
この指示はClaude Code用に書かれたものです。中身はそのまま守り、道具の名前だけ次のように読み替えます。
- Read / Glob / Grep → ファイルを読む・探す。Write / Edit → ファイルを書く・直す。Bash → コマンドを実行する
- Agent / Task / SendMessage → Codexのサブエージェント。同じ名前のAI社員を呼ぶ
- Skill「◯◯」 → 同じ名前のCodexのスキル。見つからなければ ~/.claude/skills/◯◯/SKILL.md を読む
- WebSearch / WebFetch → CodexのWeb検索。ToolSearch → 不要（つながっている道具をそのまま使う）
- mcp__名前__道具 → 同じ名前の外部接続。つながっていなければ、できたふりをせず「未接続」と報告する
- ~/.claude/ にある資料と道具は、その場所のまま読んで使う
- 送信・公開・支払い・契約・削除は、Codexでも本人の確認なしに行わない`;

function 社員を写す(dir, out) {
  if (!ある(dir)) return;
  for (const n of fs.readdirSync(dir).filter(n => n.endsWith(".md")).sort()) {
    const r = 分ける(読む(path.join(dir, n)));
    if (!r?.頭.name || !r.頭.description || !r.本文) { 記録.要確認.push(`AI社員 ${n}: 名前・説明・本文のどれかが読めず、写していません`); continue; }
    if (!/^[A-Za-z0-9_-]+$/.test(r.頭.name)) { 記録.要確認.push(`AI社員 ${n}: 名前に使えない文字があり、写していません`); continue; }
    const 道具 = r.頭.tools || "";
    const 読むだけ = 道具 && !/\b(Write|Edit|NotebookEdit|Bash)\b|\*/.test(道具);
    const 追記 = 読むだけ ? "\n\n## 権限\nあなたは読むだけの担当です。ファイルを作らず、変えず、コマンドで書き換えもしません。" : "";
    const toml = `# ${印}: ${斜(path.join(dir, n))}\n# 直すときは元のファイルを直し、写し直す\n`
      + `name = ${文字(r.頭.name)}\ndescription = ${文字(r.頭.description)}\ndeveloper_instructions = ${文字(読み替え + 追記 + "\n\n---\n\n" + r.本文)}\n`;
    if (書く(path.join(out, r.頭.name + ".toml"), toml)) 記録.社員.push(r.頭.name);
  }
}

// 手順書は中身を複製せず、元を読みに行く案内だけを置く。元を直せば両方に効く
function 手順書を写す(dir, out, 相対) {
  if (!ある(dir)) return;
  for (const n of fs.readdirSync(dir).sort()) {
    const f = path.join(dir, n, "SKILL.md");
    if (!ある(f)) continue;
    const r = 分ける(読む(f));
    if (!r?.頭.description) { 記録.要確認.push(`手順書 ${n}: 説明が読めず、写していません`); continue; }
    const 場所 = 相対 ? 斜(path.relative(相対, f)) : 斜(f);
    const 説明 = [...r.頭.description].slice(0, 1024).join("");
    const md = `---\nname: ${文字(r.頭.name || n)}\ndescription: ${文字(説明)}\n---\n\n<!-- ${印} -->\n`
      + `最初に ${相対 ? "このワークスペースの一番上から見た " : ""}\`${場所}\` を最後まで読み、その手順どおりに進める。\n`
      + `その中に出てくる相対の場所は、\`${場所.replace(/\/SKILL\.md$/, "/")}\` を基準にする（ワークスペースの一番上からと書かれているものは除く）。\n読めなかったときは、内容を想像で補わずに「手順書が読めない」と伝える。\n\n${読み替え}\n`;
    if (書く(path.join(out, n, "SKILL.md"), md)) 記録.手順書.push(n);
  }
}

if (!opt["only-work"]) 全体を写す();
if (仕事) {
  社員を写す(path.join(仕事, ".claude/agents"), path.join(仕事, ".codex/agents"));
  手順書を写す(path.join(仕事, ".claude/skills"), path.join(仕事, ".agents/skills"), 仕事);
  if (opt["only-work"] && ある(path.join(仕事, "CLAUDE.md")))
    if (書く(path.join(仕事, "AGENTS.md"), `<!-- ${印} -->\n# AGENTS.md｜Codexが最初に読む案内\n\n運用ルールの正本は \`CLAUDE.md\` です。**何をするよりも先に \`CLAUDE.md\` を最後まで読み、そこに書かれた読み込み順と決まりを守ってください。**\nルールを直すときは \`CLAUDE.md\` だけを直します。このファイルにルールを書き足しません。\n\n${読み替え}\n`))
      記録.設定.push("運用ルール（CLAUDE.md）をCodexが最初に読む案内（AGENTS.md）");
}

function 全体を写す() {
  社員を写す(path.join(元, "agents"), path.join(先, "agents"));
  手順書を写す(path.join(元, "skills"), path.join(家, ".agents/skills"), null);

  // 全体の指示
  const 全体指示 = path.join(元, "CLAUDE.md");
  const 記憶 = 仕事 && path.join(元, "projects", 仕事.replace(/[^A-Za-z0-9]/g, "-"), "memory", "MEMORY.md");
  const 塊 = [`<!-- ${印}:はじめ -->`, 読み替え];
  if (ある(全体指示)) 塊.push("## 全体の指示（~/.claude/CLAUDE.md の写し）\n" + 読む(全体指示).trim());
  if (記憶 && ある(記憶)) 塊.push(`## これまでの記憶\n仕事フォルダ \`${斜(仕事)}\` で働くときは、最初に \`${斜(記憶)}\` を読む。そこから先は必要なものだけ読む。`);
  // 「読ませないファイル」を設定すると、下の階層から開いたとき上の運用ルールが自動で読まれない（codex 0.180.0で確認）。指示で補う
  if (仕事) 塊.push(`## 仕事フォルダの運用ルール\n\`${斜(仕事)}\` の中で働くときは、何をするよりも先に \`${斜(path.join(仕事, "CLAUDE.md"))}\` と、そこから今いる場所までの各フォルダの CLAUDE.md を上から順に確かめ、まだ読み込まれていないものを最後まで読む。`);
  塊.push(`<!-- ${印}:おわり -->`);
  const ag = path.join(先, "AGENTS.md"), 新 = 塊.join("\n\n");
  let 中 = 新 + "\n";
  if (ある(ag)) {
    const 今 = 読む(ag), a = 今.indexOf(塊[0]), z = 今.indexOf(塊.at(-1));
    中 = a >= 0 && z > a ? 今.slice(0, a) + 新 + 今.slice(z + 塊.at(-1).length) : 今.trimEnd() + "\n\n" + 新 + "\n";
  }
  書く(ag, 中, { 目印必須: false });
  if (ある(path.join(先, "AGENTS.override.md"))) 記録.要確認.push("AGENTS.override.md があるため、全体の指示が読まれません");
  記録.設定.push("全体の指示と、道具の名前の読み替え表");

  let s = {};
  const sf = path.join(元, "settings.json");
  if (ある(sf)) try { s = JSON.parse(読む(sf)); } catch { 記録.要確認.push("settings.json が読めず、安全装置を写していません"); }
  設定を写す(s);
  見張りを写す(s.hooks || {});
}

function 設定を写す(s) {
  const f = path.join(先, "config.toml");
  let 今 = ある(f) ? 読む(f) : "";
  const 頭部 = () => { const i = 今.search(/^\s*\[/m); return i < 0 ? 今 : 今.slice(0, i); };
  const 持つ = k => new RegExp(`^\\s*${k}\\s*=`, "m").test(頭部());
  const 表あり = n => new RegExp(`^\\s*\\[${n.replace(/[.\\[\]"]/g, "\\$&")}\\]`, "m").test(今);
  const 上 = [], 下 = [];
  if (!持つ("project_doc_fallback_filenames")) 上.push('project_doc_fallback_filenames = ["CLAUDE.md"]');
  else if (!/project_doc_fallback_filenames[^\n]*CLAUDE\.md/.test(今)) 記録.要確認.push("config.toml の project_doc_fallback_filenames に CLAUDE.md を足す必要があります");
  if (!持つ("project_doc_max_bytes")) 上.push("project_doc_max_bytes = 262144"); // 初期値の32KBでは、長い運用ルールが途中で切れる
  記録.設定.push("運用ルール（CLAUDE.md）を同じファイルのまま読む設定");

  const 禁 = [];
  for (const r of s.permissions?.deny || []) {
    const m = r.match(/^Read\((.*)\)$/);
    if (m) 禁.push(斜(m[1])); else 記録.写せない.push(`禁止の決まり「${r}」`);
  }
  if (禁.length) {
    if (表あり("permissions.keiei-sanbo")) 記録.設定.push("鍵のファイルを読ませない設定（前に入れたもの）");
    else if (持つ("sandbox_mode") || 持つ("default_permissions") || 表あり("sandbox_workspace_write"))
      記録.要確認.push("Codex側に別の権限設定が元からあるため、「読ませないファイル」の設定を足していません");
    else {
      const 絶 = [], 相 = [];
      for (const p of new Set(禁)) {
        const q = p.replace(/^\/\//, "/");
        if (/^(~\/|\/|[A-Za-z]:\/)/.test(q)) 絶.push(q.replace(/\/\*\*$/, "")); else 相.push(q.replace(/^\.\//, ""));
      }
      上.push('default_permissions = "keiei-sanbo"');
      下.push(`[permissions.keiei-sanbo]\ndescription = "仕事フォルダだけ書ける。鍵のファイルは読めない"\nextends = ":workspace"`,
        `[permissions.keiei-sanbo.filesystem]\nglob_scan_max_depth = 8\n` + 絶.map(p => `${文字(p)} = "deny"`).join("\n"),
        `[permissions.keiei-sanbo.filesystem.":workspace_roots"]\n` + 相.map(p => `${文字(p)} = "deny"`).join("\n"));
      記録.設定.push(`鍵のファイルを読ませない設定（${禁.length}件）`);
    }
  }

  // 「毎回たずねる」決まり
  const 規則 = [];
  for (const r of s.permissions?.ask || []) {
    const m = r.match(/^Bash\((.*?):?\s?\*?\)$/);
    if (m && /^[\w ./-]+$/.test(m[1])) 規則.push(`prefix_rule(pattern = ${JSON.stringify(m[1].trim().split(/\s+/))}, decision = "prompt")`);
    else 記録.写せない.push(`毎回たずねる決まり「${r}」`);
  }
  if (規則.length && 書く(path.join(先, "rules", "keiei-sanbo.rules"), `# ${印}\n${規則.join("\n")}\n`)) 記録.設定.push(`外へ出る操作の前にたずねる決まり（${規則.length}件）`);

  // 外部接続
  let mcp = {};
  const cj = path.join(家, ".claude.json");
  if (ある(cj)) try {
    const j = JSON.parse(読む(cj));
    const p = 仕事 && Object.entries(j.projects || {}).find(([k]) => path.resolve(k) === 仕事)?.[1];
    mcp = { ...j.mcpServers, ...p?.mcpServers };
  } catch { 記録.要確認.push("外部接続の一覧が読めませんでした"); }
  if (仕事 && ある(path.join(仕事, ".mcp.json"))) try { mcp = { ...mcp, ...JSON.parse(読む(path.join(仕事, ".mcp.json"))).mcpServers }; } catch { 記録.要確認.push(".mcp.json が読めませんでした"); }
  const 接続 = [];
  for (const [n, c] of Object.entries(mcp)) {
    if (!/^[\w-]+$/.test(n)) { 記録.要確認.push(`外部接続「${n}」は名前に使えない文字があり、写していません`); continue; }
    if (表あり(`mcp_servers.${n}`)) continue;
    const 疑 = [...(c.args || []), c.url || ""].some(a => /(key|token|secret|password|auth)[\w-]*[=:]|Bearer |sk-|\/\/[^/\s]*@/i.test(a)) || (c.args || []).some(a => /^--?[\w-]*(key|token|secret|password)/i.test(a));
    if (疑 || c.headers || c.headersHelper) { 記録.要確認.push(`外部接続「${n}」は鍵が必要なので、Codexでつなぎ直してください`); continue; }
    const 行 = [`[mcp_servers.${n}]`];
    if (c.url) { if (c.type === "sse") { 記録.写せない.push(`外部接続「${n}」（古い方式）`); continue; } 行.push(`url = ${文字(c.url)}`); 記録.要確認.push(`外部接続「${n}」は、Codexでログインし直しが必要かもしれません`); }
    else if (c.command) {
      行.push(`command = ${文字(c.command)}`); if (c.args?.length) 行.push(`args = [${c.args.map(文字).join(", ")}]`);
      const k = Object.keys(c.env || {}); // 値は写さず、名前だけを渡す
      if (k.length) { 行.push(`env_vars = [${k.map(文字).join(", ")}]`); 記録.要確認.push(`外部接続「${n}」は、パソコンの環境変数 ${k.join("・")} の用意が必要です`); }
    } else continue;
    下.push(行.join("\n")); 接続.push(n);
  }
  if (接続.length) 記録.設定.push(`外部接続 ${接続.length}件（${接続.join("・")}）`);

  if (!上.length && !下.length) return;
  const 新 = [上.length && `# ${印}\n${上.join("\n")}`, 今.trim(), 下.length && `# ${印}\n${下.join("\n\n")}`].filter(Boolean).join("\n\n") + "\n";
  書く(f, 新, { 目印必須: false });
}

// Codexは「本人に確認」の答えを扱えず、そのまま実行してしまう。間に1枚はさみ、「確認」を「止める」に変える
function 見張りを写す(h) {
  const 対応 = ["PreToolUse", "SessionStart", "SessionEnd", "UserPromptSubmit", "Stop", "PostToolUse"];
  const 表 = {}, out = {};
  for (const [ev, 群] of Object.entries(h)) {
    if (!対応.includes(ev)) { 記録.写せない.push(`自動の動き「${ev}」`); continue; }
    群.forEach((g, i) => (g.hooks || []).forEach((x, j) => {
      if (x.type !== "command") { 記録.写せない.push(`自動の動き「${ev}」（${x.type}）`); return; }
      const id = `${ev}-${i + 1}-${j + 1}`;
      表[id] = { command: x.command, event: ev, timeout: x.timeout || 60 };
      const y = { type: "command", command: `node "${斜(path.join(先, "hikkoshi", "hook.mjs"))}" ${id}`, timeout: ev === "SessionEnd" ? 3 : x.timeout || 60 };
      if (x.statusMessage) y.statusMessage = x.statusMessage;
      (out[ev] ||= []).push(g.matcher && g.matcher !== "*" ? { matcher: `^(${g.matcher})$`, hooks: [y] } : { hooks: [y] });
    }));
  }
  if (!Object.keys(表).length) return;
  if (!書く(path.join(先, "hooks.json"), JSON.stringify({ description: 印, hooks: out }, null, 2) + "\n")) return;
  書く(path.join(先, "hikkoshi", "hooks-map.json"), JSON.stringify({ 印, 表 }, null, 2) + "\n");
  書く(path.join(先, "hikkoshi", "hook.mjs"), 読む(new URL("./見張りの橋渡し.mjs", import.meta.url)));
  記録.設定.push(`見張り役と自動の動き ${Object.keys(表).length}件`);
  記録.要確認.push("見張り役は、Codexを開いて /hooks で中身を見て「信頼する」を選ぶまで動きません");
}

if (ある(path.join(元, "plugins")) && !opt["only-work"]) 記録.写せない.push("Claude Codeに足したプラグイン（追加機能）。Codex側で同じものを探して入れます");
console.log(opt.write ? "【写しました】" : "【下見】まだ何も書いていません");
console.log(`AI社員 ${記録.社員.length}名: ${記録.社員.join(", ") || "なし"}`);
console.log(`手順書 ${記録.手順書.length}本: ${記録.手順書.join(", ") || "なし"}`);
for (const k of ["設定", "要確認", "写せない"]) if (記録[k].length) console.log(`${k}:\n- ${[...new Set(記録[k])].join("\n- ")}`);
