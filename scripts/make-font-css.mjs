// ロゴ用フォント（Dela Gothic One, OFL）のうち、実際に使う文字を含むファイルだけを
// 読み込む CSS を src/fonts.css に書き出す。全部読み込むと CSS だけで 160KB になるため。
// ロゴ用フォントで表示する文字を増やしたら、TEXT に足して `npm run font` を実行する。
import { readFileSync, writeFileSync } from 'node:fs';

const TEXT =
  '星狩りゲーム★☆' +
  'スタート記録・設定閉じるもう一度画面へ得点自己ベスト更新一時停止再開ホーム戻' +
  '普通上下加速モード高鬼色種類速さ' +
  '0123456789,.:/!！ ' +
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

const PKG = '@fontsource/dela-gothic-one';
const css = readFileSync(`node_modules/${PKG}/index.css`, 'utf8');
const codes = [...new Set([...TEXT].map((c) => c.codePointAt(0)))];

function covers(range, code) {
  return range.split(',').some((part) => {
    const r = part.trim().replace(/^U\+/i, '');
    if (r.includes('-')) {
      const [a, b] = r.split('-').map((h) => parseInt(h, 16));
      return code >= a && code <= b;
    }
    if (r.includes('?')) {
      const a = parseInt(r.replace(/\?/g, '0'), 16);
      const b = parseInt(r.replace(/\?/g, 'f'), 16);
      return code >= a && code <= b;
    }
    return code === parseInt(r, 16);
  });
}

const blocks = css.match(/@font-face\s*{[^}]*}/g) ?? [];
const kept = blocks.filter((b) => {
  const m = b.match(/unicode-range:\s*([^;]+);/);
  return m && codes.some((c) => covers(m[1], c));
});
const missing = codes.filter((c) =>
  !kept.some((b) => covers(b.match(/unicode-range:\s*([^;]+);/)[1], c)),
);

const out =
  '/* scripts/make-font-css.mjs が自動で作るファイル。手で書き換えない */\n' +
  kept.map((b) => b.replace(/url\(\.\/files\//g, `url(${PKG}/files/`)).join('\n') + '\n';
writeFileSync('src/fonts.css', out);
console.log(`${blocks.length} 個中 ${kept.length} 個のファイルを使用`);
if (missing.length) console.log('フォントに無い文字:', String.fromCodePoint(...missing));
