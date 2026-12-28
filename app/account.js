// 學生密碼的控制器：啟動（lobby 匿名）、登入前的關卡、設定／登入／忘記／登出（docs/SPEC-ACCOUNT.md §5、§10、§13）。
// 為什麼放 app/ 並掛在 S.ACCT：舊世界（oldworld/）不能往上 import 畫面，旗標關著時這個檔根本不會被載入。
import * as A from '../svc/account.js';
import * as R from '../core/account/rules.js';
import { W } from '../core/account/words.js';
import { normSeat, seatDocId } from '../oldworld/ui.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { accountCard, logoutButton } from '../screens/account.js';

export function installAccount(deps) {
  const { $, toast } = deps;
  let settings = null, ready, flush = null, active = null;
  let unchecked = '';   // 設定還沒到就放行的座號：還不知道它有沒有密碼
  const settled = new Promise(res => { ready = res; });

  let onLate = () => {};
  async function boot(h) {
    onLate = () => { h.onSettings(settings); ready(); };
    watchNote();
    try { await A.bootLobby(); }
    catch (e) {
      console.error(e); h.setOffline(W.offlinePage); ready();
      /* 匿名註冊額度滿了：setOffline 只改頁首，學生看不到原因，用卡片講 */
      if (A.isBusy(e)) { const c = accountCard({ title: W.busyTitle, lines: [W.busyPage], buttons: [{ id: 'ok', label: W.reload, gold: true }, { id: 'back', label: W.back }] }); c.next().then(r => { c.close(); if (r.id === 'ok') location.reload(); }); }
      return;
    }
    const u = A.currentUser();
    if (u && !u.isAnonymous) showLogout();   // F5 之後還是登入著：登入頁就要能登出
    fb.onSnap(A.lobbyDb(), P.settingsDoc(), async snap => {
      settings = snap.exists() ? snap.data() : {};
      /* 先查完才交出 onSettings：它一到新世界就能讀寫雲端，拔一下網路線就能進別人的座號 */
      if (unchecked && !await recheck()) return;
      h.onSettings(settings); ready(); },
      err => { console.error(err); h.setOffline(W.offlinePage); ready(); });
    fb.onSnap(A.lobbyDb(), P.roundDoc(), snap => h.onRound(snap.exists() ? snap.data() : {}), err => { console.error(err); h.setOffline(W.offlinePage); });
    settled.then(paintNote);
  }

  /* 網路回來了：剛才放行的座號如果有密碼，停止寫入，請他重新登入。查不到就一直不放行 */
  async function recheck() {
    const docId = unchecked;
    let acct;
    try { acct = await A.getAccount(docId); }
    catch (e) { console.warn('查不到密碼資料，稍後再查', e && e.code); setTimeout(async () => { if (await recheck()) onLate(); }, 5000); return false; }
    unchecked = '';
    if (!acct) return true;
    A.markAccount(docId, true); A.practice(docId);
    const c = accountCard({ title: W.backTitle, lines: [W.backLine], buttons: [{ id: 'ok', label: W.relogin, gold: true }] });
    c.next().then(() => location.reload());
    return false;
  }

  /* 登入頁只留一句、跟現在填的座號有關：設過的提醒打密碼，沒設過的直接給他的號碼 */
  let noteSeq = 0, noteTimer = 0;
  async function paintNote() {
    const n = $('login-name-note'), seq = ++noteSeq, seat = +normSeat($('in-seat').value);
    if (!n) return;
    const cls = $('in-grade').value + $('in-class').value;
    let text = W.note;
    if (seat > 0) {
      try { text = (await A.getAccount(seatDocId(cls, String(seat)))) ? W.noteHas : W.noteFirst(R.defaultPw(cls, seat)); }
      catch (e) { console.warn('讀不到密碼資料', e && e.code); }
    }
    if (seq === noteSeq) n.textContent = text;
  }
  function watchNote() {
    const n = $('login-name-note'), more = $('login-hint');
    if (n) n.textContent = W.note;
    if (more) more.style.display = 'none';
    if (n) n.style.fontSize = '15px';
    for (const id of ['in-grade', 'in-class', 'in-seat']) $(id).addEventListener('input', () => { clearTimeout(noteTimer); noteTimer = setTimeout(paintNote, 400); });
  }

  function showLogout() {
    logoutButton(() => logout());
    const b = $('btn-relogin'); if (b) b.lastChild.textContent = '登出';
  }

  async function practice(docId) {
    A.practice(docId);
    try { await A.useAnon(); } catch (e) { console.warn('練習模式沒有登入', e && e.code); }
    active = { docId, practice: true };
    toast(W.practice, 5000);
    return true;
  }
  function entered(docId, note) {
    active = { docId, password: true };
    A.markAccount(docId, true); A.remember(docId); showLogout();
    toast(note || W.logoutNext, note ? 6000 : 4200);
    return true;
  }
  async function skip() { await A.useAnon(); active = null; return true; }
  /* 離線分不出這個座號有沒有密碼。這台電腦看過它設了密碼 → 只能練習；沒看過 → 照原本的方式玩：
     多數人沒受影響，新世界沒讀到雲端本來就不寫（svc/save.js），收緊開了以後匿名也寫不進有密碼的座號 */
  async function offline(docId) {
    if (A.hasAccount(docId)) return practice(docId);
    try { await A.useAnon(); } catch (e) { console.warn('匿名登入沒成功', e && e.code); }
    unchecked = docId; active = null; return true;
  }

  /** 登入前的關卡：回傳 false ＝留在登入畫面。 */
  async function gate({ docId, className, seat, online }) {
    const who = { docId, className, seat, pw: R.defaultPw(className, seat), name: (($('in-name') || {}).value || '').trim() };
    await Promise.race([settled, new Promise(r => setTimeout(r, 6000))]);
    try {
      for (;;) {
        if (!online() || !settings) return await offline(docId);
        let acct;
        try { acct = await A.getAccount(docId); }
        catch (e) {
          console.warn('讀不到密碼資料', e && e.code);
          const c = accountCard({ title: W.findTitle, lines: [W.findLine], buttons: [{ id: 'retry', label: W.retry, gold: true }, { id: 'play', label: W.practiceBtn }, { id: 'back', label: W.back }] });
          const r = await c.next(); c.close();
          if (r.id === 'back') return false;
          if (r.id === 'play') return await practice(docId);
          continue;
        }
        A.markAccount(docId, !!acct);
        const u = A.currentUser();
        if (acct && u && u.uid === acct.uid) return entered(docId);
        const out = acct ? await signIn(who, acct) : await setup(who);
        if (out !== 'again') return out;
      }
    } catch (e) { console.error('密碼流程出錯', e && e.code, e && e.message); toast(W.net, 3600); return false; }
  }

  /* ── 打密碼 ── */
  const lockOn = (c, kind, docId, text) => { const st = A.lockState(kind, docId); if (R.lockLeft(st, Date.now()) > 0) c.countdown(st.until, text, ['ok']); };
  async function signIn(who, acct) {
    const { docId } = who, lines = [W.pwLine];
    const rt = acct.rt && typeof acct.rt.toMillis === 'function' ? acct.rt.toMillis() : 0;
    if (rt) { const d = new Date(rt); lines.push(W.changed(d.getMonth() + 1, d.getDate())); }
    const c = accountCard({ title: W.pwTitle, lines, fields: [{ id: 'pw', label: W.firstField, type: 'password' }], after: 'pw', peek: [W.peek, W.hide],
      buttons: [{ id: 'ok', label: W.enter, gold: true }, { id: 'forgot', label: W.forgot }, { id: 'back', label: W.back }] });
    lockOn(c, 'pw', docId, W.rest);
    try {
      for (;;) {
        const r = await c.next();
        if (r.id === 'back') return false;
        if (r.id === 'forgot') {
          if (!acct.qs) { c.error(W.noQs(who.pw)); continue; }
          c.close(); return await forgot(who, acct);
        }
        if (!r.values.pw) { c.error(W.empty); continue; }
        c.busy(true);
        try {
          await A.login(acct, r.values.pw); A.lockClear('pw', docId);
          if (!acct.ruid) { c.close(); await addQuestion(who); }
          return entered(docId);
        }
        catch (e) {
          if (A.isWrong(e)) { const st = A.lockFail('pw', docId); c.error(W.wrong); if (st.until) lockOn(c, 'pw', docId, W.rest); }
          else c.error(A.isBusy(e) ? W.busy : W.net);
        } finally { c.busy(false); $('ac-pw') && ($('ac-pw').value = ''); }
      }
    } finally { c.close(); }
  }

  /* 新密碼的兩格＋打勾；設定與忘記密碼共用 */
  const pwCard = (title, line, extraFields, buttons) => accountCard({ title, lines: [line],
    fields: [{ id: 'p1', label: W.p1, type: 'password' }, { id: 'p2', label: W.p2, type: 'password' }, ...extraFields],
    after: 'p2', peek: [W.peek, W.hide], buttons,
    pair: true,
    live: v => [[/^[a-z0-9]{6,20}$/.test(R.normPw(v.p1)), W.ckLen], [!!v.p1 && R.normPw(v.p1) === R.normPw(v.p2), W.ckSame]] });
  const badPw = (v, who) => R.checkPw(v.p1, who.className, who.seat) || (R.normPw(v.p1) !== R.normPw(v.p2) ? W.pwDiffer : '');
  const qaFields = () => [{ id: 'q', label: W.q, type: 'select', options: [['', W.pick], ...R.QUESTIONS.map(q => [q.id, q.text])] },
    { id: 'a', label: W.ans }];
  /* 答案欄下的一句提醒；選到很多人一樣的「科目」時換成請他多寫幾個字（不強制） */
  function qaHint() {
    const p = document.createElement('p'); p.textContent = W.qHint; $('ac-a').closest('.ac-f').after(p);
    $('ac-q').addEventListener('change', () => { p.textContent = $('ac-q').value === 'b1' ? W.subjectHint : W.qHint; });
  }

  /* ── 忘記密碼：答當初那一題 → 打兩次新密碼 ── */
  async function forgot(who, acct) {
    const { docId } = who, rec = A.newRecovery(docId, acct);
    const qs = acct.qs.map(id => (R.QUESTIONS.find(q => q.id === id) || { text: '?' }).text);
    const c = accountCard({ title: W.fTitle, lines: [W.fLine], fields: qs.map((t, i) => ({ id: 'a' + i, label: t })),
      buttons: [{ id: 'ok', label: W.next, gold: true }, { id: 'back', label: W.back }] });
    lockOn(c, 'qa', docId, W.restAnswer);
    try {
      for (;;) {
        const r = await c.next();
        if (r.id === 'back') return 'again';
        const ans = qs.map((_, i) => r.values['a' + i]);
        if (ans.some(a => !R.normAnswer(a))) { c.error(W.noAnswer); continue; }
        c.busy(true);
        try { await rec.answer(ans); A.lockClear('qa', docId); break; }
        catch (e) {
          if (A.isWrong(e)) { const st = A.lockFail('qa', docId); c.error(W.badAnswer(who.pw)); if (st.until) lockOn(c, 'qa', docId, W.restAnswer); }
          else c.error(A.isBusy(e) ? W.busy : W.net);
        } finally { c.busy(false); }
      }
    } finally { c.close(); }
    return await newPassword(who, rec);
  }
  async function newPassword(who, rec) {
    const { docId } = who;
    const buttons = [{ id: 'ok', label: W.newDone, gold: true }, { id: 'back', label: W.cancel }];
    let c = pwCard(W.newTitle, W.newLine, [], buttons), pw = '';
    for (;;) {
      const r = await c.next();
      if (r.id === 'back') { c.close(); await rec.cancel(); await A.useAnon(); return 'again'; }
      if (!rec.hasMain) {
        const bad = badPw(r.values, who);
        if (bad) { c.error(bad); continue; }
        pw = r.values.p1;
      }
      c.busy(true);
      try { await rec.reset(pw); c.close(); entered(docId); toast(W.changedOk, 3600); A.lockClear('pw', docId); return true; }
      catch (e) {
        console.warn('換密碼沒成功', e && e.code); c.busy(false);
        /* 新帳號已經建好、只差改歸屬文件：密碼不能再改，換成只按一下的卡 */
        if (rec.hasMain && $('ac-p1')) { c.close(); c = accountCard({ title: W.lockTitle, lines: [W.lockLine], buttons }); }
        c.error(A.isBusy(e) ? W.busy : W.net);
      }
    }
  }

  /* ── 第一次設定：預設密碼 → 一頁設好新密碼和一個問題 ── */
  const skipBtn = { id: 'skip', label: W.skip };
  /* 上次註冊額度滿了、問題還沒建：登入後補；補不成不擋人 */
  async function addQuestion(who) {
    const c = accountCard({ title: W.addTitle, lines: [W.addLine], fields: qaFields(), pair: true, buttons: [{ id: 'ok', label: W.addDone, gold: true }, { id: 'later', label: W.later }] });
    qaHint();
    for (;;) {
      const r = await c.next();
      if (r.id === 'later') break;
      const qa = [{ id: r.values.q, a: r.values.a }], bad = R.checkQa(qa, who.className, who.seat, who.name);
      if (bad) { c.error(bad); continue; }
      c.busy(true);
      try { await A.addRecovery(who.docId, qa); } catch (e) { console.warn('提問沒存到', e && e.code); toast(W.net, 3600); }
      break;
    }
    c.close();
  }

  async function setup(who) {
    const { docId, className, seat } = who, s = A.newSetup(docId);
    const leave = async () => { await skip(); return true; };
    /* 沒有「忘記密碼」：還沒設過，按了沒用只會混淆 */
    const first = accountCard({ title: W.firstTitle, lines: [W.first(who.pw)], big: who.pw, fields: [{ id: 'df', label: W.firstField, max: 12 }],
      buttons: [{ id: 'ok', label: W.next, gold: true }, skipBtn, { id: 'back', label: W.back }] });
    lockOn(first, 'df', docId, W.rest);
    for (;;) {
      const r = await first.next();
      if (r.id === 'back') { first.close(); return false; }
      if (r.id === 'skip') { first.close(); return leave(); }
      if (R.isDefaultPw(r.values.df, className, seat)) break;
      const st = A.lockFail('df', docId); first.error(W.wrongFirst(who.pw)); if (st.until) lockOn(first, 'df', docId, W.rest);
    }
    A.lockClear('df', docId); first.close();

    const c = pwCard(W.setTitle, W.setLine, qaFields(), [{ id: 'ok', label: W.done, gold: true }, skipBtn]);
    qaHint();
    let pw, qa;
    for (;;) {
      const r = await c.next();
      if (r.id === 'skip') { c.close(); return leave(); }
      pw = r.values.p1; qa = [{ id: r.values.q, a: r.values.a }];
      const bad = badPw(r.values, who) || R.checkQa(qa, className, seat, who.name);
      if (!bad) break;
      c.error(bad);
    }
    c.close();
    for (;;) {
      const busy = accountCard({ title: W.setting, lines: [W.wait], buttons: [] });
      try {
        await s.makeMain(pw);
        /* 註冊額度（每個對外 IP 每小時）滿了：提問的帳號之後再建，密碼先生效 */
        try { await s.makeRecover(qa); } catch (e) { if (!A.isBusy(e)) throw e; }
        const res = await s.link();
        busy.close();
        if (res === 'taken') { await A.signOutGame(); toast(W.taken, 6000); return 'again'; }
        /* 舊帳號的打錯倒數不能帶到新密碼上（老師重設後才會走到這裡） */
        A.lockClear('pw', docId); A.lockClear('qa', docId);
        return entered(docId, s.hasRecover ? '' : W.qsLater);
      } catch (e) {
        busy.close(); console.warn('設定沒成功', e && e.code);
        /* 額度滿了不能把人擋在外面：這次照沒設密碼玩。要按掉的卡片，提示條會被進村後的訊息蓋掉 */
        if (A.isBusy(e)) { const f = accountCard({ title: W.fullTitle, lines: [W.full], buttons: [{ id: 'ok', label: W.play, gold: true }] }); await f.next(); f.close(); return leave(); }
        const n = accountCard({ title: W.netTitle, lines: [W.netLine], buttons: [{ id: 'ok', label: W.retry, gold: true }, skipBtn] });
        const r = await n.next(); n.close();
        if (r.id === 'skip') return leave();
      }
    }
  }

  /* ── 換人／登出 ── */
  async function logout() {
    const docId = (active && active.docId) || A.remembered();
    const ask = accountCard({ title: W.logoutTitle, lines: [W.logoutNext], buttons: [{ id: 'ok', label: W.logout, gold: true }, { id: 'back', label: W.stay }] });
    const a = await ask.next(); ask.close();
    if (a.id !== 'ok') return;
    for (;;) {
      const wait = accountCard({ title: W.saving, lines: [W.wait], buttons: [] });
      let saved = true, behind = false;
      try { if (flush) saved = (await flush()).ok; await A.flushWrites(); if (saved && docId) behind = await A.localAhead(docId); } catch (e) { saved = false; }
      wait.close();
      if (saved && !behind) break;
      const c = accountCard({ title: W.unsavedTitle, lines: [behind ? W.behind : W.unsaved, W.keepHere],
        buttons: [{ id: 'retry', label: W.retry, gold: true }, { id: 'leave', label: W.leave }, { id: 'back', label: W.stay }] });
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
    practicing: () => !!(active && active.practice),
    onDenied: () => toast(W.denied, 6000)
  };
}
