/* 寬版村莊、任務條、背包、委託板與全螢幕面板的版面 CSS。放在這裡是因為只蓋版面、不動各畫面自己的檔。 */
export const LAYOUT_CSS = `
/* 寬版畫面：app/nw.js 的 setView 對 hub、board 用 .nwv-wide 取代 max-w-5xl */
#nw-root>.nwv-wide{max-width:1600px;margin:0 auto;padding:10px 12px 8px}
#nw-root>.nwv-wide[data-view="board"]{max-width:1500px}
/* 村莊：整頁鎖住不捲動，標題列＋任務條照原高，地圖吃掉剩下的高度，隨視窗縮放（老師 2026-12-17） */
#nw-root:has(>.nwv[data-view="hub"]){overflow:hidden}
#nw-root>.nwv-wide[data-view="hub"]{height:100%;box-sizing:border-box;display:flex;flex-direction:column}
.nwv-wide[data-view="hub"] .nwh-stage{flex:1 1 auto;min-height:0}
.nwv-wide[data-view="hub"] #vmap{position:absolute!important;inset:0;height:auto!important}
/* 委託板：同樣整頁鎖住。左邊木板只有委託單區往內捲，右邊說明欄自己往內捲 */
#nw-root:has(>.nwv[data-view="board"]){overflow:hidden}
#nw-root>.nwv-wide[data-view="board"]{height:100%;box-sizing:border-box;display:flex;flex-direction:column}
.nwv-wide[data-view="board"]>#board{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.nwv-wide[data-view="board"] #board>.nwbd-wrap{flex:1 1 auto;min-height:0;width:100%}
.nwv-wide[data-view="board"] .nwbd-wrap{grid-template-rows:minmax(0,1fr);align-items:stretch}
.nwv-wide[data-view="board"] .nwbd-board{display:flex;flex-direction:column;min-height:0;overflow:hidden}
.nwv-wide[data-view="board"] .nwbd-sheets{flex:1 1 auto;min-height:0;overflow-y:auto;align-content:flex-start;overflow-x:hidden}
.nwv-wide[data-view="board"] .nwbd-side{position:static;min-height:0;overflow-y:auto}
@media (max-width:860px){.nwv-wide[data-view="board"] .nwbd-wrap{overflow-y:auto;grid-template-rows:none;grid-auto-rows:max-content;align-content:start}.nwv-wide[data-view="board"] .nwbd-board{overflow:visible}}
/* HUD */
.nwh-hud{display:flex;align-items:center;gap:12px;padding:6px 12px!important;white-space:nowrap}
.nwh-hud [data-hero]{background:#0e0b16;padding:2px;border:3px solid #0a0714}
.nwh-who{min-width:0}
.nwh-name{font-size:18px;font-weight:900;overflow:hidden;text-overflow:ellipsis;max-width:280px}
.nwh-lv{display:flex;align-items:center;gap:6px;font-size:15px}.nwh-lv .px-bar{width:110px}
.nwh-res{display:flex;gap:12px;font-size:15px}
.nwh-sp{flex:1}
.nwh-hud kbd{font:inherit;font-size:12px;padding:0 5px;margin-left:4px;border:2px solid currentColor;line-height:1.3}
.nwh-sec{display:flex;gap:4px}.nwh-sec .px-btn{padding:5px 10px;font-size:14px}
/* 任務條 */
.nwh-quest{display:flex;align-items:center;gap:12px;margin-top:6px;padding:6px 10px!important;white-space:nowrap}
.nwq-title{background:none;border:0;padding:0;cursor:pointer;font:inherit;font-size:20px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.nwq-title:hover{filter:brightness(1.25)}
.nwq-prog,.nwq-lock{font-size:13px;color:#aab0d8}
.nwq-rew{font-size:15px;color:#ffd98a}
.nwq-sm{padding:4px 10px!important;font-size:14px}
.nwh-stage{position:relative;margin-top:6px}
.nwh-legend{position:absolute;left:8px;bottom:6px;z-index:4;font-size:13px;padding:3px 8px;background:rgba(10,7,20,.75);pointer-events:none}
@media (max-width:1299px){.nwh-lab,.nwq-lock{display:none}}@media (min-width:1000px) and (max-width:1299px){.nwh-quest{flex-wrap:wrap}.nwh-quest .nwq-long{display:none}.nwh-quest .nwq-title{flex-shrink:0;max-width:100%}}
@media (max-width:999px){.nwh-hud,.nwh-quest{flex-wrap:wrap;white-space:normal}}
/* 小地圖往上 6px，讓出最底下一行給署名（nw10 要求離右下角 < 20px：底邊剩 19px） */
#nw-minimap-wrap{bottom:14px!important}
/* 背包 */
#nw-bag>.nwb-box{max-width:1440px;margin:12px auto 20px;padding:0 12px}
#nw-bag .fg-grid{grid-template-columns:repeat(var(--n,10),minmax(0,68px));justify-content:start}
@media (max-height:820px){#nw-bag .fg-grid{grid-template-columns:repeat(var(--n,10),minmax(0,56px))}}
/* 委託板 */
.nwbd-sheets{margin-top:2px;padding-top:14px}
#nwbd-elite{display:flow-root}   /* 有菁英卡時，上下兩邊的 margin 不要併在一起，紅標才不會壓到卡片 */
@media (min-width:861px){
  .nwv-wide[data-view="board"] .nwbd-wrap{grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr)}
  .nwv-wide[data-view="board"] .nwbd-board{min-height:0}
  .nwv-wide[data-view="board"] .nwbd-mapbox{text-align:center;background:#0a0714}
  .nwv-wide[data-view="board"] .nwbd-mapbox canvas{width:min(100%,40vh);height:auto;margin:0 auto}
}
@media (min-width:1200px){.nwv-wide[data-view="board"] .nwbd-sheets.rot{grid-template-columns:repeat(4,minmax(0,1fr))}}
/* 房間分頁跟委託單共用同一個格子容器：房間列、快速加入、沒人開房的說明都要佔滿整列，不然會被擠成一字一行的直排 */
.nwbd-sheets>.nwbd-room,.nwbd-sheets>[data-quick],.nwbd-sheets>.px-text{grid-column:1/-1;justify-self:stretch;width:100%;flex:1 1 100%}
/* 兩種框（老師 2026-12-16「分為小提示框、大的面板」）：各畫面只放內容，不要自己再定外框大小。
   大面板＝建築與功能畫面（鐵匠鋪、商店、背包、信箱、佈告欄、榮譽碑），跟介面範本「大」（frame-css.js）一樣大；
   小提示框＝確認、說明、領獎這類跳出來問一下的，寬度一律一樣 */
.nw-big{position:fixed;inset:12px 12px 18px;margin:0 auto;max-width:1440px;overflow-y:auto;box-sizing:border-box;padding:14px 18px!important;font-size:17px}
@media (max-width:699px){.nw-big{inset:6px;padding:10px!important}}
.nw-small{width:min(520px,100%);max-height:calc(100vh - 32px);overflow-y:auto;box-sizing:border-box;margin:0 auto;padding:18px!important}
/* 任務面板內容（外殼在 frame-css.js）。整頁清單：一列一張、最矮 60 */
.nwq-chap{display:flex;align-items:center;gap:10px;color:#ffd98a;font-weight:900}.nwq-chap .px-bar{width:220px}
.nwq-grid,.nwq-done{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:8px}
.nwq-card,.nwq-drow{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:60px;padding:6px 12px;background:var(--ui-bg);border:3px solid var(--ui-edge);box-shadow:inset 0 0 0 2px var(--ui-line);color:var(--ui-ink)}
.nwq-card{margin:0;font:inherit;line-height:1.4;text-align:left}
button.nwq-card{cursor:pointer}div.nwq-card{border-color:transparent;box-shadow:none;cursor:default}.nwq-card[aria-pressed="true"]{box-shadow:inset 0 0 0 3px var(--ui-ink)}
.nwq-card:focus-visible{outline:3px solid var(--ui-gold);outline-offset:-9px}
.nwq-card.far{opacity:.55}
.nwq-tx{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;overflow-wrap:anywhere}
.nwq-chip{font-size:var(--ui-f5);color:#ffd98a}
.nwq-ct{font-weight:800}.nwq-cr,.nwq-ch,.nwq-n,.nwq-drow small{font-size:var(--ui-f5)}.nwq-cr{color:#ffd98a}.nwq-ch,.nwq-n{color:var(--ui-mute)}
.nwq-r{flex:none;max-width:40%;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-weight:900;color:#ffd98a;text-align:right}
.nwq-bar{display:block;width:140px;max-width:100%}
.nwq-h3:first-child{margin-top:0}
.nwq-h3{margin:18px 0 4px;font-size:1.05em;color:#ffd98a;font-weight:900;text-shadow:2px 2px 0 #000}
.nwq-bonus{margin-top:12px;display:flex;align-items:center;gap:12px}
.nwq-drow{justify-content:space-between}
.nwq-drow span{min-width:0;overflow-wrap:anywhere}.nwq-drow small{color:var(--ui-mute);text-align:right;max-width:45%}
/* 小螢幕（手機）：村莊資訊列與任務條縮小字與間距、圖例不蓋小地圖，整頁不橫向捲（地圖本身照舊在框裡捲） */
@media (max-width:699px){#nw-root>.nwv-wide{padding:6px 6px 4px}.nwh-hud{gap:6px;padding:6px 8px!important}.nwh-name{font-size:15px;max-width:42vw}.nwh-lv{font-size:13px}.nwh-lv .px-bar{width:64px}.nwh-res{gap:6px;font-size:13px}.nwh-quest{gap:6px;padding:6px 8px!important}.nwh-legend{max-width:46vw;font-size:11px}.nwh-quest{row-gap:3px;padding:4px 8px!important}.nwh-quest .nwq-title{flex:0 0 100%;text-align:left;font-size:15px;white-space:nowrap}.nwh-quest .nwq-prog,.nwh-quest .nwq-rew{order:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.nwh-quest .nwq-rew{flex:1 1 0}.nwh-quest [data-goto],.nwh-quest [data-loopgo]{order:1}.nwh-quest .nwh-sp{order:2;flex:0 0 100%;height:0}.nwh-quest [data-qopen]{order:3}.nwh-quest .nwq-sm{padding:1px 8px!important;font-size:13px}.nwq-long{display:none}}
@media (max-width:420px){.nwh-sec .px-btn{padding:4px 6px;font-size:12px}}
@media (max-width:699px){.nwq-chap{flex-wrap:wrap}.nwq-card,.nwq-drow{gap:8px;padding:6px 8px}.nwq-bar{width:80px}}
`;

export function ensureLayoutCss() {
  if (document.getElementById('nw-layout-css')) return;
  const st = document.createElement('style'); st.id = 'nw-layout-css'; st.textContent = LAYOUT_CSS; document.head.appendChild(st);
}
