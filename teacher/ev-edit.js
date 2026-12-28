/* 活動開始後改要求（老師 2026-12-28「能調整時間和門檻就好」）的純計算：能改什麼、改了什麼、影響多少人、要寫進 Firestore 的欄位。
   為什麼另開一支：tab-events.js 已經很大；這裡不碰畫面與 Firebase，node 可以直接測。 */
/* 整包拿、用到時才取：Pages 快取裡還是舊的 nw.js 時，具名 import 會讓整個活動分頁載不起來 */
import * as N from './nw.js';
/* 階段的已領記號靠鍵 k，沒有 k 就是順序（got:[0,1]）。開始後不能加減階，所以順序不會變 */
export const keyedStages = stages => stages.map((s, i) => Object.assign({}, s, { k: s.k !== undefined ? s.k : i }));
/* 在第 i 階後面插一階（直接改陣列）。只有還沒開始的活動能按 */
export function addStage(stages, i) {
  const a = +stages[i].n, b = stages[i + 1] ? +stages[i + 1].n : 0;
  stages.splice(i + 1, 0, { n: b ? Math.floor((a + b) / 2) : a + 5, items: [] });
}

/* 活動開始過沒有。開始時間改得動，只看 startAt 會被「延後開始 → 改鎖住的欄位 → 改回來」繞過：
   開始過的活動存檔時在文件留 started:true。舊資料沒有記號，照時間與參加人數判斷，第一次存檔就補上 */
export const hasStarted = (doc, startAt, joined, now = Date.now()) => !!(doc && doc.started) || now >= startAt || joined > 0;

/* 階段區的兩顆按鈕（data-stadd 插一階、data-stdel 刪一階） */
export function stageButton(stages, data) {
  if (data.stadd !== undefined) addStage(stages, +data.stadd);
  else stages.splice(+data.stdel, 1);
}

/* 要求欄位（不含標題、說明、結束時間、獎品：那些改了也不影響誰達標） */
const RULES = ['startAt', 'cls', 'mk', 'minStar', 'goal', 'per', 'goalPct', 'metric', 'mul', 'what', 'minRuns', 'stages'];
/* 至少打幾場只有神準手用得到：換過指標的活動文件會留著舊值，不能當成改了條件 */
const norm = (e, k) => k === 'minRuns' && e.metric !== 'acc' ? '' : k === 'cls' ? [...e.cls].sort().join() : k === 'stages' ? JSON.stringify((e.stages || []).map(s => [s.n, s.items])) : String(e[k] ?? '');
export const rulesChanged = (a, b) => RULES.some(k => norm(a, k) !== norm(b, k));

/**
 * 「改了什麼：舊 → 新」
 * @param {any} a 改之前（normalizeEvent 過的）
 * @param {any} b 改之後
 * @param {{ itemLabel: Function, fmtT: Function }} L
 * @returns {string[]}
 */
export function editChanges(a, b, L) {
  const prize = items => (items || []).map(L.itemLabel).join('、') || '（沒有）';
  const out = [], same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const add = (name, x, y) => { if (x !== y) out.push(`${name}：${x} → ${y}`); };
  add('標題', a.title, b.title);
  if (a.desc !== b.desc) out.push('說明：有修改');
  add('開始時間', L.fmtT(a.startAt), L.fmtT(b.startAt));
  add('結束時間', L.fmtT(a.endAt), L.fmtT(b.endAt));
  if (a.type === 'boost') add('倍數', '×' + a.mul, '×' + b.mul);
  if (a.type !== 'boost' && a.type !== 'sports') add('最低星級', '★' + a.minStar, '★' + b.minStar);
  if (a.type === 'hunt') add('要打倒', String(a.goal), String(b.goal));
  if (a.type === 'classwar') { add('每人要打倒', String(a.per), String(b.per)); add('全班達標比例', a.goalPct + '%', b.goalPct + '%'); }
  if (a.metric === 'acc') add('至少打幾場', String(a.minRuns), String(b.minRuns));
  if (a.type === 'hunt' || a.type === 'classwar') add('獎勵', prize(a.items), prize(b.items));
  if (a.type === 'sports') {
    const of = s => `${s.n} 場（${prize(s.items)}）`;
    b.stages.forEach((s, i) => { const o = a.stages[i]; if (o.n !== s.n || !same(o.items, s.items)) out.push(`第 ${i + 1} 階：${of(o)} → ${of(s)}`); });
  }
  return out;
}

/* 用學生端同一套結算（core/ranking/ev-settle.js）試算：這位學生現在進村會不會多拿到什麼。不發東西、不改原資料 */
function trySettle(b, x, now) {
  const all = { [b.id]: structuredClone(x.st) }, evDone = [...x.evDone];
  if (b.endAt >= now - N.WINDOW_MS) N.settleEvents([b], all, { cls: x.cls, t: now, evDone, grant: () => [] });
  return { st: all[b.id], evDone };
}

/**
 * 給老師看的影響說明（一句一條）
 * @param {any} a 改之前
 * @param {any} b 改之後
 * @param {any[]} scores loadScores() 的列
 * @param {number} now
 * @param {Record<string, number>} [sizes] 教師頁「設定」的班級人數
 * @returns {string[]}
 */
export function editImpact(a, b, scores, now, sizes = {}) {
  const all = scores.map(s => ({ cls: s.className, nwCls: s.raw && s.raw.nwCls, st: s.raw && s.raw.nw && s.raw.nw.ev ? s.raw.nw.ev[b.id] : null, evDone: s.raw && Array.isArray(s.raw.nwEvDone) ? s.raw.nwEvDone : [] }));
  const rows = all.filter(x => x.st && x.st.n >= 1).map(x => Object.assign(x, { after: trySettle(b, x, now) }));
  const count = f => rows.filter(f).length;
  const out = ['已經累積的進度都保留；已經領到的獎不收回，也不會再領一次。'];
  const later = '下次進村、開佈告欄或打完一場';
  if (b.endAt < now - N.WINDOW_MS) out.push('這個活動結束超過 7 天，學生已經看不到了：改了也是 0 人領得到。');
  else if (now < b.startAt) out.push('開始時間在未來：活動開始後才領得到，現在 0 人會領。');
  if (b.type === 'boost') out.push('之後打贏的場次照新的倍數算；已經拿到的不變。');
  if (b.type === 'hunt') {
    const m = count(x => !x.st.done && x.after.st.done);
    out.push(`目前 ${count(x => x.st.done)} 人已經領過（不受影響）；${m} 人改完就達標${m ? `，${later}就會領到` : ''}。`);
  }
  if (b.type === 'classwar') {
    const key = x => b.id + '|' + x.cls, reached = x => x.evDone.includes(key(x));
    const m = count(x => !reached(x) && x.after.evDone.includes(key(x)));
    out.push(`目前 ${count(reached)} 人已達標、${count(x => x.st.cw)} 人領過全班獎（不受影響）；${m} 人改完就達標${m ? `，要等他們${later}才會算進全班達標率` : ''}。`);
    /* 全班獎由學生端自己領（svc/events-io.js claimClassWar）：分子是試算後 evDone 有這個活動的人數，分母的順序同學生端 */
    const size = cn => a.clsSize[cn] > 0 ? +a.clsSize[cn] : sizes[cn] > 0 ? +sizes[cn] : all.filter(x => x.nwCls === cn).length;
    const done = cn => all.filter(x => (x.after || x).evDone.includes(b.id + '|' + cn)).length;
    const live = b.endAt >= now - N.WINDOW_MS && now >= b.startAt;
    const g = live ? count(x => !x.st.cw && !x.st.gone && N.clsMatch(b, x.cls) && N.classReached(b, done(x.cls), size(x.cls))) : 0;
    out.push(`改完後會有 ${g} 人領到全班獎${g ? `（${m ? '達標的人都進村算進比例後，' : ''}下次進村或開佈告欄領）` : ''}。`);
  }
  if (b.type === 'sports') {
    const got = (st, k) => Array.isArray(st.got) && st.got.includes(k);
    let any = 0;
    keyedStages(b.stages).forEach((s, i) => {
      const m = count(x => !got(x.st, s.k) && got(x.after.st, s.k)); any += m;
      out.push(`第 ${i + 1} 階（${s.n} 場）：已領 ${count(x => got(x.st, s.k))} 人、改完可領 ${m} 人。`);
    });
    if (any) out.push(`可領的人${later}就會領到。`);
  }
  if (b.type === 'ranking') {
    out.push(`目前 ${rows.length} 人參加。`);
    const star = a.minStar !== b.minStar, runs = a.metric === 'acc' && a.minRuns !== b.minRuns;
    if (star) out.push(b.metric === 'kills' ? '打倒的隻數保留（改之前打的也算）。'
      : b.metric === 'acc' ? '累積的正確率保留（改之前打的也算）。'
        : raisedStar(a, b) ? '原本的分數不算了，要從改的這一刻重新打。還開著舊網頁的人，重新整理後打的才算。' : '原本的分數保留。');
    if (runs) out.push('至少場數改了：學生打下一場才會更新分數（重新整理後進村、開佈告欄也會更新）。');
    if (raisedStar(a, b) || raisedRuns(a, b)) out.push('學生的榜上要等他上線才會出現新分數。');
    if (star || runs) out.push('發獎名單一律照新的規則算每一個人。');
  }
  return out;
}

/* 學生端的活動清單只在進新世界、開佈告欄時重讀，快取 60 秒（svc/events-io.js） */
export const CACHE_NOTE = '學生重新整理網頁，或 1 分鐘後打開佈告欄，就會看到新要求；一直在打怪、沒開佈告欄的人，要打開一次才換。';

const raisedRuns = (a, b) => b.metric === 'acc' && b.minRuns > a.minRuns;
/* 只有時間類的舊紀錄會因為星級調高而不算數；隻數與正確率是累積的，調低時舊紀錄本來就符合 */
const raisedStar = (a, b) => (b.metric === 'fastest' || b.metric === 'improve') && b.minStar > a.minStar;

/* 進行中活動要用 update（set 會洗掉 awarded、result、clsSize）。開始後不能改的欄位一律不寫；
   階段沿用原文件的鍵（沒有就不寫）。
   調高至少場數也要換分數版次：不然榜單查詢的前 10 名會被「場數不夠」的舊分數佔滿，夠格的人排不進來 */
export function editPatch(oldDoc, oldEv, d) {
  const locked = lockError(oldEv, d);
  if (locked) throw new Error(locked);
  const { type, cls, mk, metric, what, ...p } = d;
  p.started = true;   // 見 hasStarted
  if (p.stages) p.stages = p.stages.map((s, i) => Object.assign({}, s, oldEv.stages[i].k !== undefined && { k: oldEv.stages[i].k }));
  if (type === 'ranking' && (raisedStar(oldEv, d) || raisedRuns(oldEv, d))) p.sv = (+oldDoc.sv || 0) + 1;
  return p;
}

/* 開始後鎖住的東西被改了就回錯誤。畫面已經鎖住，這裡再擋一次（表單可能是開始前打開的） */
function lockError(a, d) {
  const bad = name => `活動開始後不能改${name}，請另外開一個`;
  if (d.type !== a.type) return bad('活動種類');
  if (norm(a, 'cls') !== [...d.cls].sort().join()) return bad('對象班級');
  if (['hunt', 'classwar', 'ranking'].includes(a.type) && (d.mk || '') !== a.mk) return bad('魔物');
  if (a.type === 'ranking' && d.metric !== a.metric) return bad('指標');
  if (a.type === 'boost' && d.what !== a.what) return bad('加倍什麼');
  if (a.type === 'sports') {
    if (d.stages.length !== a.stages.length) return '活動開始後不能加減階段，請另外開一個';
    if (d.stages.some((s, i) => i && s.n <= d.stages[i - 1].n)) return '場數要一階比一階多';
  }
  return '';
}

/**
 * 按儲存時、活動已經開始：擋掉不能改的，整理出要給老師確認的清單
 * @param {any} old   Firestore 原文件
 * @param {any} a     normalizeEvent(old)
 * @param {any} d     表單組出來的文件（會直接改：時間沒動就保留原本的秒數）
 * @param {(d: any) => any} norm
 * @returns {{ error: string, changes: string[], impact: string[] }}
 */
export function reviewEdit(old, a, d, norm, scores, L, now) {
  const none = { changes: [], impact: [] };
  /* 快取裡還是舊的 nw.js 時算不出影響：寧可不存，也不要給老師錯的數字 */
  if (!N.settleEvents || !N.classReached || !N.clsMatch || !N.WINDOW_MS || !N.KEEP_MS) return Object.assign({ error: '教師頁有更新，請重新整理網頁再改（這次沒有儲存）' }, none);
  /* 表單的時間只到分鐘：沒改就用原值，不然會被當成「改了時間」 */
  for (const k of ['startAt', 'endAt']) if (Math.floor(d[k] / 60000) === Math.floor(a[k] / 60000)) d[k] = a[k];
  if (d.endAt !== a.endAt && d.endAt <= now) return Object.assign({ error: '結束時間不能改到現在以前（要馬上結束請按「提早結束」）' }, none);
  /* 學生端結束超過 KEEP_MS 就把紀錄清掉（events-io.js sweep）：再延長，領過的人會重打重領 */
  if (d.endAt !== a.endAt && now - a.endAt > N.KEEP_MS) return Object.assign({ error: `這個活動結束超過 ${N.KEEP_MS / 86400000} 天了，不能延長（領過獎的人可能再領一次）。要再辦請按「再開一次」。` }, none);
  const b = norm(d);
  if (!b) return Object.assign({ error: '' }, none);
  if (old.result && rulesChanged(a, b)) return Object.assign({ error: '名次已經存檔（發過獎，或發獎做到一半），條件不能再改，只能改標題、說明、結束時間。要改條件請再開一個活動。' }, none);
  const locked = lockError(a, d);
  if (locked) return Object.assign({ error: locked }, none);
  const changes = editChanges(a, b, L);
  const rules = changes.some(t => !/^(標題|說明)/.test(t));
  return { error: '', changes, impact: rules ? editImpact(a, b, scores, now, L.sizes) : [] };
}
/* 比文件內容用：正式 Firestore 重讀回來的欄位順序不保證一樣，時間戳記是物件（可能是新的一個），轉成毫秒 */
const canon = v => {
  if (!v || typeof v !== 'object') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number' && typeof v.nanoseconds === 'number') return v.seconds * 1000 + Math.floor(v.nanoseconds / 1e6);
  return Array.isArray(v) ? v.map(canon) : Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])]));
};

/* 按確認後的讀寫。離線時 Firestore 的寫入不會回錯誤、只會一直等，老師要看得到「在存」與「太慢了」 */
export const SLOW = '網路很慢，請重新整理網頁看看有沒有存到';
export const within = (p, ms = 10000) => {
  let timer;
  return Promise.race([p, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(SLOW)), ms); })]).finally(() => clearTimeout(timer));
};
/* 鎖住表單的儲存與取消，回傳解鎖函式。slow：那次寫入可能晚一點才成功，儲存鈕不再打開，免得再存一次 */
export function saving(root) {
  const ok = root.querySelector('[data-submit]'), no = root.querySelector('[data-cancel]'), label = ok.textContent;
  ok.disabled = no.disabled = true; ok.textContent = '儲存中…';
  return slow => { ok.disabled = !!slow; no.disabled = false; ok.textContent = label; };
}

/* 按下確認後、寫入前再看一次重讀的文件：確認視窗開著時活動可能開始了、或在別的視窗被改掉。
   不重看的話，還沒開始的活動是整份覆蓋，鎖住的欄位、開始過記號、別處改的字都會被蓋掉。回錯誤文字，可以寫回 '' */
export function recheck(old, doc, started, { startedAt, joined, d, norm, scores, L }, now = Date.now()) {
  const moved = '活動剛剛有變化（開始了，或在別的地方被改過）。這次沒有儲存，請按「取消」，重新打開再改。';
  if (!doc || JSON.stringify(canon(doc)) !== JSON.stringify(canon(old))) return moved;
  const a = norm(doc);
  if (hasStarted(doc, Math.min(startedAt, a.startAt), joined, now) !== started) return moved;
  return started ? reviewEdit(doc, a, d, norm, scores, L, now).error : '';
}
/* 確認視窗裡的「改了什麼」。esc＝教師頁的 HTML 跳脫 */
export function reviewHtml(r, esc) {
  if (!r.impact.length) return '';
  const ul = list => `<ul style="margin:2px 0 6px;padding-left:1.2em">${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  return `<div class="note" data-changes><b>活動已經開始，這次改了：</b>${ul(r.changes)}<b>影響</b>${ul(r.impact)}<div data-cachenote>${esc(CACHE_NOTE)}</div></div>`;
}
