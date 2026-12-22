/* 公式總表防腐檢查（docs/FORMULAS.md）：只警告、不擋（exit 0）。
   1. FORMULAS.md 裡用反引號寫的檔案路徑（`core/x.js`、`core/x.js`:函式）必須真的存在。
   2. 表格「單元測試」欄寫的測試名（`core-enhance`）要有 tools/unit/<名>.test.mjs。
   3. 關鍵資料檔必須被 FORMULAS.md 引用（改了數值卻沒地方記，就是腐爛的開始）。
   4. ECONOMY.md 與 FORMULAS.md 要互相連結。
   跑法：node tools/architecture/formulas-check.mjs（npm run check 會跑）。想改成會擋：加 --strict。 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const strict = process.argv.includes('--strict');
const warn = [];
const read = p => existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null;

const F = read('docs/FORMULAS.md');
if (F == null) { warn.push('docs/FORMULAS.md 不存在'); }
else {
  const paths = new Set();
  for (const m of F.matchAll(/`((?:docs|tools|data|core|screens|app|svc|config|art|teacher|oldworld)\/[\w./-]+\.(?:md|js|mjs|json|sh))`/g)) paths.add(m[1]);
  for (const p of paths) if (!existsSync(join(root, p))) warn.push(`FORMULAS.md 提到 ${p}，但檔案不存在`);

  for (const line of F.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map(s => s.trim());
    if (cells.length < 7 || cells[0] === '名稱' || /^-+$/.test(cells[0])) continue;
    for (const m of cells[5].matchAll(/`([a-z0-9-]+)`/g))
      if (!existsSync(join(root, 'tools/unit', m[1] + '.test.mjs'))) warn.push(`FORMULAS.md「${cells[0].slice(0, 16)}」單元測試欄 ${m[1]}：找不到 tools/unit/${m[1]}.test.mjs`);
  }

  const must = ['data/hard-tempo.js', 'data/enhance.js', 'data/affixes.js', 'data/difficulty.js', 'data/balance.js', 'data/loot-pity.js',
    'data/ust-drop.js', 'data/gear-def2.js', 'data/starchart.js', 'data/events.js', 'data/loot-balance.js', 'core/gear/loot.js', 'core/combat/affix-fx.js'];
  for (const f of must) if (!F.includes('`' + f)) warn.push(`關鍵檔 ${f} 沒被 FORMULAS.md 引用`);
  if (!/ECONOMY\.md/.test(F)) warn.push('FORMULAS.md 沒連到 ECONOMY.md');
}
const E = read('docs/ECONOMY.md');
if (E != null && !/FORMULAS\.md/.test(E)) warn.push('ECONOMY.md 沒連到 FORMULAS.md');

if (warn.length) {
  console.warn(`（公式總表警告 ${warn.length} 條${strict ? '' : '，不擋'}）\n` + warn.map(w => '  - ' + w).join('\n'));
  if (strict) process.exit(1);
} else console.log('✓ formulas-check：FORMULAS.md 的路徑、測試名、關鍵資料檔引用都在，與 ECONOMY.md 互連');
