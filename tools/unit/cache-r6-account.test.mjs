/* 為什麼有這個檔（快取規則 R6）：教師頁的學生分頁、設定分頁會 import teacher/acct.js。瀏覽器可能還留著線上版（3.18.43，
   學生密碼之前）的 svc/paths.js、svc/fb.js、config/flags.js：分頁要照樣載得起來；旗標開著但舊檔沒有要用的名稱時，當成沒開。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { register } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./_sdk-stub-loader.mjs', import.meta.url);
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RELEASED = '5f1a151';
const show = f => { try { return execFileSync('git', ['show', `${RELEASED}:${f}`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };
const skip = show('svc/paths.js') === null && '這份 repo 沒有那個舊版的歷史';
const TABS = ['teacher/acct.js', 'teacher/tab-students.js', 'teacher/tab-settings.js'];

async function withOld(files, patchFlags, run) {
  const dir = mkdtempSync(join(tmpdir(), 'r6a-'));
  const window = globalThis.window, location = globalThis.location;
  try {
    for (const d of ['config', 'core', 'data', 'svc', 'art', 'screens', 'teacher', 'app', 'oldworld']) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    for (const f of readdirSync(ROOT)) if (f.endsWith('.js')) cpSync(join(ROOT, f), join(dir, f));
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    for (const f of files) writeFileSync(join(dir, f), show(f));
    if (patchFlags) writeFileSync(join(dir, 'config/flags.js'), patchFlags);
    globalThis.location = { hostname: 'localhost', search: '' };
    globalThis.window = { __NW_ACCOUNT__: true, location: globalThis.location };
    await run(f => import(pathToFileURL(join(dir, f)).href));
  } finally { globalThis.window = window; globalThis.location = location; rmSync(dir, { recursive: true, force: true }); }
}

for (const files of [['svc/paths.js'], ['svc/fb.js'], ['config/flags.js'], ['svc/paths.js', 'svc/fb.js', 'config/flags.js']]) {
  test(`舊的 ${files.join('、')}：教師頁的兩個分頁仍可載入，密碼功能當成關`, { skip }, async () => {
    await withOld(files, null, async load => {
      for (const f of TABS) await load(f);
      const acct = await load('teacher/acct.js');
      if (files.includes('svc/paths.js')) assert.equal(acct.acctOn(), false);
      if (files.length === 3) { assert.equal(await acct.acctStudents(), null); await acct.mountAcctSettings(null, [], {}); }
    });
  });
}

test('檔案都是新版時 acctOn 照旗標', { skip }, async () => {
  await withOld([], null, async load => assert.equal((await load('teacher/acct.js')).acctOn(), true));
});
