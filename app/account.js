// 學生密碼的控制器：啟動（lobby 匿名）、登入前的關卡、設定／登入／忘記／登出（docs/SPEC-ACCOUNT.md §5、§10、§13）。
// 為什麼放 app/ 並掛在 S.ACCT：舊世界（oldworld/）不能往上 import 畫面，旗標關著時這個檔根本不會被載入。
import * as A from '../svc/account.js';
import * as R from '../core/account/rules.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { accountCard, logoutButton } from '../screens/account.js';

const T = {
  why: '設一個密碼，別人就動不了你的角色。',
  code: '設定碼：問老師拿，只能用一次。',
  pwRule: '密碼：6 個以上的英文或數字。不要用座號。不要告訴別人。',
  keep: '選以後也不會改變的答案，不要讓別人看到。',
  forgot: '忘記密碼？回答你當初選的 3 個問題，就能換新密碼。',
  badAnswer: '答案好像不太一樣。3 題都要跟當初一樣。想不起來就找老師。',
  rest: s => `錯太多次了，休息 ${s} 秒再試。`,
  busy: '試太多次了，等一下再試，或找老師。',
  full: '現在太多人，先玩，下次再設。',
  net: '連線有問題，等一下再按一次。',
  wrong: '密碼不對，再試一次。',
  logoutNext: '下課記得按「登出」，換下一個人用。'
};

export function installAccount(deps) {
  const { $, toast } = deps;
  let settings = null, ready, flush = null, active = null;
  const settled = new Promise(res => { ready = res; });

  let noteText = '';   // 登入畫面裝好（boot）才讀得到原本那句
  const classNow = () => $('in-grade').value + $('in-class').value;
  function paintNote() {
    const n = $('login-name-note'); if (!n) return;
    n.textContent = A.classOpen(settings ? settings.acctClasses : A.cachedClasses(), classNow()) ? '名字第一次登入後就固定了。' + T.why : noteText;
  }

  async function boot(h) {
    noteText = $('login-name-note') ? $('login-name-note').textContent : '';
    ['in-grade', 'in-class'].forEach(id => $(id).addEventListener('change', paintNote));
    try { await A.bootLobby(); }
    catch (e) { console.error(e); h.setOffline('無法登入 Firebase，請檢查網路'); ready(); paintNote(); return; }
    const u = A.currentUser();
    if (u && !u.isAnonymous) showLogout();   // F5 之後還是登入著：登入頁就要能登出
    fb.onSnap(A.lobbyDb(), P.settingsDoc(), snap => {
      /* 斷線時 SDK 會先給一份「快取裡沒有」的空快照；當真會把開放班級清成沒有，離線就能略過密碼 */
      if (!snap.exists() && snap.metadata && snap.metadata.fromCache) return;
      settings = snap.exists() ? snap.data() : {};
      A.cacheClasses(settings.acctClasses);
      h.onSettings(settings); ready(); paintNote();
    }, err => { console.error(err); h.setOffline(h.reason(err)); ready(); });
    fb.onSnap(A.lobbyDb(), P.roundDoc(), snap => h.onRound(snap.exists() ? snap.data() : {}), err => { console.error(err); h.setOffline(h.reason(err)); });
  }

  function showLogout() {
    logoutButton(() => logout());
    const b = $('btn-relogin'); if (b) b.lastChild.textContent = '登出';
  }

  async function practice(docId) {
    A.practice(docId);
    try { await A.useAnon(); } catch (e) { console.warn('練習模式沒有登入', e && e.code); }
    active = { docId, practice: true };
    toast('現在連不上網路，這次只能練習，進度不會存下來。', 5000);
    return true;
  }
  function entered(docId) {
    active = { docId, password: true };
    A.remember(docId); showLogout();
    toast(T.logoutNext, 4200);
    return true;
  }
  async function skip() { await A.useAnon(); active = null; return true; }

  /** 登入前的關卡：回傳 false ＝留在登入畫面。 */
  async function gate({ docId, className, seat, online }) {
    await Promise.race([settled, new Promise(r => setTimeout(r, 6000))]);
    const open = A.classOpen(settings ? settings.acctClasses : A.cachedClasses(), className);
    try {
      if (!open) {
        try { await A.useAnon(); } catch (e) { console.warn('匿名登入沒成功', e && e.code); }
        active = null; return true;
      }
      for (;;) {
        if (!online() || !settings) return await practice(docId);
        let acct;
        try { acct = await A.getAccount(docId); }
        catch (e) {
          console.warn('讀不到密碼資料', e && e.code);
          const c = accountCard({ title: '連線有問題', lines: ['現在查不到這個座號的資料。'], buttons: [{ id: 'retry', label: '再試一次', gold: true }, { id: 'play', label: '先練習（不存進度）' }, { id: 'back', label: '回上一頁' }] });
          const r = await c.next(); c.close();
          if (r.id === 'back') return false;
          if (r.id === 'play') return await practice(docId);
          continue;
        }
        const u = A.currentUser();
        if (acct && u && u.uid === acct.uid) return entered(docId);
        const out = acct ? await signIn(docId, acct) : await setup(docId, className, seat);
        if (out !== 'again') return out;
      }
    } catch (e) { console.error('密碼流程出錯', e && e.code, e && e.message); toast(T.net, 3600); return false; }
  }

  /* ── 打密碼 ── */
  async function signIn(docId, acct) {
    const lines = ['請打你的密碼。'];
    const rt = acct.rt && acct.rt.toMillis ? acct.rt.toMillis() : 0;
    if (rt) { const d = new Date(rt); lines.push(`你的密碼在 ${d.getMonth() + 1}月${d.getDate()}日 改過。不是你改的話，快告訴老師。`); }
    const c = accountCard({ title: '密碼', lines, fields: [{ id: 'pw', label: '密碼', type: 'password' }],
      buttons: [{ id: 'ok', label: '進入', gold: true }, { id: 'forgot', label: '忘記密碼', hidden: true }, { id: 'back', label: '回上一頁' }] });
    const locks = () => {
      const st = A.lockState('pw', docId);
      if (st.n >= 3) c.unhide('forgot');
      if (R.lockLeft(st, Date.now()) > 0) c.countdown(st.until, T.rest, ['ok']);
    };
    locks();
    try {
      for (;;) {
        const r = await c.next();
        if (r.id === 'back') return false;
        if (r.id === 'forgot') { c.close(); return await forgot(docId, acct); }
        if (!r.values.pw) { c.error('請打密碼。'); continue; }
        c.busy(true);
        try { await A.login(acct, r.values.pw); A.lockClear('pw', docId); return entered(docId); }
        catch (e) {
          if (A.isWrong(e)) { const st = A.lockFail('pw', docId); c.error(T.wrong); if (st.until) locks(); else if (st.n >= 3) c.unhide('forgot'); }
          else c.error(A.isBusy(e) ? T.busy : T.net);
        } finally { c.busy(false); $('ac-pw') && ($('ac-pw').value = ''); }
      }
    } finally { c.close(); }
  }

  /* ── 忘記密碼 ── */
  async function forgot(docId, acct) {
    const rec = A.newRecovery(docId, acct);
    const qs = acct.qs.map(id => (R.QUESTIONS.find(q => q.id === id) || { text: '?' }).text);
    const c = accountCard({ title: '忘記密碼', lines: [T.forgot], fields: qs.map((t, i) => ({ id: 'a' + i, label: t })),
      buttons: [{ id: 'ok', label: '送出答案', gold: true }, { id: 'back', label: '回上一頁' }] });
    const locks = () => { const st = A.lockState('qa', docId); if (R.lockLeft(st, Date.now()) > 0) c.countdown(st.until, T.rest, ['ok']); };
    locks();
    try {
      for (;;) {
        const r = await c.next();
        if (r.id === 'back') return 'again';
        const ans = qs.map((_, i) => r.values['a' + i]);
        if (ans.some(a => !R.normAnswer(a))) { c.error('3 題都要回答。'); continue; }
        c.busy(true);
        try { await rec.answer(ans); A.lockClear('qa', docId); break; }
        catch (e) {
          if (A.isWrong(e)) { const st = A.lockFail('qa', docId); c.error(T.badAnswer); if (st.until) locks(); }
          else c.error(A.isBusy(e) ? T.busy : T.net);
        } finally { c.busy(false); }
      }
    } finally { c.close(); }
    return await newPassword(docId, rec);
  }
  async function newPassword(docId, rec) {
    const cls = classNow(), seat = $('in-seat').value;
    let kept = '';
    for (;;) {
      const lock = rec.hasMain;
      const c = accountCard({ title: '換新密碼', lines: lock ? ['新密碼已經做好了，再按一次完成。'] : [T.pwRule],
        fields: lock ? [] : [{ id: 'p1', label: '新密碼', type: 'password' }, { id: 'p2', label: '再打一次', type: 'password' }],
        buttons: [{ id: 'ok', label: '換密碼', gold: true }, { id: 'back', label: '取消' }] });
      if (kept) c.error(kept);
      const r = await c.next();
      if (r.id === 'back') { c.close(); await rec.cancel(); await A.useAnon(); return 'again'; }
      if (!lock) {
        const bad = R.checkPw(r.values.p1, cls, seat) || (R.normPw(r.values.p1) !== R.normPw(r.values.p2) ? '兩次打的不一樣。' : '');
        if (bad) { kept = bad; c.close(); continue; }
      }
      c.busy(true);
      try { await rec.reset(r.values.p1); c.close(); entered(docId); toast('密碼改好了！', 3600); A.lockClear('pw', docId); return true; }
      catch (e) { kept = A.isBusy(e) ? T.busy : T.net; console.warn('換密碼沒成功', e && e.code); c.close(); }
    }
  }

  /* ── 第一次設定：設定碼 → 密碼兩次 → 3 題 ── */
  async function setup(docId, className, seat) {
    const s = A.newSetup(docId);
    let code = '', pw = '', qa = null, step = 1, msg = '';
    const leave = async () => { await skip(); return true; };
    const card = spec => { const c = accountCard(spec); if (msg) { c.error(msg); msg = ''; } return c; };
    const skipBtn = { id: 'skip', label: '先不設，直接玩' }, backBtn = { id: 'back', label: '回上一頁' };
    for (;;) {
      if (step === 1) {
        const c = card({ title: '設定密碼', lines: [T.why, T.code], fields: [{ id: 'code', label: '設定碼（6 個英文或數字）', value: code, max: 12 }],
          buttons: [{ id: 'ok', label: '下一步', gold: true }, skipBtn, backBtn] });
        const r = await c.next(); c.close();
        if (r.id === 'back') { if (s.hasMain) await skip(); return false; }
        if (r.id === 'skip') return leave();
        code = R.normCode(r.values.code);
        if (code.length !== R.CODE_LEN) { msg = '設定碼是 6 個英文或數字。'; continue; }
        step = s.hasRecover ? 4 : s.hasMain ? 3 : 2;
      } else if (step === 2) {
        const c = card({ title: '打兩次密碼', lines: [T.pwRule], fields: [{ id: 'p1', label: '密碼', type: 'password' }, { id: 'p2', label: '再打一次', type: 'password' }],
          buttons: [{ id: 'ok', label: '下一步', gold: true }, skipBtn] });
        const r = await c.next(); c.close();
        if (r.id === 'skip') return leave();
        msg = R.checkPw(r.values.p1, className, seat) || (R.normPw(r.values.p1) !== R.normPw(r.values.p2) ? '兩次打的不一樣。' : '');
        if (!msg) { pw = r.values.p1; step = 3; }
      } else if (step === 3) {
        const opts = [['', '請選一個問題'], ...R.QUESTIONS.map(q => [q.id, q.text])];
        const fields = [0, 1, 2].flatMap(i => [
          { id: 'q' + i, label: `第 ${i + 1} 題`, type: 'select', options: opts, value: qa ? qa[i].id : '' },
          { id: 'a' + i, label: '你的答案', value: qa ? qa[i].a : '' }]);
        const c = card({ title: '選 3 個問題', lines: ['忘記密碼時要靠這 3 題。', T.keep], fields,
          buttons: [{ id: 'ok', label: '完成', gold: true }, skipBtn] });
        const r = await c.next(); c.close();
        if (r.id === 'skip') return leave();
        qa = [0, 1, 2].map(i => ({ id: r.values['q' + i], a: r.values['a' + i] }));
        msg = R.checkQa(qa);
        if (!msg) step = 4;
      } else {
        const c = accountCard({ title: '設定中', lines: ['等一下下…'], buttons: [] });
        try {
          await s.makeMain(pw);
          await s.makeRecover(qa);
          const res = await s.link(code);
          c.close();
          if (res === 'ok') { pw = ''; qa = null; return entered(docId); }
          if (res === 'taken') { msg = ''; await A.signOutGame(); toast('這個座號已經有密碼了。', 3600); return 'again'; }
          msg = '設定碼不對。看清楚紙條再打一次，或問老師。'; step = 1;
        } catch (e) {
          c.close(); console.warn('設定沒成功', e && e.code);
          msg = A.isBusy(e) ? T.full : T.net; step = 1;
        }
      }
    }
  }

  /* ── 換人／登出 ── */
  async function logout() {
    const docId = (active && active.docId) || A.remembered();
    const ask = accountCard({ title: '要登出嗎？', lines: [T.logoutNext], buttons: [{ id: 'ok', label: '登出', gold: true }, { id: 'back', label: '先不要' }] });
    const a = await ask.next(); ask.close();
    if (a.id !== 'ok') return;
    for (;;) {
      const wait = accountCard({ title: '存檔中', lines: ['等一下下…'], buttons: [] });
      let saved = true, behind = false;
      try { if (flush) saved = (await flush()).ok; await A.flushWrites(); if (saved && docId) behind = await A.localAhead(docId); } catch (e) { saved = false; }
      wait.close();
      if (saved && !behind) break;
      const c = accountCard({ title: '存檔沒成功', lines: [behind ? '這台電腦有進度還沒存到雲端。先不要登出，進新世界一次（或打一場）再登出。' : '先不要走開。檢查網路後再試一次。', '還是要走的話，這台電腦會留著你的進度。'],
        buttons: [{ id: 'retry', label: '再試一次', gold: true }, { id: 'leave', label: '還是登出' }, { id: 'back', label: '先不要登出' }] });
      const r = await c.next(); c.close();
      if (r.id === 'back') return;
      if (r.id === 'leave') { await A.signOutGame(); location.reload(); return; }
    }
    await A.signOutGame();
    A.clearLocal(docId); A.clearName();
    location.reload();   // 重新載入：上一位的遊戲狀態、計時器一個都不留
  }

  /** 舊世界的「換人／回登入」 */
  async function relogin(gotoLogin) {
    if (active && active.practice) { location.reload(); return; }
    const u = A.currentUser();
    if (u && !u.isAnonymous) { await logout(); return; }
    try { if (flush) await flush(); } catch (e) { console.warn('換人前存檔沒成功', e && e.code); }
    gotoLogin();
  }

  return {
    boot, gate, relogin,
    lobbyDb: A.lobbyDb,
    setFlush: fn => { flush = fn; },
    onDenied: () => toast('存檔沒成功，請重新登入。', 6000)
  };
}
