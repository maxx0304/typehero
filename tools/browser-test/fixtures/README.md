# 全開測試存檔（fixtures/full-open.js）

為什麼有：測試與截圖用同一份「所有學生可進的系統都開、各部位各品質都有裝備」的存檔，不要每支測試自己造半開的（鐵匠鋪沒開、沒裝備就進不去、看不到東西）。老師 2026-12-22 規定。

## 怎麼用
```js
const { openGame, fullOpenSave, emptySave, lateGameSave, seedPage } = require('./fixtures/full-open.js');
const b = await chromium.launch();
const p = await openGame(b, { out: OUT });            // 登入到進村莊；p.errs 收 pageerror／console error
const p2 = await openGame(b, { preset: 'late', lobby: true });   // 後期存檔、停在大廳
const nw = await fullOpenSave({ nw: { hr: 30 } });    // 只要存檔物件（async；已走過 normalizeNw）
await seedPage(page, nw, { seed: { 'mg_mail/x': {…} } }); // 自己開頁面時注入（要在 goto 之前）
```
- 伺服器網址用 **localhost**（`TH_BASE=http://localhost:9261`）。`127.0.0.1` 不吃 `window.__NW_*` 覆寫。
- 範例：`fixture-full.test.js`（逐處進入，每處檢查 console 無 error）；截圖放 `$TH_SHOTS`。

## 預設
| 預設 | 內容 |
|---|---|
| `fullOpenSave()` | 獵人 Lv25、字元 50 萬、全部材料／通用材料 ×99、圖紙全有、道具（回復藥、保護石、改名卡）×30、主線與測試員任務全完成（困難模式解鎖）、各草原／森林星級全開；裝備約 80 件：灰到金六種品質 × 五個部位、強化 +0～+10、詞條橙 4／紫 3／藍 2／綠 1／灰 0（含冰凍、燒傷、厚甲）、有重複灰裝可分解、含炎牙刀（藍到金）；5 格全穿（橙武器 +10、紫頭盔、橙盔甲、藍護手、紫護腳） |
| `emptySave()` | 新手：Lv1、只有初心武器、剩教學大樓之前的進度 |
| `lateGameSave()` | 全開再加：Lv50、字元 1000 萬、所有裝備 +10 |
| 伺服器種子 | 未讀信 2 封（郵筒 ✉2、背包紅點）、公告 2 則（佈告欄「！」）、進行中的運動會與擊殺王活動（`opts.unread=false`／`opts.events=false` 可關） |

## 刻意沒開的
- **開放段數照正式 `OPEN_STAGES`**（沒設 `__NW_STAGES__`）：星圖台（段 5）、防具店（3b）維持施工中，跟學生看到的一樣；要看就 `openGame(b, { stages: ['1','2a','2b','3a','3b','3s','5'] })`。
- 空詞條槽只有灰色：`normalizeNw` 會把沒滿的補滿（詞條旗標預設開），所以橙／紫／藍／綠一定是滿的。
- 掉落制預設沒有「打造」分頁；要看舊版鍛造用 `flags: { __NW_LOOT__: false }`。
- 彈窗全關（`__NW_NOGIFT__`、`__NW_NOINTRO__`、公告已讀）；要測教學彈窗用 `intro: true`。

## 怎麼加欄位
1. 在 `build()` 的 `nw` 物件加（或呼叫端用 `fullOpenSave({ nw: { 欄位 } })` 淺合併覆蓋）。
2. 新裝備：加進 `BASE`／`LOOT` 的對應部位；詞條偏好在 `PREF`。
3. 新的伺服器文件（信、公告、活動）加在 `seedDocs()`。
4. 跑 `bash tools/run-tests.sh fixture-full`，並在 `fixture-full.test.js` 補一條「進得去、無 error」。

made by 資訊老師黃博胤
