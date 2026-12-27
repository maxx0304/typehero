/* 學生密碼的純規則（core/account/rules.js）。固定輸入輸出鎖住 v:1：改了正規化或導出，舊帳號的三個答案就再也對不上。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, CODE_CHARS, newCode, newHandle, normCode, normPw, checkPw, normAnswer, checkQa, sortQa, recoveryPassword, afterFail, lockLeft } from '../../core/account/rules.js';

test('密碼：6～20 個英數，全形與大寫當成一樣', () => {
  assert.equal(normPw('ＡｂＣ１２３'), 'abc123');
  const ok = p => checkPw(p, '五年級4班', '5');
  assert.equal(ok('cat2468'), '');
  assert.equal(ok('ＣＡＴ２４６８'), '');
  assert.match(ok('abc12'), /6 個以上/);
  assert.match(ok('a'.repeat(5) + 'b'.repeat(16)), /最多 20/);
  assert.match(ok('貓咪abc123'), /只能用英文和數字/);
  assert.match(ok('abc 123'), /只能用英文和數字/);
  assert.match(ok('aaaaaa'), /同一個字/);
  for (const p of ['123456', '654321', 'abcdef', 'ABCDEF']) assert.match(ok(p), /連號/, p);
  assert.match(ok('50405'), /6 個以上/);
  assert.match(ok('5040505'), /班級和座號/);
  assert.match(ok('050405'), /班級和座號/);
  assert.match(ok('password'), /太容易猜/);
  assert.equal(ok('739182'), '');
});

test('答案正規化 v:1', () => {
  assert.equal(normAnswer(' 《哈利波特》 '), '哈利波特');
  assert.equal(normAnswer('ＨＡＲＲＹ　Potter！'), 'harrypotter');
  assert.equal(normAnswer('臺北 １０１'), '台北101');
});

test('提問：3 題、B 組最多 1 題、答案至少 2 字且不重複', () => {
  const q = (ids, a = ['小王子', '星星糖', '阿里山']) => ids.map((id, i) => ({ id, a: a[i] }));
  assert.equal(checkQa(q(['a1', 'a2', 'b1'])), '');
  assert.match(checkQa(q(['a1', 'b1', 'b2'])), /最多選 1 題/);
  assert.match(checkQa(q(['a1', 'a1', 'a2'])), /不一樣的問題/);
  assert.match(checkQa(q(['a1', 'a2', ''])), /不一樣的問題/);
  assert.match(checkQa(q(['a1', 'a2', 'a3'], ['書', '星星', '月亮'])), /至少要 2 個字/);
  assert.match(checkQa(q(['a1', 'a2', 'a3'], ['Abc', 'ａｂｃ', '月亮'])), /不可以一樣/);
  assert.deepEqual(sortQa(q(['b1', 'a2', 'a1'])).map(x => x.id), ['a1', 'a2', 'b1']);
  assert.equal(QUESTIONS.filter(x => x.g === 'A').length, 5);
});

test('復原密碼：固定輸入固定輸出；格式差異不影響、任一題不同就不同', async () => {
  const a = await recoveryPassword(['小王子', 'Star Candy', '臺北'], 'salt0000salt0000');
  assert.match(a, /^[0-9a-f]{40}$/);
  assert.equal(a, '7e94e7db0a481662d7fc432d69cf2fde98b3e02e');   // 這一串變了＝舊帳號的復原全部失效
  assert.equal(await recoveryPassword([' 《小王子》', 'ＳＴＡＲ　candy', '台北'], 'salt0000salt0000'), a);
  assert.notEqual(await recoveryPassword(['小王子', 'starcandy', '高雄'], 'salt0000salt0000'), a);
  assert.notEqual(await recoveryPassword(['小王子', 'starcandy', '台北'], 'salt0000salt0001'), a);
  /* 分隔字元讓「ab｜c」跟「a｜bc」不一樣 */
  assert.notEqual(await recoveryPassword(['ab', 'cd', 'ef'], 's'), await recoveryPassword(['abc', 'd', 'ef'], 's'));
});

test('設定碼與代號', () => {
  assert.equal(CODE_CHARS.length, 31);
  assert.doesNotMatch(CODE_CHARS, /[0O1IL]/);
  for (let i = 0; i < 50; i++) { assert.match(newCode(), new RegExp(`^[${CODE_CHARS}]{6}$`)); assert.match(newHandle(), /^[a-z0-9]{16}$/); }
  assert.equal(normCode(' ａｂ c2 '), 'ABC2');
});

test('打錯倒數：第 3 次 60 秒，之後每 3 次 5 分鐘', () => {
  let st = null; const at = 1000;
  const seq = [];
  for (let i = 0; i < 9; i++) { st = afterFail(st, at); seq.push(st.until ? st.until - at : 0); }
  assert.deepEqual(seq, [0, 0, 60000, 0, 0, 300000, 0, 0, 300000]);
  assert.equal(lockLeft({ until: 5000 }, 1000), 4000);
  assert.equal(lockLeft({ until: 5000 }, 6000), 0);
});
