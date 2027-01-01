import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = f => readFileSync(new URL('../../screens/' + f, import.meta.url), 'utf8');
/* 畫面更新本身由 tools/browser-test/fix1-hard-show.test.js 驗；這裡只守住兩端的掛勾 */
test('委託板的「你的戰力」在每次換裝備後（afterGear）重寫', () => {
  assert.match(src('board.js'), /data-my-power/);
  assert.match(src('workshop.js'), /function afterGear\(\)[\s\S]{0,400}data-my-power[\s\S]{0,80}gearPower\(X\.nw\)/);
  assert.match(src('bag-best.js'), /X\.afterGear\(\)/);
  assert.match(src('bag.js'), /const wear = [^\n]*X\.afterGear\(\)/);
});
