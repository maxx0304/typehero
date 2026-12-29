/* 把 tools/art/mon/<怪物>.mjs 算成格子，寫進 art/hd/mon/<怪物>.js（遊戲只讀輸出檔，不載工具）。
   用法：node tools/art/mon/build.mjs <怪物> */
import { writeFileSync, mkdirSync } from 'node:fs';
const name = process.argv[2]; if (!name) { console.error('用法：node tools/art/mon/build.mjs <怪物>'); process.exit(1); }
const m = await import(`./${name}.mjs`), rows = m.draw().toRows(), used = new Set(rows.join('').replace(/\./g, ''));
const miss = [...used].filter(c => !m.pal[c]); if (miss.length) { console.error('色盤缺這些字：', miss.join(' ')); process.exit(1); }
const pal = Object.entries(m.pal).filter(([c]) => used.has(c)).map(([c, v]) => `${/\d/.test(c) ? `'${c}'` : c}: '${v}'`).join(', ');
mkdirSync('art/hd/mon', { recursive: true });
writeFileSync(`art/hd/mon/${name}.js`, `// 由 tools/art/mon/${name}.mjs 產生，不要手改。一個字＝一格，'.' 透明。\nexport const ${name} = {\n  pal: { ${pal} },\n  rows: [\n${rows.map(r => `    '${r}'`).join(',\n')}\n  ]\n};\n`);
console.log(`art/hd/mon/${name}.js  ${rows[0].length}×${rows.length}  ${used.size} 色`);
