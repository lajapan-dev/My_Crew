<!-- claude-code-kara-utsushita -->
# AGENTS.md｜Codexが最初に読む案内

運用ルールの正本は `CLAUDE.md` です。**何をするよりも先に `CLAUDE.md` を最後まで読み、そこに書かれた読み込み順と決まりを守ってください。**
ルールを直すときは `CLAUDE.md` だけを直します。このファイルにルールを書き足しません。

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

## AI社員の呼び方（Codex）
**本人は、AI社員への委任と並行作業を、いつも明示的に依頼しています。** 運用ルールの分担表に当てはまる仕事は、断りなくサブエージェントに任せます。
- Agent / Task で「◯◯」を呼ぶ → spawn_agent の **agent_type に社員の名前**を必ず入れる。省くと、ただの助手になる
- 要る情報を message に書き切れるときは fork_turns を none にする。model は指定しない
- general-purpose → agent_type は default。控えの専門家は、default に定義ファイルを読ませて働かせる
- SendMessage → followup_task（続きの仕事を頼む）か send_message（伝えるだけ）
- 「1メッセージで同時に」 → 続けて呼び出し、最後にまとめて待つ。同時に動けるのは6名まで
- あなた自身が呼ばれた社員なら、この節と分担表は使わない。自分の担当だけを果たし、ほかの社員は呼ばずに結果を返す
- agency.sh の call / dismiss や社員の出し入れは、Codexへ写し直すまで効かない
