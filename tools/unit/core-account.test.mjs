/* 學生密碼的純規則（core/account/rules.js）。固定輸入輸出鎖住 v:1：改了正規化或導出，舊帳號的三個答案就再也對不上。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, classParts, defaultPw, isDefaultPw, newHandle, normPw, checkPw, normAnswer, checkQa, sortQa, recoveryPassword, afterFail, lockLeft } from '../../core/account/rules.js';
import { W } from '../../core/account/words.js';

test('密碼：6～20 個英數，全形與大寫當成一樣', () => {
  assert.equal(normPw('ＡｂＣ１２３'), 'abc123');
  const ok = p => checkPw(p, '五年級4班', '5');
  assert.equal(ok('cat2468'), '');
  assert.equal(ok('ＣＡＴ２４６８'), '');
  assert.match(ok('abc12'), /6 個以上/);
  assert.match(ok('a'.repeat(5) + 'b'.repeat(16)), /最多 20/);
  assert.match(ok('貓咪abc123'), /只能用英文和數字/);
  assert.match(ok('abc 123'), /只能用英文和數字/);
  assert.match(ok('aaaaaa'), /全部一樣/);
  for (const p of ['123456', '654321', 'abcdef', 'ABCDEF']) assert.match(ok(p), /連號/, p);
  assert.match(ok('50405'), /6 個以上/);
  assert.match(ok('5040505'), /班級座號/);
  assert.match(ok('050405'), /班級座號/);
  assert.match(ok('password'), /太好猜/);
  assert.equal(ok('739182'), '');
});

test('答案正規化 v:1', () => {
  assert.equal(normAnswer(' 《哈利波特》 '), '哈利波特');
  assert.equal(normAnswer('ＨＡＲＲＹ　Potter！'), 'harrypotter');
  assert.equal(normAnswer('臺北 １０１'), '台北101');
});

test('提問：只選 1 題，答案 2 個字以上、不可以是自己的班級座號或名字', () => {
  const chk = (id, a) => checkQa([{ id, a }], '五年級4班', 5, '阿明');
  assert.equal(chk('a4', '小王子'), '');
  assert.equal(chk('b1', '自然'), '');
  assert.equal(chk('', '小王子'), W.qMissing);
  assert.equal(chk('b2', '滷肉飯'), W.qMissing);   // 食物、運動、顏色不放
  assert.equal(checkQa([], '五年級4班', 5), W.qMissing);
  assert.equal(chk('a1', '貓'), W.aShort);
  for (const a of ['50405', '0505', '5號', '五年級4班', '五年級4班5號', ' 阿明！', '４０５']) assert.equal(chk('a2', a), W.aGuess, a);
  assert.deepEqual(QUESTIONS.map(x => x.id), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'b1']);
  assert.deepEqual(sortQa([{ id: 'b1' }, { id: 'a1' }]).map(x => x.id), ['a1', 'b1']);
});

test('畫面上的字：一句最多 25 字、沒有專有名詞與代碼', () => {
  const all = Object.entries(W).map(([k, v]) => [k, typeof v === 'function' ? v(k === 'changed' ? 12 : '50405', 28) : v]).concat(QUESTIONS.map(q => [q.id, q.text]));
  for (const [k, text] of all) {
    for (const one of text.split(/[。！？]/).filter(Boolean)) assert.ok([...one].length <= 25, k + '：' + one);
    assert.doesNotMatch(text, /驗證|帳戶|帳號|權限|登錄|錯誤|確定|送出|Firebase|Firestore|auth/, k);
    if (k !== 'ckLen') assert.doesNotMatch(text, /[A-Za-z]{2,}/, k);
  }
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

test('預設密碼：年級 1 碼＋班級 2 碼＋座號 2 碼', () => {
  assert.equal(defaultPw('五年級4班', '5'), '50405');
  assert.equal(defaultPw('三年級12班', 30), '31230');
  assert.equal(defaultPw('六年級十二班', '7'), '61207');
  assert.equal(defaultPw('５年４班', '05'), '50405');
  for (const c of ['五年甲班', '五年級忠班', '五年級資源班']) assert.equal(defaultPw(c, 5), '50005', c);
  assert.equal(defaultPw('體育班', 5), '00005');
  assert.deepEqual(classParts('四年級1班'), { g: 4, c: 1 });
  assert.equal(isDefaultPw(' ５０４０５ ', '五年級4班', '5'), true);
  assert.equal(isDefaultPw('50406', '五年級4班', '5'), false);
});

test('新密碼不可以是班級座號（含班名沒有數字的班）', () => {
  assert.match(checkPw('050005', '五年級忠班', 5), /班級座號/);
  assert.match(checkPw('505055', '五年級5班', 5), /班級座號/);
  assert.equal(checkPw('739182', '五年級忠班', 5), '');
  for (let i = 0; i < 20; i++) assert.match(newHandle(), /^[a-z0-9]{16}$/);
});

test('打錯倒數：第 3 次 60 秒，之後每 3 次 5 分鐘', () => {
  let st = null; const at = 1000;
  const seq = [];
  for (let i = 0; i < 9; i++) { st = afterFail(st, at); seq.push(st.until ? st.until - at : 0); }
  assert.deepEqual(seq, [0, 0, 60000, 0, 0, 300000, 0, 0, 300000]);
  assert.equal(lockLeft({ until: 5000 }, 1000), 4000);
  assert.equal(lockLeft({ until: 5000 }, 6000), 0);
});
