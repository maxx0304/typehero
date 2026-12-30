/* 把海岸裝備圖示（icon36 資料夾、shore_c_vest.mjs）算成格子，寫進 art/hd/gear-coast.js；遊戲只讀輸出檔，不載工具。
   改了任何一張圖就重跑：node tools/art/gear/build.mjs */
import { writeFileSync } from 'node:fs';
const KEYS = ['tide_crossbow', 'tide_bow', 'tide_dagger', 'shore_c_hat', 'shore_c_gloves', 'shore_c_boots', 'turtle_c_hat', 'turtle_c_vest', 'turtle_c_gloves', 'turtle_c_boots'];
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const out = {}, N = 36;
for (const k of KEYS) {
  const cells = (await import(`./icon36/${k}.mjs`)).grid(), pal = {}, of = {};
  const rows = Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => {
    const c = cells[y * N + x]; if (!c) return '.';
    if (!of[c]) { of[c] = CH[Object.keys(of).length]; if (!of[c]) throw new Error(`${k} 顏色太多`); pal[of[c]] = c; }
    return of[c];
  }).join(''));
  out[k] = { pal, rows };
}
const v = await import('./shore_c_vest.mjs'); out.shore_c_vest = { pal: v.pal, rows: v.rows };
const one = ([k, { pal, rows }]) => `  ${k}: {\n    pal: ${JSON.stringify(pal).replace(/"/g, "'")},\n    rows: [\n${rows.map(r => `      '${r}'`).join(',\n')}\n    ]\n  }`;
writeFileSync('art/hd/gear-coast.js', `// 珊瑚海岸 11 件裝備圖示。由 tools/art/gear/build.mjs 產生，不要手改。一個字＝一格，'.' 透明。\nexport const GEAR_COAST = {\n${Object.entries(out).map(one).join(',\n')}\n};\n`);
console.log(Object.entries(out).map(([k, o]) => `${k} ${o.rows[0].length}×${o.rows.length} ${Object.keys(o.pal).length} 色`).join('\n'));
