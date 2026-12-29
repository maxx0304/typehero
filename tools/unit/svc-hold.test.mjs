import test from 'node:test';
import assert from 'node:assert/strict';
import { hold, stopIfSwitched } from '../../svc/hold.js';

const fake = () => { const X = { ME: { docId: 'A' }, gen: 1 }; X.save = { loadNo: () => X.gen }; return X; };

test('同一位、沒有重新載入：照做', () => {
  const X = fake(), still = hold(X);
  assert.equal(still(), true);
  assert.doesNotThrow(() => stopIfSwitched(still));
});
test('回到登入畫面（座號清空）或換成別人：中止', () => {
  const X = fake(), still = hold(X);
  X.ME.docId = ''; assert.equal(still(), false);
  X.ME.docId = 'B'; X.gen++; assert.equal(still(), false);
});
test('A→B→A：座號一樣但載入過了，也算換過', () => {
  const X = fake(), still = hold(X);
  X.gen += 2; assert.equal(still(), false);
  assert.throws(() => stopIfSwitched(still), { code: 'switched' });
});
test('快取裡的舊版存檔層沒有 loadNo：只比座號，不壞掉', () => {
  const X = fake(); X.save = {};
  const still = hold(X);
  assert.equal(still(), true);
  X.ME.docId = 'B'; assert.equal(still(), false);
});
