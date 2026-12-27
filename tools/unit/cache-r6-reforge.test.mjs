/* 為什麼有這個檔（快取規則 R6）：Pages 的快取讓瀏覽器可能拿到「舊的舊檔＋新的新檔」。新檔若 import 舊檔這一版才新增的名稱，
   整個模組圖載不起來，頁面直接開不了。這裡把線上版（3.18.43，重新打磨之前）的 affix-roll.js、flags.js 換進現在的程式裡，
   鐵匠鋪相關的檔都要載得起來，而且旗標當成關的。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RELEASED = '5f1a151';
const show = f => { try { return execFileSync('git', ['show', `${RELEASED}:${f}`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };

test('舊的 affix-roll.js、flags.js 配新的鐵匠鋪檔案仍可載入，重新打磨當成關', { skip: show('config/flags.js') === null && '這份 repo 沒有那個舊版的歷史' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'r6-'));
  try {
    for (const d of ['config', 'core', 'data', 'svc', 'art', 'screens']) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    for (const f of readdirSync(ROOT)) if (f.endsWith('.js')) cpSync(join(ROOT, f), join(dir, f));   // 根目錄的舊檔名轉接檔
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    for (const f of ['core/gear/affix-roll.js', 'config/flags.js']) writeFileSync(join(dir, f), show(f));
    const load = f => import(pathToFileURL(join(dir, f)).href);
    for (const f of ['screens/forge.js', 'screens/salvage.js', 'screens/reforge.js', 'core/gear/salvage.js']) await load(f);
    assert.equal((await load('core/gear/reforge.js')).reforgeOn(), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
