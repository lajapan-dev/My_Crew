// 使い方: node つくる.mjs 入力.json 出力.html
// 見本の画面をコピーし、入力の数字を差し込んだお客さま版を作る。計算式は画面側の「計算ここから〜ここまで」を読み取って使う。
import fs from "node:fs";
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error("使い方: node つくる.mjs 入力.json 出力.html"); process.exit(1); }
const 見本 = new URL("../AI導入シミュレーション.html", import.meta.url);
if (fs.existsSync(out) && fs.realpathSync(out) === fs.realpathSync(見本)) { console.error("見本は上書きできません"); process.exit(1); }
const html = fs.readFileSync(見本, "utf8");
const d = JSON.parse(fs.readFileSync(inp, "utf8"));
const src = html.match(/\/\*計算ここから[\s\S]*?\/\*計算ここまで\*\//)[0];
const { 計算, 種類表 } = new Function(src + "\nreturn { 計算, 種類表 };")();

const err = [];
for (const k of ["AIを使う人数", "1時間あたりの人件費", "導入費", "研修費", "1人あたり月額利用料", "立ち上げにかかる1人の時間"])
  if (typeof d[k] !== "number" || d[k] < 0) err.push(`「${k}」に0以上の数字がありません`);
if (!d["会社"]) err.push("「会社」がありません（A社などの記号で）");
if (!Array.isArray(d["仕事"]) || !d["仕事"].length) err.push("「仕事」がありません");
else d["仕事"].forEach((t, i) => {
  const n = t["名前"] || `${i + 1}番目`;
  if (!(t["種類"] in 種類表)) err.push(`${n}: 種類「${t["種類"]}」は使えません（${Object.keys(種類表).join("／")}）`);
  for (const k of ["人数", "月の時間"]) if (typeof t[k] !== "number" || t[k] < 0) err.push(`${n}: 「${k}」に0以上の数字がありません`);
  if (t["減る割合"] != null && !(typeof t["減る割合"] === "number" && t["減る割合"] >= 0 && t["減る割合"] <= 90)) err.push(`${n}: 「減る割合」は0〜90の数字です`);
  if (!["直せばすむ", "困る"].includes(t["間違えたとき"])) err.push(`${n}: 「間違えたとき」は「直せばすむ」か「困る」です`);
  if (!["別の仕事に回す", "残業・外注が減る"].includes(t["空いた時間"])) err.push(`${n}: 「空いた時間」は「別の仕事に回す」か「残業・外注が減る」です`);
});
if (err.length) { console.error("入力を直してください:\n- " + err.join("\n- ")); process.exit(1); }

const json = JSON.stringify(d, null, 1).replace(/</g, "\\u003c");
fs.writeFileSync(out, html.replace(/(<script id="data" type="application\/json">)[\s\S]*?(<\/script>)/, (_, a, b) => a + "\n" + json + "\n" + b));
const r = 計算(d), y = n => Math.round(n).toLocaleString("ja-JP") + "円", m = k => k == null ? "3年以内には取れない" : k + "か月目";
console.log(`判定: ${r.判定}／点検: ${r.点検}（使う人の仕事時間の${r.割合.toFixed(1)}%）`);
console.log(`始めるときの費用: ${y(r.初期)}（うち社内の手間 ${y(r.社内手間)}）／毎月の利用料: ${y(r.月額)}`);
for (const s of r.見立て) console.log(`${s.名}: 月${s.時間.toFixed(1)}時間／価値 ${y(s.効果)}（支払いが減る分 ${y(s.現金)}）／1年後 ${y(s.一年)}／元が取れる ${m(s.回収月)}／支払い減だけなら ${m(s.現金回収月)}`);
console.log("始める順番: " + r.順.slice(0, 3).map(t => `${t["名前"]}（${t.係}）`).join(" → "));
console.log("保存: " + out);
