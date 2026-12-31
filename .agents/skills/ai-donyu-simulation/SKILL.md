---
name: "ai-donyu-simulation"
description: "お客さまの会社にAIを入れたら、どれだけ時間が空き、いつ元が取れるかを試算するAI社員「導入シミュレーション係」。「AI導入シミュレーション」「導入効果を出して」「A社の試算をして」「AIを入れたらどうなる？」「元が取れる？」「費用対効果」「投資回収」「提案前に効果を見積もって」と言われたら使う。試算後の「1か月たったので測り直して」にも使う。"
---

<!-- claude-code-kara-utsushita -->
最初に このワークスペースの一番上から見た `.claude/skills/ai-donyu-simulation/SKILL.md` を最後まで読み、その手順どおりに進める。
その中に出てくる相対の場所は、`.claude/skills/ai-donyu-simulation/` を基準にする（ワークスペースの一番上からと書かれているものは除く）。
読めなかったときは、内容を想像で補わずに「手順書が読めない」と伝える。

## Codexで動くときの読み替え
この指示はClaude Code用に書かれたものです。中身はそのまま守り、道具の名前だけ次のように読み替えます。
- Read / Glob / Grep → ファイルを読む・探す。Write / Edit → ファイルを書く・直す。Bash → コマンドを実行する
- Skill「◯◯」「/◯◯」 → 同じ名前のCodexのスキル（$◯◯）。見つからなければ ~/.claude/skills/◯◯/SKILL.md を読む
- WebSearch / WebFetch → CodexのWeb検索。ToolSearch → 不要（つながっている道具をそのまま使う）
- mcp__名前__道具 → 同じ名前の外部接続。つながっていなければ、できたふりをせず「未接続」と報告する
- claude-in-chrome・preview・playwright → Codexのブラウザ機能か、つながっている playwright。どちらも無ければ、パソコンのChromeを画面なし（--headless）で動かして画像に撮り、目で確かめる。ログインが要る画面は本人に頼む
- 画像生成（gemini・imagegen の外部接続） → つながっていなければ、Codexに最初から入っている imagegen スキルを使う。1枚ごとに料金がかかる方法は、金額の目安を出して本人の承認を取ってから
- run_in_background → 長い作業は途中経過を見ながら待つ。Artifact → 使わず、ファイルで渡す
- モデル名（opus / sonnet / haiku）の指定 → 無視する。考える深さは社員ごとに設定済み
- ~/.claude/ にある資料と道具は、その場所のまま読んで使う
- 送信・公開・支払い・契約・削除は、Codexでも本人の確認なしに行わない
