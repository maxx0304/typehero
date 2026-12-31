/* 舊世界教師控制台的畫面與按鈕。為什麼有這個檔：以前整個寫在 index.html 裡只是藏起來，學生按 F12 就看得到；
   現在 boot.js 的 tryAuth 確認是老師後才載入這個檔，關掉就從頁面拿走。 */
import { hydrateIcons } from './icons.js';
import { CFG, S } from './state.js';
import { $, setTxt, show, toast } from './ui.js';

const HTML = `<div id="teacher-modal" class="hidden fixed inset-0 z-[90] overflow-y-auto scrolly"
     style="background:rgba(9,8,18,.95)">
  <div class="max-w-5xl mx-auto p-4 py-8">
    <div class="flex items-center justify-between mb-5">
      <h2 class="text-2xl font-black flex items-center gap-2"><span class="ico-slot" data-ico="gear" data-ico-size="22"></span>教師控制台</h2>
      <button id="tc-close" class="px-4 py-2 rounded-lg border text-sm"
              style="border-color:var(--line)">關閉</button>
    </div>

    <div class="flex gap-2 mb-5 flex-wrap" id="tc-tabs">
      <button data-tab="battle"  class="tc-tab px-4 py-2 rounded-lg text-sm font-bold"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="play" data-ico-size="14"></span>比賽控制</span></button>
      <button data-tab="proof"   class="tc-tab px-4 py-2 rounded-lg text-sm font-bold"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="search" data-ico-size="14"></span>注音校對台</span></button>
      <button data-tab="scores"  class="tc-tab px-4 py-2 rounded-lg text-sm font-bold"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="chart" data-ico-size="14"></span>成績管理</span></button>
      <button data-tab="viz"     class="tc-tab px-4 py-2 rounded-lg text-sm font-bold"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="chart" data-ico-size="14"></span>班級數據圖</span></button>
    </div>

    <!-- ── 分頁：比賽控制 ── -->
    <div id="tab-battle" class="tc-panel">
      <!-- 雲端設定還是改版前存的，難度係數已被忽略改用 1.0，按一次儲存設定就會消失 -->
      <div id="tc-legacy-notice" class="hidden panel p-4 mb-4 text-sm"
           style="border-color:var(--gold);background:rgba(232,182,76,.12);color:var(--gold)">
        這學期的設定是舊版存的（難度係數 <span id="tc-legacy-old"></span>×），
        新版平衡已經改用 1.0× 起跳，個人難度會自動調整。
        按下面「儲存設定」一次就會把這則提示關掉。
      </div>
      <div class="panel p-6 mb-4">
        <div id="tc-state-banner" class="p-4 rounded-xl mb-5 text-center font-black text-lg"></div>
        <div class="flex gap-3 mb-5">
          <button id="tc-start" class="flex-1 py-4 rounded-xl font-black text-lg text-slate-900"
                  style="background:linear-gradient(90deg,#4ade80,#22c55e)"><span class="inline-flex items-center gap-2"><span class="ico-slot" data-ico="play" data-ico-size="18"></span>開始比賽（全班同步）</span></button>
          <button id="tc-stop" class="flex-1 py-4 rounded-xl font-black text-lg"
                  style="background:rgba(224,69,94,.2);border:1px solid var(--hp);color:#ff8a9c"><span class="inline-flex items-center gap-2"><span class="ico-slot" data-ico="stop" data-ico-size="18"></span>結束比賽</span></button>
        </div>
        <button id="tc-preview-result" class="w-full py-2.5 rounded-lg text-sm border mb-2"
                style="border-color:var(--line)">直接看結算畫面（測試用，不影響成績）</button>
        <button id="tc-reset-round" class="w-full py-2 rounded-lg text-sm border mb-2"
                style="border-color:var(--line)"><span class="inline-flex items-center gap-2"><span class="ico-slot" data-ico="reset" data-ico-size="15"></span>回到營地（清除開戰狀態，不刪成績）</span></button>
      </div>

      <div class="panel p-6 grid md:grid-cols-2 gap-5">
        <div>
          <label class="block text-xs mb-1" style="color:var(--dim)">比賽時間（秒）</label>
          <input id="tc-duration" type="number" value="180" min="30" max="3600"
                 class="w-full p-3 rounded-lg bg-transparent border font-bold" style="border-color:var(--line)">
          <p class="text-[11px] mt-1" style="color:var(--dim)">建議 180 秒（3 分鐘）</p>
        </div>
        <div>
          <label class="block text-xs mb-1" style="color:var(--dim)">難度係數（怪獸血量倍率）</label>
          <div class="flex items-center gap-3">
            <input id="tc-difficulty" type="range" min="0.3" max="3" step="0.1" value="1" class="flex-1">
            <span id="tc-diff-val" class="mono font-black w-12 text-right" style="color:var(--gold)">1.0×</span>
          </div>
          <p class="text-[11px] mt-1" style="color:var(--dim)">全班統一再乘一次；個人難度已經會自動調整，通常放 1.0 就好</p>
        </div>
        <div>
          <label class="block text-xs mb-1" style="color:var(--dim)">題目呈現模式</label>
          <select id="tc-mode" class="w-full p-3 rounded-lg bg-transparent border font-bold"
                  style="border-color:var(--line)">
            <option value="hanzi">中文模式（注音標在字的右側輔助）</option>
            <option value="zhuyin">注音模式（題目直接顯示注音符號，學生敲注音）</option>
          </select>
        </div>
        <div>
          <label class="block text-xs mb-1" style="color:var(--dim)">班內排行顯示人數</label>
          <input id="tc-ranklimit" type="number" value="10" min="3" max="60"
                 class="w-full p-3 rounded-lg bg-transparent border font-bold" style="border-color:var(--line)">
        </div>
        <div class="md:col-span-2">
          <label class="block text-xs mb-1" style="color:var(--dim)">可選年級 / 班級（逗號分隔）</label>
          <div class="grid grid-cols-2 gap-3">
            <input id="tc-grades" type="text" value="三年級,四年級,五年級,六年級"
                   class="w-full p-3 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
            <input id="tc-classes" type="text" value="1班,2班,3班,4班,5班,6班"
                   class="w-full p-3 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
          </div>
        </div>
        <div class="md:col-span-2">
          <label class="label block mb-2">新世界</label>
          <select id="tc-nwmode" class="w-full p-3 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
            <option value="all">全部開放（預設）</option>
            <option value="epic">只開放給歷史最高 LV8 以上的同學</option>
            <option value="closed">關閉（只有拿到通關密語的同學能進）</option>
          </select>
          <input id="tc-nwcode" type="text" autocomplete="off" placeholder="想換通關密語就在這裡輸入新的（留空＝不改）"
                 class="w-full mt-2 p-3 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
          <p class="mt-2 text-sm" style="color:var(--dim)">新世界預設全開，登入的同學都能進；這裡可以關閉。</p>
        </div>
        <div class="md:col-span-2">
          <label class="label block mb-2">🎁 序號禮物（學生在新世界按「🎁 序號」兌換）</label>
          <div class="flex gap-2 flex-wrap">
            <input id="tg-code" type="text" autocomplete="off" placeholder="新序號" class="flex-1 min-w-[120px] p-2 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
            <select id="tg-reward" class="p-2 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
              <option value="weapon:testblade">測試者之刃（黑色粒子）</option>
              <option value="coins:50">字元 ×50</option><option value="coins:200">字元 ×200</option><option value="potion:3">回復藥 ×3</option>
            </select>
            <input id="tg-max" type="number" min="0" placeholder="可領幾次（0＝不限）" class="w-40 p-2 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
            <input id="tg-note" type="text" placeholder="備註（例：五年級 3 班）" class="w-44 p-2 rounded-lg bg-transparent border text-sm" style="border-color:var(--line)">
            <button id="tg-add" class="btn btn-gold px-4 py-2 text-sm">新增序號</button>
          </div>
          <div id="tg-list" class="mt-2"></div>
          <p class="text-xs mt-1" style="color:var(--dim)">序號只存雜湊，新增後就看不到原本的字了，請自己記好（備註可以幫你分辨）。每位同學每組序號只能領一次。</p>
          <a id="tc-nwfb" href="teacher.html" target="_blank" rel="noopener" class="btn btn-ghost text-sm px-3 py-2 mt-3 inline-block">🛠 新世界管理頁（寄信、審回報、抓蟲榜）</a>
        </div>
        <div class="md:col-span-2">
          <button id="tc-save-cfg" class="w-full py-3 rounded-xl font-black text-slate-900"
                  style="background:var(--gold)">儲存設定並同步全班</button>
        </div>
      </div>
    </div>

    <!-- ── 分頁：注音校對台 ── -->
    <div id="tab-proof" class="tc-panel hidden">
      <div class="panel p-5 mb-4">
        <div class="flex items-start justify-between gap-4 mb-4 flex-wrap">
          <div>
            <p class="text-sm font-bold mb-1">逐字注音校對</p>
            <p class="text-xs leading-relaxed" style="color:var(--dim)">
              下面列出全部題庫的每一個字與注音。<span style="color:#ff8a9c">紅框</span>是破音字（同一個字有多種讀音），
              請優先檢查。<b>這個畫面是唯讀的</b>——要改注音請直接編輯
              <code class="px-1 rounded" style="background:var(--panel2)">assets/banks/*.json</code>，
              或按右邊匯出 Excel 離線核對。
            </p>
          </div>
          <div class="flex gap-2">
            <button id="proof-only-poly" class="px-3 py-2 rounded-lg text-xs border"
                    style="border-color:var(--line)">只看破音字</button>
            <button id="proof-export" class="px-3 py-2 rounded-lg text-xs border"
                    style="border-color:var(--line)"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="chart" data-ico-size="14"></span>匯出校對表</span></button>
          </div>
        </div>
        <div class="flex gap-4 text-xs mb-4 flex-wrap" style="color:var(--dim)">
          <span>總字數 <b id="proof-total" style="color:var(--ink)">0</b></span>
          <span>相異字 <b id="proof-uniq" style="color:var(--ink)">0</b></span>
          <span>破音字 <b id="proof-poly" style="color:#ff8a9c">0</b></span>
          <span>缺注音 <b id="proof-missing" style="color:var(--hp)">0</b></span>
        </div>
        <div id="proof-list" class="scrolly max-h-[26rem] overflow-y-auto space-y-4 pr-1"></div>
        <p id="proof-msg" class="text-xs mt-3" style="color:var(--dim)"></p>
      </div>
    </div>

    <!-- ── 分頁：成績管理 ── -->
    <div id="tab-scores" class="tc-panel hidden">
      <div class="panel p-5 mb-4">
        <!-- 篩選列：班級、搜尋、排序、層級，全部即時生效 -->
        <div class="flex gap-2 mb-3 flex-wrap items-center">
          <input id="sc-search" type="search" placeholder="查學生（姓名或座號）"
                 class="p-2 rounded-lg bg-transparent border text-sm" autocomplete="off"
                 style="border-color:var(--line);min-width:12rem">
          <select id="sc-filter" class="p-2 rounded-lg bg-transparent border text-sm"
                  style="border-color:var(--line)"><option value="">全部班級</option></select>
          <select id="sc-tier" class="p-2 rounded-lg bg-transparent border text-sm"
                  style="border-color:var(--line)">
            <option value="">全部層級</option>
            <option value="A">初階</option><option value="B">中階</option>
            <option value="C">高階</option><option value="D">大師</option>
          </select>
          <select id="sc-sort" class="p-2 rounded-lg bg-transparent border text-sm"
                  style="border-color:var(--line)">
            <option value="score">戰績分 高→低</option>
            <option value="wpm">打字速度 高→低</option>
            <option value="level">最高等級 高→低</option>
            <option value="kills">總擊倒 高→低</option>
            <option value="plays">場次 多→少</option>
            <option value="recent">最近上線</option>
            <option value="seat">班級＋座號</option>
            <option value="weak">最需要關心（戰績分 低→高）</option>
          </select>
          <button id="sc-refresh" class="px-3 py-2 rounded-lg text-sm border"
                  style="border-color:var(--line)"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="reset" data-ico-size="14"></span>重新整理</span></button>
          <button id="sc-export" class="px-3 py-2 rounded-lg text-sm font-bold"
                  style="background:rgba(74,222,128,.15);border:1px solid #4ade80;color:#4ade80"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="chart" data-ico-size="14"></span>匯出 Excel</span></button>
        </div>
        <p id="sc-count" class="text-xs mb-2" style="color:var(--dim)"></p>
        <div id="sc-table" class="scrolly max-h-[24rem] overflow-y-auto text-sm"></div>
        <div id="sc-detail" class="hidden mt-4"></div>
      </div>
      <div class="panel p-5" style="border-color:var(--hp)">
        <p class="text-sm font-bold mb-2" style="color:#ff8a9c">危險操作</p>
        <button id="sc-clear" class="w-full py-3 rounded-xl font-bold"
                style="background:rgba(224,69,94,.15);border:1px solid var(--hp);color:#ff8a9c">
          <span class="inline-flex items-center gap-2"><span class="ico-slot" data-ico="trash" data-ico-size="16"></span>清空所有成績紀錄</span></button>
        <p class="text-[11px] mt-2" style="color:var(--dim)">無法復原，請先匯出 Excel 備份</p>
      </div>
    </div>

    <!-- ── 分頁：班級數據圖 ── -->
    <div id="tab-viz" class="tc-panel viz hidden">
      <!-- 篩選列：一整排放在所有圖的上面，切一次全部跟著換 -->
      <div class="panel p-4 mb-4">
        <div class="flex items-end gap-4 flex-wrap">
          <div>
            <label class="block text-[11px] mb-1" style="color:var(--dim)">班級</label>
            <select id="viz-class" class="p-2 rounded-lg bg-transparent border text-sm font-bold"
                    style="border-color:var(--line);min-width:9rem"><option value="">全部班級</option></select>
          </div>
          <div>
            <label class="block text-[11px] mb-1" style="color:var(--dim)">指標</label>
            <div class="viz-seg" id="viz-metric" role="group">
              <button data-m="wpm"   aria-pressed="true">打字速度</button>
              <button data-m="acc"   aria-pressed="false">正確率</button>
              <button data-m="kills" aria-pressed="false">擊倒數量</button>
            </div>
          </div>
          <div>
            <label class="block text-[11px] mb-1" style="color:var(--dim)">取哪一筆</label>
            <div class="viz-seg" id="viz-scope" role="group">
              <button data-s="best" aria-pressed="true">歷史最佳</button>
              <button data-s="last" aria-pressed="false">最近一場</button>
            </div>
          </div>
          <div class="flex gap-2 ml-auto">
            <button id="viz-table-toggle" class="px-3 py-2 rounded-lg text-sm border"
                    style="border-color:var(--line)" aria-pressed="false">表格</button>
            <button id="viz-refresh" class="px-3 py-2 rounded-lg text-sm border"
                    style="border-color:var(--line)"><span class="inline-flex items-center gap-1.5"><span class="ico-slot" data-ico="reset" data-ico-size="14"></span>重新整理</span></button>
          </div>
        </div>
      </div>

      <div id="viz-empty" class="panel p-6 mb-4 hidden text-sm" style="color:var(--dim)"></div>

      <div id="viz-body">
        <div class="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4" id="viz-tiles"></div>

        <div class="panel p-5 mb-4">
          <div class="flex items-baseline justify-between gap-3 mb-1 flex-wrap">
            <h3 id="viz-hist-title" class="text-base font-black"></h3>
            <p id="viz-hist-sub" class="text-[11px]" style="color:var(--dim)"></p>
          </div>
          <div class="viz-plot" id="viz-hist">
            <div class="viz-tip" id="viz-hist-tip"></div>
          </div>
        </div>

        <div class="panel p-5 mb-4">
          <div class="flex items-baseline justify-between gap-3 mb-1 flex-wrap">
            <h3 id="viz-strip-title" class="text-base font-black"></h3>
            <p class="text-[11px]" style="color:var(--dim)">一個點一個學生，游標移上去看是誰</p>
          </div>
          <div class="viz-plot" id="viz-strip">
            <div class="viz-tip" id="viz-strip-tip"></div>
          </div>
        </div>

        <div id="viz-tables" class="hidden">
          <div class="panel p-5 mb-4">
            <h3 class="text-base font-black mb-2">區間人數表</h3>
            <div id="viz-bin-table"></div>
          </div>
          <div class="panel p-5">
            <h3 class="text-base font-black mb-2">個人數值表</h3>
            <div id="viz-person-table" class="scrolly max-h-[22rem] overflow-y-auto"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`;

function closeAdminPanel() { const el = $('teacher-modal'); if (el) el.remove(); }

/* A＝admin.js、load＝三個分頁的載入函式，都由 boot.js 傳進來：這裡直接 import 會加進舊世界的循環依賴 */
/** @param {any} A @param {{ proof: () => Promise<any>, scores: () => Promise<any>, viz: () => Promise<any> }} load */
export function openAdminPanel(A, load) {
  closeAdminPanel();
  document.body.insertAdjacentHTML('beforeend', HTML);
  hydrateIcons($('teacher-modal'));
  wire(A, load);
  show('teacher-modal', true);
  $('tc-duration').value   = CFG.duration;
  $('tc-difficulty').value = CFG.difficulty;
  $('tc-diff-val').textContent = CFG.difficulty.toFixed(1) + '×';
  $('tc-mode').value       = CFG.mode;
  $('tc-ranklimit').value  = CFG.rankLimit;
  $('tc-grades').value     = CFG.grades.join(',');
  $('tc-classes').value    = CFG.classes.join(',');
  $('tc-nwmode').value     = (CFG.nwMode === 'closed' || CFG.nwMode === 'epic') ? CFG.nwMode : 'all';
  $('tc-nwcode').value     = '';
  A.tgLoad();
  A.updateTeacherBanner();
  const showLegacy = !!CFG.legacyConfig && CFG.legacyDifficulty != null;
  show('tc-legacy-notice', showLegacy);
  if (showLegacy) setTxt('tc-legacy-old', CFG.legacyDifficulty.toFixed(1));
  A.switchTab('battle');
}

function wire({ switchTab, startRound, stopRound, resetRound, previewResult, saveConfig, tgAdd, tgDel }, load) {
  $('tc-close').addEventListener('click', closeAdminPanel);

  [...document.querySelectorAll('.tc-tab')].forEach(b =>
    b.addEventListener('click', () => switchTab(b.dataset.tab)));

  $('tc-difficulty').addEventListener('input', e =>
    $('tc-diff-val').textContent = (+e.target.value).toFixed(1) + '×');
  $('tc-start').addEventListener('click', startRound);
  $('tc-stop').addEventListener('click', stopRound);
  $('tc-reset-round').addEventListener('click', resetRound);
  $('tc-preview-result').addEventListener('click', previewResult);
  $('tc-save-cfg').addEventListener('click', saveConfig);
  $('tg-add').addEventListener('click', tgAdd);
  $('tg-list').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) tgDel(d.dataset.del); });
  /* 教師三個分頁（校對／成績／數據圖，共約 35KB）學生用不到，按下去才載該模組 */
  const onProof = fn => () => load.proof().then(m => m[fn]()).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
  const onScores = fn => () => load.scores().then(m => m[fn]()).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
  const onViz = fn => () => load.viz().then(m => m[fn]()).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
  $('proof-only-poly').addEventListener('click', onProof('togglePolyFilter'));
  $('proof-export').addEventListener('click', onProof('exportProofSheet'));
  $('sc-refresh').addEventListener('click', onScores('loadScores'));
  $('sc-export').addEventListener('click', onScores('exportScoresExcel'));
  $('sc-clear').addEventListener('click', onScores('clearScores'));
  /* 成績管理的篩選列：任何一個動了就重畫，不用按套用 */
  ['sc-filter', 'sc-tier', 'sc-sort'].forEach(id =>
    $(id).addEventListener('change', onScores('renderScores')));
  $('sc-search').addEventListener('input', onScores('renderScores'));

  /* 班級數據圖：篩選列上的每個控制項都重畫同一份資料 */
  $('viz-class').addEventListener('change', onViz('renderViz'));
  $('viz-refresh').addEventListener('click', () => { S.scoreCache = []; onViz('buildViz')(); });
  const segPick = (wrapId, key) => [...$(wrapId).children].forEach(b =>
    b.addEventListener('click', () => {
      [...$(wrapId).children].forEach(x => x.setAttribute('aria-pressed', x === b));
      load.viz().then(m => { m.VIZ[key] = b.dataset.m || b.dataset.s; m.renderViz(); }).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
    }));
  segPick('viz-metric', 'metric');
  segPick('viz-scope', 'scope');
  $('viz-table-toggle').addEventListener('click', e => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', on);
    e.currentTarget.style.background = on ? 'var(--panel3)' : 'transparent';
    show('viz-tables', on);
  });
}
