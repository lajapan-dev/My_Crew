// 使い方: node つくる.mjs 入力.json 出力.html ／ node つくる.mjs --種類（使える仕事の種類）／ node つくる.mjs --確認 [社員の定義のフォルダ]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const 名簿場所 = new URL("../名簿.json", import.meta.url), 見本 = new URL("../編成シミュレーション.html", import.meta.url);
const 止める = m => { console.error(m); process.exit(1); };
if (!fs.existsSync(名簿場所)) 止める("名簿.json がありません。README の「名簿の置き方」を見てください");
const N = JSON.parse(fs.readFileSync(名簿場所, "utf8")), 番号 = new Set(N["社員"].map(s => s["番号"]));
const 迷子 = [...N["共通"], ...Object.values(N["パッケージ"] || {}).flat(), ...N["社員"].map(s => s["一緒に入れる"]).filter(Boolean)].filter(k => !番号.has(k));
if (迷子.length) 止める("名簿の中で、いない社員を指しています: " + [...new Set(迷子)].join(", "));
const 種類 = [...new Set(N["社員"].flatMap(s => s["主"]))], [a, out] = process.argv.slice(2);
if (a === "--種類") { console.log(種類.join("\n")); process.exit(); }
if (a === "--確認") {
  const dir = out || path.join(os.homedir(), ".claude/agents");
  if (!fs.existsSync(dir)) 止める("社員の定義が見つかりません: " + dir);
  const 実 = fs.readdirSync(dir).filter(f => f.endsWith(".md")).map(f => fs.readFileSync(path.join(dir, f), "utf8").match(/^name:\s*["']?([\w-]+)/m)?.[1]).filter(Boolean);
  console.log(`名簿 ${番号.size}名／パソコン ${実.length}名`);
  console.log("名簿にない社員: " + (実.filter(k => !番号.has(k)).join(", ") || "なし"));
  console.log("パソコンにいない社員: " + ([...番号].filter(k => !実.includes(k)).join(", ") || "なし"));
  process.exit();
}
if (!a || !out) 止める("使い方: node つくる.mjs 入力.json 出力.html");
if (fs.existsSync(out) && fs.realpathSync(out) === fs.realpathSync(見本)) 止める("ひな形は上書きできません");
const html = fs.readFileSync(見本, "utf8"), d = JSON.parse(fs.readFileSync(a, "utf8"));
const { 編成, 重み } = new Function(html.match(/\/\*選び方ここから[\s\S]*?\/\*選び方ここまで\*\//)[0] + "\nreturn { 編成, 重み };")();
const err = [];
if (!d["会社"]) err.push("「会社」がありません（A社などの記号で）");
if (!Array.isArray(d["やりたいこと"]) || !d["やりたいこと"].length) err.push("「やりたいこと」がありません");
else d["やりたいこと"].forEach((w, i) => {
  const n = w["名前"] || `${i + 1}番目`;
  if (!w["名前"]) err.push(`${n}: 名前がありません`);
  if (!(w["強さ"] in 重み)) err.push(`${n}: 「強さ」は ${Object.keys(重み).join("／")} のどれかです`);
  if (w["種類"] !== "該当なし" && !種類.includes(w["種類"])) err.push(`${n}: 種類「${w["種類"]}」は名簿にありません（--種類 で一覧。なければ「該当なし」）`);
});
if (err.length) 止める("入力を直してください:\n- " + err.join("\n- "));
const 入れる = (h, id, x) => h.replace(new RegExp(`(<script id="${id}" type="application/json">)[\\s\\S]*?(</script>)`), (_, p, q) => p + JSON.stringify(x).replace(/</g, "\\u003c") + q);
fs.writeFileSync(out, 入れる(入れる(html, "data", d), "roster", N));
const r = 編成(d, N), 列 = f => r.全員.filter(f).map(s => `${s["名"]}（${s["役割"]}）`).join("、") || "なし";
console.log(`判定: ${r.判定}／全部で${r.全員.length}名`);
console.log("最初の1か月: " + 列(s => s.最初 && !s.土台) + "\n慣れてから: " + 列(s => !s.最初 && !s.土台) + "\n土台: " + 列(s => s.土台));
for (const p of r.比べ.filter(p => p.点).slice(0, 3)) console.log(`${p.名} ${Math.round(p.率 * 100)}%: 足りない=${p.漏.join("、") || "なし"}／足す=${p.足す人.join("、") || "なし"}／出番なし=${p.余る人.join("、") || "なし"}`);
console.log("担当がいない: " + (r.いない.join("、") || "なし") + "\n保存: " + out);
