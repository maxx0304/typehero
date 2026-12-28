/* 活動開始後改要求（老師 2026-12-28：除了類型都能改）的純計算：階段的固定鍵、改了什麼、影響多少人、要寫進 Firestore 的欄位。
   為什麼另開一支：tab-events.js 已經很大；這裡不碰畫面與 Firebase，node 可以直接測。 */
/* 階段的已領記號靠鍵 k。舊活動沒有 k，用的是順序（got:[0,1]），所以補上的 k 就是順序，才不會重領或漏領 */
export const keyedStages = stages => stages.map((s, i) => Object.assign({}, s, { k: s.k !== undefined ? s.k : i }));
let seq = 0;
const newKey = () => 'n' + Date.now().toString(36) + (seq++).toString(36);
/* 在第 i 階後面插一階（直接改陣列）。新階用沒出現過的鍵：刪掉的鍵不重用，不然領過舊階的人會領不到新階 */
export function addStage(stages, i) {
  stages.splice(0, stages.length, ...keyedStages(stages));
  const a = +stages[i].n, b = stages[i + 1] ? +stages[i + 1].n : 0;
  stages.splice(i + 1, 0, { n: b ? Math.floor((a + b) / 2) : a + 5, items: [], k: newKey() });
}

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
 * @param {{ mkName: Function, itemLabel: Function, fmtT: Function, clsShort: Function, metricName: Record<string, string> }} L
 * @returns {string[]}
 */
export function editChanges(a, b, L) {
  const prize = items => (items || []).map(L.itemLabel).join('、') || '（沒有）';
  const mon = v => v ? L.mkName(v) : '不指定魔物';
  const who = c => c.length ? c.map(L.clsShort).join('、') : '全校';
  const out = [], same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const add = (name, x, y) => { if (x !== y) out.push(`${name}：${x} → ${y}`); };
  add('標題', a.title, b.title);
  if (a.desc !== b.desc) out.push('說明：有修改');
  add('開始時間', L.fmtT(a.startAt), L.fmtT(b.startAt));
  add('結束時間', L.fmtT(a.endAt), L.fmtT(b.endAt));
  if (norm(a, 'cls') !== norm(b, 'cls')) add('對象班級', who(a.cls), who(b.cls));
  if (a.type === 'boost') { add('倍數', '×' + a.mul, '×' + b.mul); add('加倍什麼', a.what === 'coins' ? '字元' : '獵人經驗', b.what === 'coins' ? '字元' : '獵人經驗'); }
  if (a.type === 'ranking') add('指標', L.metricName[a.metric], L.metricName[b.metric]);
  if (a.type !== 'boost' && a.type !== 'sports') { add('魔物', mon(a.mk), mon(b.mk)); add('最低星級', '★' + a.minStar, '★' + b.minStar); }
  if (a.type === 'hunt') add('要打倒', String(a.goal), String(b.goal));
  if (a.type === 'classwar') { add('每人要打倒', String(a.per), String(b.per)); add('全班達標比例', a.goalPct + '%', b.goalPct + '%'); }
  if (a.metric === 'acc' || b.metric === 'acc') add('至少打幾場', String(a.minRuns), String(b.minRuns));
  if (a.type === 'hunt' || a.type === 'classwar') add('獎勵', prize(a.items), prize(b.items));
  if (a.type === 'sports') {
    const A = keyedStages(a.stages), B = keyedStages(b.stages), of = s => `${s.n} 場（${prize(s.items)}）`;
    B.forEach(s => { const o = A.find(x => x.k === s.k); if (!o) out.push(`新增一階：${of(s)}`); else if (o.n !== s.n || !same(o.items, s.items)) out.push(`階段：${of(o)} → ${of(s)}`); });
    A.filter(o => !B.some(s => s.k === o.k)).forEach(o => out.push(`刪掉一階：${of(o)}`));
  }
  return out;
}

/**
 * 給老師看的影響說明（一句一條）
 * @param {any} a 改之前
 * @param {any} b 改之後
 * @param {any[]} scores loadScores() 的列
 * @returns {string[]}
 */
export function editImpact(a, b, scores) {
  const rows = scores.map(s => ({ cls: s.className, st: s.raw && s.raw.nw && s.raw.nw.ev ? s.raw.nw.ev[b.id] : null, evDone: (s.raw && s.raw.nwEvDone) || [] })).filter(x => x.st && x.st.n >= 1);
  const count = f => rows.filter(f).length, mine = x => !b.cls.length || b.cls.includes(x.cls);
  const out = ['已經累積的進度都保留；已經領到的獎不收回，也不會再領一次。'];
  const later = '下次進村、開佈告欄或打完一場';
  if (b.type === 'boost') out.push('之後打贏的場次照新的倍數算；已經拿到的不變。');
  if (b.type === 'hunt') out.push(`目前 ${count(x => x.st.done)} 人已經領過（不受影響）；${count(x => mine(x) && !x.st.done && x.st.n >= b.goal)} 人改完就達標，${later}就會領到。`);
  if (b.type === 'classwar') {
    const reached = x => x.evDone.includes(b.id + '|' + x.cls);
    out.push(`目前 ${count(reached)} 人已達標、${count(x => x.st.cw)} 人領過全班獎（不受影響）；${count(x => mine(x) && !reached(x) && x.st.n >= b.per)} 人改完就達標，要等他們${later}才會算進全班達標率。`);
  }
  if (b.type === 'sports') {
    const old = keyedStages(a.stages), got = (x, k) => Array.isArray(x.st.got) && x.st.got.includes(k);
    keyedStages(b.stages).forEach((s, i) => out.push(`第 ${i + 1} 階（${s.n} 場）：已領 ${count(x => got(x, s.k))} 人、改完可領 ${count(x => mine(x) && !got(x, s.k) && x.st.n >= s.n)} 人${old.some(o => o.k === s.k) ? '' : '（新加的階）'}。`));
    out.push(`可領的人${later}就會領到。`);
  }
  if (b.type === 'ranking') {
    out.push(`目前 ${rows.length} 人參加。`);
    if (a.metric !== b.metric || a.mk !== b.mk || a.minStar !== b.minStar) {
      out.push(b.metric === 'kills' ? '打倒的隻數保留（改之前打的也算）。'
        : b.metric === 'acc' ? (a.metric === 'acc' ? '累積的正確率保留（改之前打的也算）。' : '正確率從現在開始累積。')
          : '原本的分數不算了，要從改的這一刻重新打。');
    }
    if (a.metric !== b.metric || a.mk !== b.mk || a.minStar !== b.minStar || raisedRuns(a, b)) out.push('學生的榜上要等他上線才會出現新分數；發獎名單一律照新的規則算每一個人。');
  }
  if (norm(a, 'cls') !== norm(b, 'cls') && b.cls.length) out.push('被移出對象的班級會看不到這個活動；他們的進度留著，加回來就還在。');
  if (a.mk !== b.mk && b.type !== 'ranking') out.push('換魔物前打的場數照樣算數，之後只算新的魔物。');
  return out;
}

/* 學生端的活動清單只在進新世界、開佈告欄時重讀，快取 60 秒（svc/events-io.js） */
export const CACHE_NOTE = '學生重新整理網頁，或 1 分鐘後打開佈告欄，就會看到新要求；一直在打怪、沒開佈告欄的人，要打開一次才換。';

const raisedRuns = (a, b) => b.metric === 'acc' && b.minRuns > a.minRuns;

/* 進行中活動要用 update（set 會洗掉 awarded、result、clsSize）。update 不會清掉沒寫的欄位，所以「不指定魔物」要明寫空字串。
   指標／魔物／星級改了，分數版次 sv 加 1（core/ranking/ev-score.js）。神準手調高場數也要加：
   不然榜單查詢的前 10 名會被「場數不夠」的舊分數佔滿，夠格的人排不進來 */
export function editPatch(oldDoc, oldEv, d) {
  const { type, ...p } = d;   // 類型不寫（不能改）
  if (d.type === 'ranking') {
    p.mk = d.mk || '';
    if (oldEv.metric !== d.metric || oldEv.mk !== p.mk || oldEv.minStar !== d.minStar || raisedRuns(oldEv, d)) p.sv = (+oldDoc.sv || 0) + 1;
  }
  return p;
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
  /* 表單的時間只到分鐘：沒改就用原值，不然會被當成「改了時間」 */
  for (const k of ['startAt', 'endAt']) if (Math.floor(d[k] / 60000) === Math.floor(a[k] / 60000)) d[k] = a[k];
  if (d.endAt !== a.endAt && d.endAt <= now) return Object.assign({ error: '結束時間不能改到現在以前（要馬上結束請按「提早結束」）' }, none);
  const b = norm(d);
  if (!b) return Object.assign({ error: '' }, none);
  if (old.result && rulesChanged(a, b)) return Object.assign({ error: '名次已經存檔（發過獎，或發獎做到一半），條件不能再改，只能改標題、說明、結束時間。要改條件請再開一個活動。' }, none);
  const changes = editChanges(a, b, L);
  const rules = changes.some(t => !/^(標題|說明)/.test(t));
  return { error: '', changes, impact: rules ? editImpact(a, b, scores) : [] };
}
/* 確認視窗裡的「改了什麼」。esc＝教師頁的 HTML 跳脫 */
export function reviewHtml(r, esc) {
  if (!r.impact.length) return '';
  const ul = list => `<ul style="margin:2px 0 6px;padding-left:1.2em">${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  return `<div class="note" data-changes><b>活動已經開始，這次改了：</b>${ul(r.changes)}<b>影響</b>${ul(r.impact)}<div data-cachenote>${esc(CACHE_NOTE)}</div></div>`;
}
