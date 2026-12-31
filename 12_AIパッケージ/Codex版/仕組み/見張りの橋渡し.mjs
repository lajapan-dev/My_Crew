// claude-code-kara-utsushita
// Claude Code用の見張り役を、Codexから呼ぶための橋渡し。うつす.mjs が ~/.codex/hikkoshi/ に置く。
import fs from "node:fs";
import { spawn, spawnSync } from "node:child_process";
const { 表 } = JSON.parse(fs.readFileSync(new URL("./hooks-map.json", import.meta.url), "utf8"));
const h = 表[process.argv[2]];
if (!h) process.exit(0);
const 入力 = fs.readFileSync(0);
const 窓 = process.platform === "win32";
// WindowsのPythonは日本語を別の文字の並びで読み書きし、判定が読めなくなる。そろえておく
const env = { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" };
const 命令 = 窓 ? h.command.replace(/(^|")\/([a-zA-Z])\//g, "$1$2:/") : h.command; // /c/Users → c:/Users
const 止める = 理由 => JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: 理由 } });
// 元の見張り役はMac・Linuxの命令だけを見る。CodexはWindowsではPowerShellを使うので、同じ意味の命令をここで見る
const 窓の危険 = [
  [/\b(Remove-Item|ri|rm|rmdir|rd|del|erase)\b(?=[^|;&\n]*\s-r(e(c(u(r(s(e)?)?)?)?)?)?\b)(?=[^|;&\n]*\s-fo?r?c?e?\b)/i, "まとめて強制的に消す操作は、元に戻せません"],
  [/\b(rd|rmdir|del|erase)\b[^|;&\n]*\s\/s\b/i, "フォルダごと消す操作は、元に戻せません"],
  [/\b(Format-Volume|Clear-Disk|Initialize-Disk|diskpart)\b/i, "ディスクの初期化は行いません"],
  [/\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^;\n]*\|\s*(iex|Invoke-Expression)\b/i, "中身を見ていないプログラムを、そのまま動かすことになります"],
];
if (h.event === "SessionEnd") {
  // Codexは終了時に3秒しか待たない。長い作業（自動の控え取り）は切り離して続ける
  const c = spawn(命令, { shell: true, env, detached: true, stdio: ["pipe", "ignore", "ignore"], windowsHide: true });
  c.on("error", () => process.exit(0));
  c.stdin.on("error", () => {});
  c.stdin.end(入力, () => { c.unref(); process.exit(0); });
} else {
  if (h.event === "PreToolUse") {
    let 文 = ""; try { 文 = String(JSON.parse(入力).tool_input?.command ?? ""); } catch {}
    const 危 = 窓の危険.find(([型]) => 型.test(文));
    if (危) { process.stdout.write(止める(`【コマンド検査】${危[1]}。消す対象などを示して、本人に実行してもらってください`)); process.exit(0); }
  }
  const r = spawnSync(命令, { shell: true, env, input: 入力, encoding: "utf8", timeout: h.timeout * 1000, windowsHide: true });
  let 出 = r.stdout || "";
  if (h.event === "PreToolUse") {
    let j; try { j = JSON.parse(出); } catch {}
    const o = j?.hookSpecificOutput;
    if (o?.permissionDecision === "ask") {
      出 = 止める((o.permissionDecisionReason || "") + "。Codexでは確認の代わりに止めています。別の方法で回り込まず、何をしようとしたかを本人に伝えて、本人に実行してもらってください");
    } else if (o?.permissionDecision === "allow" && !o.updatedInput) 出 = "";
    else if (r.status !== 0 && r.status !== 2) 出 = JSON.stringify({ systemMessage: "見張り役が動いていません。設定を確かめてください" });
  }
  if (r.stderr) process.stderr.write(r.stderr);
  process.stdout.write(出);
  process.exitCode = r.status === 2 ? 2 : 0;
}
