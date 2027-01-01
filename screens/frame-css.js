/* 介面範本（大、中、小）外殼的版面。尺寸與按鈕位置全部寫死在這裡，畫面資料碰不到，按鈕才不會換一個畫面就跑掉。
   數字照 docs/UI-ART-SPEC.md「介面範本」；tools/browser-test/frame.test.js 會量座標。 */
const step = n => `polygon(0 ${n}px,${n}px ${n}px,${n}px 0,calc(100% - ${n}px) 0,calc(100% - ${n}px) ${n}px,100% ${n}px,100% calc(100% - ${n}px),calc(100% - ${n}px) calc(100% - ${n}px),calc(100% - ${n}px) 100%,${n}px 100%,${n}px calc(100% - ${n}px),0 calc(100% - ${n}px))`;
/* 置中在單數寬度會落在 .5，像素邊會糊，所以往下取整；不認得 round() 的舊瀏覽器用上一行的置中 */
const mid = (size, gap) => `calc(50% - min(${size}px,100% - ${gap}px)/2)`;
const down = v => `round(down,${v},1px)`;

export const FRAME_CSS = `
.nwf{position:fixed;inset:0;z-index:80;background:rgba(9,8,18,.92);color:var(--ui-ink);font-size:var(--ui-f4);font-weight:600;line-height:1.5}
.nwf:focus{outline:0}
/* 中、小是疊在別的視窗上的（信箱、背包、佈告欄最高 98）；大範本是一整頁，維持 80 */
.nwf-pop{z-index:99}
.nwf-box{position:absolute;display:grid;grid-template-columns:minmax(0,1fr);box-sizing:border-box;background:var(--ui-bg);border:4px solid var(--ui-edge);box-shadow:inset 0 0 0 2px var(--ui-ink),inset 0 0 0 4px var(--ui-frame);clip-path:${step(4)}}
.nwf-L{inset:12px 12px 18px;max-width:1440px;margin:0 auto;grid-template-rows:52px 48px minmax(0,1fr) 60px}
.nwf-M,.nwf-S{grid-template-rows:52px minmax(0,1fr) 60px}
.nwf-M{width:min(760px,calc(100% - 24px));height:min(560px,calc(100% - 36px));left:${mid(760, 24)};top:${mid(560, 36)}}
.nwf-S{width:min(520px,calc(100% - 24px));height:min(300px,calc(100% - 36px));left:${mid(520, 24)};top:${mid(300, 36)}}
@supports (left:round(down,1px,1px)){.nwf-M{left:${down(mid(760, 24))};top:${down(mid(560, 36))}}.nwf-S{left:${down(mid(520, 24))};top:${down(mid(300, 36))}}}
.nwf-head{grid-area:1/1;position:relative;display:flex;align-items:center;gap:10px;padding:4px 132px 0 12px;min-width:0}
.nwf-ic{font-size:26px;width:32px;flex:none;text-align:center}
.nwf-t{font-size:var(--ui-f1);font-weight:900;line-height:1.4;color:var(--ui-gold-tx);text-shadow:3px 3px 0 var(--ui-edge);white-space:nowrap}
.nwf-coin{margin-left:auto;font-weight:900;white-space:nowrap;color:var(--ui-gold-tx)}
.nwf-short{display:none}
.nwf-btn,.nwf-tab,.nwf-sw button{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;margin:0;font-family:inherit;font-size:var(--ui-f4);font-weight:900;line-height:1.2;color:var(--ui-ink);white-space:nowrap;background:var(--ui-btn);border:3px solid var(--ui-edge);cursor:pointer}
.nwf-btn{height:44px;padding:0 4px;box-shadow:inset 0 -4px 0 var(--ui-btn-lo),inset 0 3px 0 var(--ui-frame);clip-path:${step(3)}}
.nwf-btn:hover,.nwf-tab:hover,.nwf-sw button:hover{filter:brightness(1.2)}
.nwf-btn.gold{background:var(--ui-gold);color:#2a1a00;box-shadow:inset 0 -4px 0 #b4731a,inset 0 3px 0 #ffe9a8}
.nwf-btn.bad{background:var(--ui-bg);color:var(--ui-red-tx);box-shadow:inset 0 0 0 2px var(--ui-red)}
.nwf-btn[aria-disabled="true"]{background:#2a2450;color:var(--ui-mute);box-shadow:none;cursor:not-allowed;filter:none}
/* 焦點框畫在按鈕裡面：clip-path 會把外框切掉 */
.nwf-btn:focus-visible,.nwf-tab:focus-visible,.nwf-sw button:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-6px}
.nwf-btn.gold:focus-visible{outline-color:var(--ui-edge)}
.nwf-btn[aria-disabled="true"]:focus-visible{outline-color:var(--ui-ink)}
.nwf-btn[data-frame-close]{position:absolute;right:12px;top:8px;width:104px;height:36px}
.nwf-tabs{grid-area:2/1;position:relative;z-index:1;display:flex;align-items:flex-end;gap:6px;padding:0 22px;margin-bottom:-3px;min-width:0}
.nwf-tab{position:relative;min-width:104px;height:40px;padding:0 12px;border-bottom:0;color:var(--ui-mute)}
.nwf-tab[aria-selected=true]{height:46px;background:var(--ui-in);color:var(--ui-gold-tx);box-shadow:inset 0 4px 0 var(--ui-gold)}
.nwf-tab i{font-style:normal;font-size:var(--ui-f5);line-height:20px;padding:0 5px;background:var(--ui-edge);color:var(--ui-gold-tx)}
.nwf-dot{position:absolute;right:-6px;top:-6px;width:10px;height:10px;background:var(--ui-red);border:2px solid var(--ui-edge)}
.nwf-say2{align-self:center;color:var(--ui-mute);font-size:var(--ui-f5)}
.nwf-sws{grid-area:2/1;justify-self:end;align-self:center;z-index:2;display:flex;gap:10px;padding-right:22px}
.nwf-sws:empty{display:none}
.nwf-sw{display:flex;align-items:center;height:42px;box-sizing:border-box;background:var(--ui-in);border:3px solid var(--ui-edge);font-weight:900;font-size:var(--ui-f5);white-space:nowrap}
.nwf-sw em{font-style:normal;color:var(--ui-mute);padding:0 8px;font-weight:700}.nwf-sw b{min-width:84px;text-align:center}
.nwf-sw button{flex:none;width:36px;height:36px;padding:0;border:0;box-shadow:inset 0 -3px 0 var(--ui-btn-lo),inset 0 2px 0 var(--ui-frame)}
.nwf-body{grid-area:3/1;position:relative;min-height:0;min-width:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;margin:0 12px;padding:12px;box-sizing:border-box;background:var(--ui-in);border:3px solid var(--ui-edge);box-shadow:inset 0 0 0 2px var(--ui-line)}
.nwf-body:focus-visible{outline:3px solid var(--ui-gold);outline-offset:-6px}
.nwf-ft{grid-area:4/1;position:relative;min-width:0}
.nwf-M .nwf-body,.nwf-S .nwf-body{grid-area:2/1}.nwf-M .nwf-ft,.nwf-S .nwf-ft{grid-area:3/1}.nwf-M .nwf-sws,.nwf-S .nwf-sws{grid-area:2/1;align-self:start;justify-self:stretch;justify-content:flex-end;padding:8px 24px 0}
.nwf-M .has-sw,.nwf-S .has-sw{padding-top:52px}
.nwf-ft .nwf-btn{position:absolute;bottom:6px}
.nwf-ft [data-fmain]{right:12px;width:160px}
.nwf-ft [data-fsec="0"]{right:184px;width:130px}.nwf-ft [data-fsec="1"]{right:326px;width:130px}
.nwf-ft [data-fdanger]{left:12px;width:130px}
.nwf-ft [data-fmore]{display:none}
.nwf-say{position:absolute;left:12px;right:184px;bottom:6px;height:44px;display:flex;align-items:center;overflow:hidden;font-size:var(--ui-f5);line-height:1.35}
.s1 .nwf-say{right:326px}.s2 .nwf-say{right:468px}.dg .nwf-say{left:154px}
@media (min-width:1600px){.nwf-body{font-size:19px}}
/* 分頁列放不下分頁加切換條的寬度：切換條改到內容區第一排（跟手機一樣） */
/* 那一排要有底色：內容往上捲時才不會從切換條旁邊露出來 */
@media (max-width:1019px){.nwf-L .nwf-sws{grid-area:3/1;align-self:start;justify-self:stretch;justify-content:flex-end;margin:5px 17px 0;padding:6px 7px 6px;background:var(--ui-in)}.nwf-L .has-sw{padding-top:58px}}
/* 手機：關閉、主要一樣靠右；第二顆次要收進「⋯」，說明另外一排。按鈕寬用 vw 縮，390 寬時剛好是 160／124／44 */
@media (max-width:699px){
.nwf-L,.nwf-M{inset:6px 6px 18px;width:auto;height:auto;max-width:none;margin:0}
.nwf-L{grid-template-rows:52px 46px minmax(0,1fr) 92px}.nwf-M,.nwf-S{grid-template-rows:52px minmax(0,1fr) 92px}
.nwf-S{width:calc(100% - 24px);left:12px;height:min(340px,calc(100% - 24px));top:${mid(340, 24)}}
.nwf-head{padding:4px 98px 0 8px;gap:6px}.nwf-t{font-size:var(--ui-f2)}
.nwf-long{display:none}.nwf-short{display:inline}
.nwf-btn[data-frame-close]{right:6px;width:84px}
.nwf-tabs{padding:0 10px;gap:3px}.nwf-tab{flex:1;min-width:0;padding:0 2px;height:38px}.nwf-tab[aria-selected=true]{height:44px}
.nwf-tab i{position:absolute;right:-3px;top:-8px;z-index:2}
.nwf-say2{line-height:1.3}
.nwf-body{margin:0 6px;padding:8px}
.nwf-L .nwf-sws{margin:5px 11px 0;padding:4px 3px 6px}
.nwf-sws{gap:6px}.nwf-sw{flex:1;min-width:0}.nwf-sw em{padding:0 4px}.nwf-sw b{flex:1;min-width:0}.nwf-sw button{width:40px}
.nwf-ft [data-fmain]{right:6px;width:min(160px,41vw)}
.nwf-ft [data-fsec="0"]{right:calc(14px + min(160px,41vw));width:min(124px,31.8vw)}
.nwf-ft [data-fsec="1"]{display:none}
.nwf-ft.open .nwf-say{visibility:hidden}
.nwf-ft.open [data-fsec="1"]{display:inline-flex;right:calc(14px + min(160px,41vw));width:min(124px,31.8vw);bottom:54px;z-index:2}
.nwf-ft [data-fmore]{display:inline-flex;right:calc(22px + min(160px,41vw) + min(124px,31.8vw));width:min(44px,11.2vw);padding:0}
.nwf-ft [data-fdanger]{left:6px;width:min(124px,31.8vw)}
.nwf-say{left:10px!important;right:10px!important;bottom:54px;height:34px;line-height:1.15}
}
/* 兩個切換條擠在很窄的手機上：拿掉名稱只留內容，不然地區名字被切掉 */
@media (max-width:420px){.nwf-sw:not(:only-child) em{display:none}}
/* ◀ ▶ 要留 40px 寬，360 以下兩個並排字會被切：改成上下兩列，名稱放得回來 */
@media (max-width:374px){.nwf-sws{flex-direction:column}.nwf-sws .nwf-sw{flex:none}.nwf-sws .nwf-sw:not(:only-child) em{display:inline}.nwf-box .has-sw2{padding-top:106px}}
/* 提示條原本貼在畫面最下面，會蓋住右下的按鈕、擋住點擊：外殼開著時抬到動作列上面 */
body:has(>.nwf) #toast{bottom:86px;pointer-events:none}
@media (max-width:699px){body:has(>.nwf) #toast{bottom:118px}}
/* 中、小的動作列不在畫面底部，提示條的位置另外算；外殼跟提示條同是 99 而且排在後面，要抬高才看得到 */
body:has(>.nwf-pop) #toast{z-index:100}
body:has(>.nwf>.nwf-M) #toast{bottom:calc(50% - min(560px,100% - 36px)/2 + 72px)}
@media (min-width:700px) and (min-height:760px){body:has(>.nwf>.nwf-M) #toast{bottom:18px}}
body:has(>.nwf>.nwf-S) #toast{bottom:18px}
@media (max-height:479px){body:has(>.nwf>.nwf-S) #toast{bottom:calc(50% - min(300px,100% - 36px)/2 + 72px)}}
@media (max-width:699px){body:has(>.nwf>.nwf-M) #toast{bottom:118px}}
/* 收到禮物：圖在左、字在右；圖的晃動跟著下面的減少動態效果一起停 */
.nwf-gift{display:flex;align-items:center;gap:16px;min-height:100%}
.nwf-gift>div:last-child{min-width:0}
.nwf-gift b{display:block;font-size:var(--ui-f3);color:var(--ui-gold-tx);line-height:1.4}
.nwf-gift p{margin:6px 0 0}
.nwf-pic{flex:none;animation:nwfPop .5s ease-out}
.nwf-pic [data-ico]{position:relative;display:flex;align-items:center;justify-content:center;min-width:90px;min-height:90px;animation:nwfBob 1.4s ease-in-out infinite}
.nwf-pic .bxi{aspect-ratio:68/60}
@keyframes nwfPop{0%{transform:scale(.4) rotate(-8deg)}60%{transform:scale(1.12) rotate(3deg)}100%{transform:scale(1) rotate(0)}}
@keyframes nwfBob{50%{transform:translateY(-6px)}}
.nwf-intro{margin:0;line-height:1.6}
/* 小視窗、兌換券的內容零件 */
.nwf-note{margin:0 0 8px;font-size:var(--ui-f5);color:var(--ui-mute)}
.nwf-note b{color:var(--ui-ink)}
.nwf-in{display:block;width:100%;box-sizing:border-box;height:44px;padding:0 10px;font-family:inherit;font-size:var(--ui-f3);font-weight:900;color:var(--ui-ink);background:var(--ui-bg);border:3px solid var(--ui-frame)}
.nwf-in:focus{outline:3px solid var(--ui-gold);outline-offset:-3px}
.nwf-pin{width:180px;margin:0 auto;text-align:center;letter-spacing:.3em;font-size:28px}.nwf-pin+.nwf-err{text-align:center}
.nwf-err{margin:4px 0;min-height:1.5em;font-size:var(--ui-f5);color:var(--ui-red-tx)}
.nwf-sub{font-size:var(--ui-f5);font-weight:900;color:var(--ui-gold-tx)}
.nwf-side{display:flex;align-items:center;gap:14px}
.nwf-side>div:last-child{flex:1;min-width:0}
.nwf-side p{margin:4px 0}
.nwf-art{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px}
.nwf-art canvas{display:block;image-rendering:pixelated}
.nwf-mid{text-align:center}.nwf-mid p{margin:8px 0 0}
.nwf-two{display:grid;grid-template-columns:1fr 1fr;gap:4px 6px;margin-bottom:8px}
.nwf-two>div{padding:2px 8px;font-size:var(--ui-f5);line-height:1.35;background:var(--ui-bg);border:2px solid var(--ui-line)}
.nwf-rows{display:grid;gap:6px}
.nwf-rows>div{display:flex;justify-content:space-between;gap:8px;padding:4px 8px;background:var(--ui-bg);border:2px solid var(--ui-line)}
.nwf-rows small{font-size:var(--ui-f5);color:var(--ui-gold-tx);text-align:right}
.nwf-opts{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
.nwf-opt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;margin:0;padding:6px;min-height:44px;font-family:inherit;font-size:var(--ui-f5);font-weight:700;line-height:1.35;color:var(--ui-ink);background:var(--ui-bg);border:3px solid var(--ui-edge);cursor:pointer}
.nwf-opt[aria-pressed="true"]{border-color:var(--ui-gold);box-shadow:inset 0 0 0 2px var(--ui-gold)}
.nwf-opt:focus-visible{outline:3px solid var(--ui-ink);outline-offset:-7px}
.nwf-opt em{font-style:normal;color:var(--ui-gold-tx)}
.nwf-opt small{font-size:var(--ui-f5);color:var(--ui-mute)}
/* 任務「完成了」分頁的列不能點：跟支線的卡一樣是平的（layout-css 的預設有框） */
.nwf .nwq-drow{border-color:transparent;box-shadow:none;cursor:default}
@media (prefers-reduced-motion:reduce){.nwf,.nwf *{transition:none!important;animation:none!important}}
`;

export function ensureFrameCss() {
  if (document.getElementById('nw-frame-css')) return;
  const st = document.createElement('style'); st.id = 'nw-frame-css'; st.textContent = FRAME_CSS; document.head.appendChild(st);
}
