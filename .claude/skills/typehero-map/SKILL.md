---
name: typehero-map
description: 打字勇者（TypeHero）倉庫導覽。任何程式碼修改、找 bug、或「某功能／資料／函式在哪個檔」的問題，開工前先用這個技能：它給分層地圖、「想改 X 開哪些檔、跑哪些測試」對照表，以及查影響與模組索引的指令。
---

# typehero-map：先看地圖，再開檔

**提到經濟／掉落／素材／字元／商店先看 `docs/ECONOMY.md`；改任何數值前先讀 `docs/FORMULAS.md`（公式總表）與 `docs/ECONOMY.md`，改了公式或倍率要同步更新這兩份。**
詳細規則在 `docs/development/AI-CONTEXT.md`（先讀它）與 `CLAUDE.md`（發版清單、文字與美術規範，必守）；分工、何時請教 advisor、測哪些在 `docs/development/WORKFLOW.md`。這裡只放最常用的導覽，不重複內容。

## 鐵則
- **不要整個讀大檔**。先查 `docs/architecture/MODULE-INDEX.md`（自動產生，每個檔一列：說明、export、import、被誰用、測試），只開列出的檔，再用 `grep -n` 找函式。
- 根目錄 `nw-data.js newworld.js pixel.js nw-*.js` 是舊檔名**轉接檔**，只 re-export，不要改、不要刪、新程式不要 import。
- 改完用 `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）查牽動誰、該跑哪些測試。
- **測試範圍**（老師 2026-12-04）：只測改過的區塊與直接連動的項目，不跑全套。用 `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）印出的「跑法（平常）」那行，加上 `npm run check`。只有改到共用核心（存檔 `svc/save.js`、`core/save/`、Firebase 轉接 `svc/fb.js`、假 Firebase `tools/browser-test/mock/`、對外 export 名稱或簽名）才加跑 impact 列的「改了對外介面才加跑」；全套只在老師要求時跑。

## 分層（依賴方向 `screens → svc → core → data → config`；`art → data`）
| 目錄 | 放什麼 |
|---|---|
| `config/` | 旗標與階段（`config/flags.js`）、Firebase 設定、版本號 `APP_VERSION`、時間常數 |
| `data/` | 純資料表＋`schema/`（武器、裝備、魔物、區域、任務、商店、禮物、公告、版本紀錄） |
| `core/` | 純邏輯：`gear combat progress economy ranking board save util`（不碰 window／Firebase） |
| `svc/` | Firebase、集合路徑、存檔、延遲載入；**唯一**碰 SDK、`mg_` 集合名、localStorage 的地方 |
| `art/` | 像素美術 `PX` 與 `px-*` UI |
| `oldworld/` | 舊世界（登入、出題戰鬥結算、排行、天賦、舊控制台） |
| `app/` | 啟動與新世界控制器（`main nw ctx store reward`） |
| `screens/` | 新世界各畫面 |
| `teacher/` | 教師頁（`tab-*.js`，入口 `teacher/nw.js` 取學生端程式） |

## 想改 X → 開哪些檔 → 跑哪些測試
| 想改 | 開這些檔 | 測試 |
|---|---|---|
| 武器、裝備、魔物、區域、任務、商店品項 | `data/*.js` ＋ 圖 `art/weapons.js`、`art/monsters.js`、`art/regions.js`（食譜見 `docs/development/FEATURE-GUIDE.md`） | `node tools/architecture/validate-data.mjs`、`npm run unit`、`bash tools/golden/check.sh`、`impact.mjs` 列的 |
| 數值、公式（傷害、打造、獎勵、排名） | **先讀 `docs/FORMULAS.md`（公式總表）、`docs/ECONOMY.md`；再查 `docs/research/FORMULAS-BALANCE.md`＋`tools/nw-sim/loot-formula.mjs` 用公式算；沒要求不要跑模擬、不要另寫公式**；程式在 `core/<領域>/`，參數在 `data/` | `npm run unit`、golden（逐場模擬只在老師要求或最後驗收） |
| 經濟（掉落、素材、字元、商店、強化費用、保底） | `docs/ECONOMY.md`（總表）；`data/enhance.js`、`data/shop.js`、`data/ust.js`、`data/ust-drop.js`、`data/difficulty.js`、`data/gear-loot.js`、`data/loot-pity.js`、`core/gear/loot.js`、`core/gear/salvage.js`、`core/economy/rewards.js` | `npm run unit`、`nw12 nw26 nw28`、golden |
| 裝備詞條（骰詞條、上限、卡片顯示、戰鬥效果、財富／求知／幸運） | `data/affixes.js`、`core/gear/affix-roll.js`、`affix-sum.js`、`affix-card.js`、`affix-view.js`、`affix-migrate.js`、`affix-eco.js`、`affix-flag.js`、`core/combat/affix-fx.js`、`screens/gear-card-affix.js`；規格 `docs/GEAR-SPEC.md` | `npm run unit`（`core-affix`、`core-affix-fx`）、`nw12 nw18 t4`（舊值表測試強制關詞條旗標） |
| 困難模式節奏（Lv+10、間隔、血傷、草原連擊） | `data/hard-tempo.js`、`core/combat/tempo.js`、`data/difficulty.js`、`config/flags.js`（`HARD_TEMPO_ON／HARD_COMBO_ON`）、`screens/battle.js`；規格 `docs/SPEC-HARD-TEMPO.md`、公式 `tools/nw-sim/hard-line.mjs` | `npm run unit`（`core-tempo`）、`nw2 nw14 nw15` |
| 運動會活動（打怪場數發裝備箱） | `data/events.js`、`core/ranking/sports.js`、`core/gear/gearbox.js`、`screens/sports-bar.js`、`screens/sports-ui.js`、`teacher/ev-sports.js` | `npm run unit`（`core-sports`）、`sports1`、`t3`（教師活動頁） |
| 測試版（沙盒）帳號 | `config/sandbox.js`、`app/sandbox.js`、`app/sandbox-seed.js`、`app/sandbox-helpers.js`、`svc/sandbox-gate.js`；說明 `docs/TEACHER-SANDBOX.md` | `npm run unit`（`sandbox`） |
| 戰鬥畫面、特殊技 | `screens/battle.js`、`core/combat/` | `nw2 nw14 nw15 nw19～nw23 nw29` |
| 鐵匠鋪、商店、委託板、背包、村莊 | `screens/forge.js`、`screens/shop.js`、`screens/board.js`、`screens/bag.js`、`screens/village.js` | `nw12 nw26 nw28 nw32 nw24 nw25 nw10` |
| 存檔、換電腦、雲端寫入 | `svc/save.js`、`app/store.js`、`core/save/normalize.js`、`core/save/migrations.js`（先讀 `docs/architecture/FIREBASE-DATA.md`） | `npm run unit`、`nw13 nw36 nw7`、`node tools/browser-test/writes-baseline.mjs --check` |
| 信件禮物種類 | `data/rewards.js`、`app/reward.js`、`teacher/gifts.js`（三處同步） | `t5 nw7` |
| 旗標、開放階段 | `config/flags.js`（**`OPEN_STAGES` 不能擅自動**） | `nw1 nw28` |
| 教師頁 | `teacher/tab-*.js`、`teacher/tabs.js` | `t1`～`t7` |
| 舊世界（登入、練習戰、天賦、排行、舊控制台） | `oldworld/*.js`、`app/main.js` | `seg0 nw3 nw3b nw6 nw33 ow1 ow2` |
| 公告、版本號、發版 | `data/notices.js`、`config/version.js`、`data/versions.js`、`CHANGELOG.md` | `npm run release:stamp`、`npm run release:check` |
| CSS class | 改完 `node tools/css/build.mjs` 重編 `assets/app.css` 一起提交 | 相關畫面測試 |

## 常用指令
```bash
npm run check                               # 語法、邊界、相依、validate-data、單元測試（平常先跑）
npm run docs:index                          # 新增／改名／改檔頭後重產 MODULE-INDEX.md（加 -- --check 只檢查）
node tools/architecture/impact.mjs <檔…>    # 牽動誰、該跑哪些測試、碰哪些旗標與集合
bash tools/run-tests.sh [nw12 t1 …]         # 瀏覽器測試（TH_PORT=8801 換埠；結尾「FAIL 0」是通過）
npm run typecheck                           # core/ data/ config/ svc/ 的型別
```

## 禁區
- 不改 Firestore 欄位語意、ID 格式、`firestore-rules.txt`；不碰正式資料；不放個資（姓名座號、通關密語、私鑰）。
- 不動遊戲數值、`OPEN_STAGES`、教師流程，除非老師要求；對外訊息只寫已上線的功能。
- 不手改 `tools/architecture/baseline.json`、`MODULE-INDEX.md`、`assets/app.css`、importmap 戳記（用工具產）。
- 存檔不 `delete` 鍵（歸 0）；不寫 `undefined`、巢狀陣列；Firebase／localStorage 一律經 `svc/`。
- 推 main 只在老師明說；新世界提交未經同意不上 main；給學生看的字用白話；美術只用 `PX`。
- 新增檔請在檔頭寫一段「為什麼有這個檔」，模組索引才有說明。
---
name: typehero-map
description: 打字勇者（TypeHero）倉庫導覽。任何程式碼修改、找 bug、或「某功能／資料／函式在哪個檔」的問題，開工前先用這個技能：它給分層地圖、「想改 X 開哪些檔、跑哪些測試」對照表，以及查影響與模組索引的指令。
---

# typehero-map：先看地圖，再開檔

詳細規則在 `docs/development/AI-CONTEXT.md`（先讀它）與 `CLAUDE.md`（發版清單、文字與美術規範，必守）；分工、何時請教 advisor、測哪些在 `docs/development/WORKFLOW.md`。這裡只放最常用的導覽，不重複內容。

## 鐵則
- **不要整個讀大檔**。先查 `docs/architecture/MODULE-INDEX.md`（自動產生，每個檔一列：說明、export、import、被誰用、測試），只開列出的檔，再用 `grep -n` 找函式。
- 根目錄 `nw-data.js newworld.js pixel.js nw-*.js` 是舊檔名**轉接檔**，只 re-export，不要改、不要刪、新程式不要 import。
- 改完用 `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）查牽動誰、該跑哪些測試。
- **測試範圍**（老師 2026-12-04）：只測改過的區塊與直接連動的項目，不跑全套。用 `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）印出的「跑法（平常）」那行，加上 `npm run check`。只有改到共用核心（存檔 `svc/save.js`、`core/save/`、Firebase 轉接 `svc/fb.js`、假 Firebase `tools/browser-test/mock/`、對外 export 名稱或簽名）才加跑 impact 列的「改了對外介面才加跑」；全套只在老師要求時跑。

## 分層（依賴方向 `screens → svc → core → data → config`；`art → data`）
| 目錄 | 放什麼 |
|---|---|
| `config/` | 旗標與階段（`config/flags.js`）、Firebase 設定、版本號 `APP_VERSION`、時間常數 |
| `data/` | 純資料表＋`schema/`（武器、裝備、魔物、區域、任務、商店、禮物、公告、版本紀錄） |
| `core/` | 純邏輯：`gear combat progress economy ranking board save util`（不碰 window／Firebase） |
| `svc/` | Firebase、集合路徑、存檔、延遲載入；**唯一**碰 SDK、`mg_` 集合名、localStorage 的地方 |
| `art/` | 像素美術 `PX` 與 `px-*` UI |
| `oldworld/` | 舊世界（登入、出題戰鬥結算、排行、天賦、舊控制台） |
| `app/` | 啟動與新世界控制器（`main nw ctx store reward`） |
| `screens/` | 新世界各畫面 |
| `teacher/` | 教師頁（`tab-*.js`，入口 `teacher/nw.js` 取學生端程式） |

## 想改 X → 開哪些檔 → 跑哪些測試
| 想改 | 開這些檔 | 測試 |
|---|---|---|
| 武器、裝備、魔物、區域、任務、商店品項 | `data/*.js` ＋ 圖 `art/weapons.js`、`art/monsters.js`、`art/regions.js`（食譜見 `docs/development/FEATURE-GUIDE.md`） | `node tools/architecture/validate-data.mjs`、`npm run unit`、`bash tools/golden/check.sh`、`impact.mjs` 列的 |
| 數值、公式（傷害、打造、獎勵、排名） | `core/<領域>/`；參數在 `data/` | `npm run unit`、golden、`tools/nw-sim/` 模擬 |
| 戰鬥畫面、特殊技 | `screens/battle.js`、`core/combat/` | `nw2 nw14 nw15 nw19～nw23 nw29` |
| 鐵匠鋪、商店、委託板、背包、村莊 | `screens/forge.js`、`screens/shop.js`、`screens/board.js`、`screens/bag.js`、`screens/village.js` | `nw12 nw26 nw28 nw32 nw24 nw25 nw10` |
| 存檔、換電腦、雲端寫入 | `svc/save.js`、`app/store.js`、`core/save/normalize.js`、`core/save/migrations.js`（先讀 `docs/architecture/FIREBASE-DATA.md`） | `npm run unit`、`nw13 nw36 nw7`、`node tools/browser-test/writes-baseline.mjs --check` |
| 信件禮物種類 | `data/rewards.js`、`app/reward.js`、`teacher/gifts.js`（三處同步） | `t5 nw7` |
| 旗標、開放階段 | `config/flags.js`（**`OPEN_STAGES` 不能擅自動**） | `nw1 nw28` |
| 教師頁 | `teacher/tab-*.js`、`teacher/tabs.js` | `t1`～`t7` |
| 舊世界（登入、練習戰、天賦、排行、舊控制台） | `oldworld/*.js`、`app/main.js` | `seg0 nw3 nw3b nw6 nw33 ow1 ow2` |
| 測試存檔（測試／截圖要用的存檔、進度、裝備） | `tools/browser-test/fixtures/full-open.js`（`fullOpenSave` `emptySave` `lateGameSave` `seedPage` `openGame`）＋ `fixtures/README.md`；**不要自己造半開的存檔** | `fixture-full` |
| 公告、版本號、發版 | `data/notices.js`、`config/version.js`、`data/versions.js`、`CHANGELOG.md` | `npm run release:stamp`、`npm run release:check` |
| CSS class | 改完 `node tools/css/build.mjs` 重編 `assets/app.css` 一起提交 | 相關畫面測試 |

## 常用指令
```bash
npm run check                               # 語法、邊界、相依、validate-data、單元測試（平常先跑）
npm run docs:index                          # 新增／改名／改檔頭後重產 MODULE-INDEX.md（加 -- --check 只檢查）
node tools/architecture/impact.mjs <檔…>    # 牽動誰、該跑哪些測試、碰哪些旗標與集合
bash tools/run-tests.sh [nw12 t1 …]         # 瀏覽器測試（TH_PORT=8801 換埠；結尾「FAIL 0」是通過）
npm run typecheck                           # core/ data/ config/ svc/ 的型別
```

## 禁區
- 不改 Firestore 欄位語意、ID 格式、`firestore-rules.txt`；不碰正式資料；不放個資（姓名座號、通關密語、私鑰）。
- 不動遊戲數值、`OPEN_STAGES`、教師流程，除非老師要求；對外訊息只寫已上線的功能。
- 不手改 `tools/architecture/baseline.json`、`MODULE-INDEX.md`、`assets/app.css`、importmap 戳記（用工具產）。
- 存檔不 `delete` 鍵（歸 0）；不寫 `undefined`、巢狀陣列；Firebase／localStorage 一律經 `svc/`。
- 推 main 只在老師明說；新世界提交未經同意不上 main；給學生看的字用白話；美術只用 `PX`。
- 新增檔請在檔頭寫一段「為什麼有這個檔」，模組索引才有說明。
