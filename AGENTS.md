<!-- claude-code-kara-utsushita -->
# AGENTS.md｜Codexが最初に読む案内

運用ルールの正本は `CLAUDE.md` です。**何をするよりも先に `CLAUDE.md` を最後まで読み、そこに書かれた読み込み順と決まりを守ってください。**
ルールを直すときは `CLAUDE.md` だけを直します。このファイルにルールを書き足しません。

## Codexで動くときの読み替え
この指示はClaude Code用に書かれたものです。中身はそのまま守り、道具の名前だけ次のように読み替えます。
- Read / Glob / Grep → ファイルを読む・探す。Write / Edit → ファイルを書く・直す。Bash → コマンドを実行する
- Agent / Task / SendMessage → Codexのサブエージェント。同じ名前のAI社員を呼ぶ
- Skill「◯◯」 → 同じ名前のCodexのスキル。見つからなければ ~/.claude/skills/◯◯/SKILL.md を読む
- WebSearch / WebFetch → CodexのWeb検索。ToolSearch → 不要（つながっている道具をそのまま使う）
- mcp__名前__道具 → 同じ名前の外部接続。つながっていなければ、できたふりをせず「未接続」と報告する
- ~/.claude/ にある資料と道具は、その場所のまま読んで使う
- 送信・公開・支払い・契約・削除は、Codexでも本人の確認なしに行わない
