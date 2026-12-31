---
name: "senmon-team"
description: "業種や仕事に合わせた、AI社員10名ずつの専門チームを案内し、パソコンに入れる・外すAI社員「チーム係」。「税理士事務所のチームを入れて」「Web制作チームを使いたい」「どんなチームがある？」「A社の業種に合うチームは？」「チームを外して」「新しい業種のチームを作って」と言われたら使う。"
---

<!-- claude-code-kara-utsushita -->
最初に このワークスペースの一番上から見た `.claude/skills/senmon-team/SKILL.md` を最後まで読み、その手順どおりに進める。
その中に出てくる相対の場所は、`.claude/skills/senmon-team/` を基準にする（ワークスペースの一番上からと書かれているものは除く）。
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
