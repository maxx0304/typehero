/* 活動的預設值與教師頁「新增活動」的範本。 */
/* ── 活動（docs/SPEC-TEACHER-ADMIN.md §4） ──
   預設值來自 tools/nw-sim/events.mjs（node tools/nw-sim/events.mjs）：
   咕咕鳥★1 單場勝率平均約 87%；「一週一節課、一節平均打 2 場」兩週的話，打倒 3 隻的人約 58%，
   平均打 3 場約 76%；打倒 5 隻約 18%／47%；打倒 10 隻幾乎沒人（3%）。
   所以：班級挑戰 每人 3 隻、全班 50% 達標（原本規格的 60% 在平均 2 場的班會卡住）、兩週；
   限時討伐的數量範本用 5 隻不用 10 隻。 */
export const EVENT_DEFAULTS = {
  days: 14,
  boost: { mul: 2, what: 'exp' },
  hunt: { goal: 5, minStar: 1 },
  classwar: { per: 3, goalPct: 50 },
  ranking: { minRuns: 3 },
  /* 全校運動會：階段獎勵的場數門檻（老師 2026-12-21：5／10／15／30 場，綠／藍／紫／橙隨機裝備箱；門檻在教師頁可調） */
  sports: { stages: [5, 10, 15, 30], colors: ['green', 'blue', 'purple', 'orange'], maxStages: 5 }
};

export const IMPROVE_SANE_MAX = 60;

/* 教師頁「新增活動」的範本（SPEC §4.4）。days＝從開始算幾天；fields 是 mg_events 文件的其他欄位。
   不做「週末加倍」：學生在學校上課才玩，週末加倍只對家裡能玩的人有利。 */
export const EVENT_TEMPLATES = [
  { id: 'boost_exp', name: '本週電腦課經驗加倍', days: 7,
    fields: { type: 'boost', title: '本週經驗加倍', desc: '這個星期打贏魔物，獵人經驗變 2 倍！', mul: 2, what: 'exp' } },
  { id: 'hunt_coo', name: '咕咕鳥大量出沒（打 5 隻）', days: 14,
    fields: { type: 'hunt', title: '咕咕鳥大量出沒', desc: '草原跑出好多咕咕鳥！打倒 5 隻就有獎勵。', mk: 'coo', minStar: 1, goal: 5, items: [{ type: 'coins', n: 100 }] } },
  { id: 'classwar', name: '班級挑戰（兩週）', days: 14,
    fields: { type: 'classwar', title: '全班一起打咕咕鳥', desc: '每個人打倒 3 隻咕咕鳥。全班有一半的人做到，大家都有獎勵！', mk: 'coo', minStar: 1, per: 3, goalPct: 50, items: [{ type: 'coins', n: 100 }] } },
  { id: 'rank_improve_frog', name: '進步獎：泡泡蛙', days: 14,
    fields: { type: 'ranking', metric: 'improve', title: '進步獎：泡泡蛙', desc: '比你以前的紀錄快越多越厲害！打泡泡蛙，至少打 2 場。每個人都有機會。', mk: 'frog', minStar: 1 } },
  { id: 'rank_kills_coo', name: '討伐王：咕咕鳥', days: 14,
    fields: { type: 'ranking', metric: 'kills', title: '討伐王：咕咕鳥', desc: '看誰打倒最多隻咕咕鳥！', mk: 'coo', minStar: 1 } },
  { id: 'rank_acc', name: '神準手', days: 14,
    fields: { type: 'ranking', metric: 'acc', title: '神準手', desc: '打得又穩又準！至少打 3 場，看平均正確率。', minRuns: 3 } },
  /* 運動會：打贏魔物的場數發階段獎（不限魔物、不限區域；菁英也算，一場一次）。stages＝[{ n 場數, items 獎勵 }]，每階各領一次 */
  { id: 'sports', name: '全校運動會（打怪場數發裝備箱）', days: 14,
    fields: { type: 'sports', title: '全校運動會', desc: '運動會開跑！活動期間打贏魔物（任何魔物、任何區域都算），累積場數就能領隨機裝備箱：5 場綠色、10 場藍色、15 場紫色、30 場橙色！',
      mk: '', minStar: 1, stages: [{ n: 5, items: [{ type: 'gearbox', key: 'green' }] }, { n: 10, items: [{ type: 'gearbox', key: 'blue' }] }, { n: 15, items: [{ type: 'gearbox', key: 'purple' }] }, { n: 30, items: [{ type: 'gearbox', key: 'orange' }] }] } }
];
