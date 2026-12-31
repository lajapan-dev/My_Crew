// claude-code-kara-utsushita
// Claude Code用の見張り役を、Codexから呼ぶための橋渡し。うつす.mjs が ~/.codex/hikkoshi/ に置く。
import fs from "node:fs";
import { spawn, spawnSync } from "node:child_process";
const { 表 } = JSON.parse(fs.readFileSync(new URL("./hooks-map.json", import.meta.url), "utf8"));
const h = 表[process.argv[2]];
if (!h) process.exit(0);
const 入力 = fs.readFileSync(0);
if (h.event === "SessionEnd") {
  // Codexは終了時に3秒しか待たない。長い作業（自動の控え取り）は切り離して続ける
  const c = spawn(h.command, { shell: true, detached: true, stdio: ["pipe", "ignore", "ignore"], windowsHide: true });
  c.on("error", () => process.exit(0));
  c.stdin.on("error", () => {});
  c.stdin.end(入力, () => { c.unref(); process.exit(0); });
} else {
  const r = spawnSync(h.command, { shell: true, input: 入力, encoding: "utf8", timeout: h.timeout * 1000, windowsHide: true });
  let 出 = r.stdout || "";
  if (h.event === "PreToolUse") {
    let j; try { j = JSON.parse(出); } catch {}
    const o = j?.hookSpecificOutput;
    if (o?.permissionDecision === "ask") {
      出 = JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny",
        permissionDecisionReason: (o.permissionDecisionReason || "") + "。Codexでは確認の代わりに止めています。別の方法で回り込まず、何をしようとしたかを本人に伝えて、本人に実行してもらってください" } });
    } else if (o?.permissionDecision === "allow" && !o.updatedInput) 出 = "";
    else if (r.status !== 0 && r.status !== 2) 出 = JSON.stringify({ systemMessage: "見張り役が動いていません。設定を確かめてください" });
  }
  if (r.stderr) process.stderr.write(r.stderr);
  process.stdout.write(出);
  process.exitCode = r.status === 2 ? 2 : 0;
}
