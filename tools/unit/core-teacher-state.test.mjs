/* 投票區「老師管理」：記住的登入要再查一次 mg_admins，斷線不能說成「不是老師」。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teacherState } from '../../core/account/rules.js';

const doc = yes => async () => ({ exists: () => yes });
const boom = code => async () => { throw Object.assign(new Error(code), { code }); };

test('mg_admins 有自己＝老師；沒有或被規則擋＝不是', async () => {
  assert.equal(await teacherState(doc(true)), 'ok');
  assert.equal(await teacherState(doc(false)), 'no');
  assert.equal(await teacherState(boom('permission-denied')), 'no');
});

test('斷線、逾時＝查不到', async () => {
  assert.equal(await teacherState(boom('unavailable')), 'unknown');
  assert.equal(await teacherState(async () => { throw new Error('timeout'); }), 'unknown');
});
