# 打字勇者 經濟總覽（来源 → 貨幣／材料 → 去處）

> **提到「經濟／掉落／素材／字元／商店／強化／保底」先看這份。** 這是查詢用的總表，不取代規格；每個數字都標檔案出處，**以程式為準**，查不到就寫「未查到」。
> 基準：origin/main 3.18.41（2026-12-22）。程式與資料已逐一對過；標「引自」的列是用 `docs/RESOURCE-MAP.md`（3.18.32 版，分支 `docs/resource-audit` caf37b8）的盤點，**本次沒重驗**。
> 狀態標記：**【現行】**＝已在 main 上線；**【計畫中】**＝已決定或已寫規格但**尚未實作**，附出處，不要當成現況對外說。
> **數字怎麼算（公式總表、狀態、程式位置、測試）看 [`FORMULAS.md`](FORMULAS.md)；改了公式或倍率，兩份要同步更新。**
> 平衡／強度數值要查公式不要模擬：`docs/research/FORMULAS-BALANCE.md`＋`tools/nw-sim/loot-formula.mjs`（見 `CLAUDE.md`）。

## 1. 循環圖

```mermaid
flowchart LR
  subgraph SRC[來源]
    WIN[打贏魔物]
    ELI[菁英]
    HARD[困難加成]
    QST[任務 主線/支線/每週]
    EVT[活動 運動會/加倍]
    RNK[紀錄榜前三名]
    MAIL[老師寄信/補發]
    FB[回報 bug/回饋/教學]
  end
  subgraph RES[貨幣與材料]
    COIN((字元))
    EXP((獵人經驗 HR))
    STAR((星星))
    MAT((魔物材料 灰綠藍))
    UST((通用材料 ust_灰綠藍))
    PRO((保護石))
    GEAR((裝備/武器))
    POT((回復藥))
  end
  subgraph SNK[消耗出口]
    ENH[強化 +1~+10]
    SHOP[商店 每日限量]
    SAL[分解]
    STC[星圖台 段5未開]
    SPT[計畫中: 商店改版/指定打造/藥水]
  end
  WIN --> COIN & EXP & MAT & GEAR
  HARD -->|只困難| UST
  HARD -.x1.5 材料 x1.4 掉裝備 x1.4 保護石.-> WIN
  WIN -.2%.-> PRO
  ELI --> COIN & EXP & MAT & GEAR & PRO
  QST --> COIN & EXP & MAT & PRO & GEAR
  EVT -->|運動會箱| GEAR
  RNK --> COIN
  MAIL --> COIN & MAT & GEAR & POT & UST
  FB --> COIN
  EXP -->|升級 +1| STAR --> STC
  COIN --> ENH & SHOP
  MAT --> ENH
  UST -->|補材料 最多一半| ENH
  PRO -->|擋 +8 以上掉級| ENH
  SHOP --> MAT & UST & PRO
  GEAR --> ENH
  GEAR --> SAL
  SAL -->|材料+字元+通用材料+強化退款8成| COIN & MAT & UST
  POT -.目前無消耗點.-> SPT
  COIN -.-> SPT
```

文字版（一行看完）：**打贏 → 字元／經驗／材料／裝備（困難再加通用材料）→ 字元＋材料＋通用材料＋保護石 → 強化 +1～+10；裝備不要了 → 分解 → 材料＋字元＋通用材料回到強化；字元剩的 → 商店（每日限量）。**

## 2. 來源（水龍頭）

### 2.1 打贏魔物（主要來源）
| 項目 | 數字 | 出處 |
|---|---|---|
| 經驗 | `round((20+3·魔物Lv)·ratio)`；輸／逃走用 ratio 打折 | `core/economy/rewards.js:65`（`huntExp`）、`screens/hunt.js:86` |
| 字元 | `round((20+6·魔物Lv)·ratio)` | `core/economy/rewards.js:66`（`huntCoins`）、`screens/hunt.js:87` |
| 一天前 4 場材料全額、第 5 場起 ×0.5（經驗字元不減） | `dayFull 4`、`dayHalf 0.5` | `data/balance.js`（`BAL`） |
| 輸／逃走獎勵比例 | `0.3u+0.7·f·min(1,2u)`，`uFloor 300 秒` | `data/balance.js`（`failBase`、`uFloor`） |
| 勤勞（有在打字滿 10 分鐘 +1 綠材料，一天最多 2）、⚡快手（比標準秒快 +1 綠材料） | `workEvery 600`、`workMax 2`、`bonusMat 1` | `data/balance.js` |
| 魔物材料（每種魔物各自灰／綠／藍） | 各魔物數量表：**未逐項查**（見 `data/monsters.js` `drops`；舉例見 RESOURCE-MAP §1.4） | `data/monsters.js`、`screens/hunt.js:91-95` |
| 典型一場（一般、前 4 場）：草原★5 字元 92／經驗 56；森林★5 字元 152／經驗 86 | 依上面兩式（Lv 12／22） | 引自 `docs/RESOURCE-MAP.md` §3，公式已對過 |

### 2.2 掉落結構：兩層【現行：專屬層；通用層只有雛形】
- **魔物專屬層【現行，不動】**：魔物材料、武器與裝備。裝備：打贏掉落機率 `p=min(1, 起點×(1+幸運)+保底×連續沒掉場數)`，一般起點 **0.22**、保底 **+0.10**（長期平均約 35.2%），困難 **0.37／0.16**（約 49.2%，×1.4）；**菁英必掉**；還沒有的優先 **70%**。出處：`core/gear/loot.js`（`DROP_BASE`、`DROP_PITY`、`PREFER_NEW`、`rollLoot`）、`data/difficulty.js`（`dropBase`／`dropPity`）。
- 顏色（★1～5；菁英另表）：★5＝灰15 綠35 藍30 紫15 橙5；菁英＝綠30 藍40 紫22 橙8。出處：`core/gear/loot.js` `COLOR_ODDS`。
- **通用層【現行雛形＋計畫中】**：目前通用層只有各自獨立的幾條——
  - 通用材料（強化石，id `ust_gray／ust_green／ust_blue`，畫面名「灰／綠／藍通用材料」）：**只有困難打贏才掉**，一場最多 1 顆；機率 ★1 0.30、每高一星 +0.04（★5 0.46）、菁英 0.70；顏色草原灰80綠20、森林灰25綠65藍10、更後面灰10綠55藍35，★4 以上把 5 個百分點挪到藍。出處：`data/ust-drop.js`、`core/gear/ust-drop.js`（`rollUstDrop`）。
  - 保護石：★3 以上打贏 2%、菁英 20%（困難 ×1.4），要強化到 +10 的旗標開著才掉。出處：`data/enhance.js`（`ENH.dropStar／dropRate／dropElite`）、`data/difficulty.js`（`stoneMul 1.4`）。
  - **【計畫中】把字元、通用材料（灰綠藍）、保護石、回復藥、改名卡統一進「通用掉落池」（能量／額度模型）：每場打贏產生掉落能量（★1～5＝3／4／6／8／10，菁英 ×2，困難 ×1.5，準確度最多 +20%），抽池；結餘上限 40；防農第 11～30 場 ×0.6、30 場後 ×0.3；藍通用材料連 30 場沒出、保護石連 25 場沒出的硬保底。** 出處：`docs/SPEC-DROP-POOL.md`（**不在 main，在分支 `spec/drop-pool` 197d0fa**，狀態「提案，未實作」；老師決定「兩層結構：專屬層不動＋通用層共用表」見記憶 `project_typehero-drop-two-layer`）。分 P1～ 階段上線，P1＝把現有強化石／保護石掉落改接到池。
- 運動會裝備箱、老師寄信的裝備與裝備箱見 §2.5、§2.7。

### 2.3 困難模式倍率【現行】
| 項目 | 倍率 | 出處 |
|---|---|---|
| 素材（魔物材料，只算打贏） | ×1.5（`matMul`） | `data/difficulty.js` |
| 掉裝備 | ×1.4（0.37／0.16 取代 0.22／0.10） | `data/difficulty.js` |
| 保護石掉落 | ×1.4（`stoneMul`） | `data/difficulty.js` |
| 通用材料掉落 | 只有困難才掉（`ustDrop`） | `data/difficulty.js`、`data/ust-drop.js` |
| **經驗、字元** | **×1.0**（困難節奏生效時；節奏旗標關掉才退回 ×1.5） | `data/hard-tempo.js`（`expMul`、`rewardMul`）、`core/combat/tempo.js` `hardRewards` |
| 魔物強度（Lv+10、血、傷、節奏） | 見 `docs/SPEC-HARD-TEMPO.md` §0.00、`data/hard-tempo.js` | — |
解鎖：主線 1-7（草原★5）：`data/difficulty.js` `HARD_UNLOCK_QUEST`。

### 2.4 任務、排行、其他
| 管道 | 數字 | 出處 |
|---|---|---|
| 魔物紀錄榜前三名 | 第 1／2／3 名＝3／2／1 場的字元（只補名次進步的差額） | `core/ranking/records.js`（`REC_WINS`、`recPayout`）；即時查詢 `svc/fast-records.js` |
| 主線／支線／每週任務 | 字元、經驗、材料、保護石、裝備（例：支線 se5／se6／se7 給保護石；週全清給綠材料×1＋保護石×1） | `data/quests.js`、`data/side.js`、`core/progress/side.js`；金額明細引自 RESOURCE-MAP §1.1，**本次未重驗** |
| 主線第 4 章「困難的挑戰」（一次性；段 `'3q'` 已開） | 字元合計 100、獵人經驗 180、稱號「硬派」 | `data/loop.js`（`HARD_ROWS`）、`docs/SPEC-MAIN-HARD-LOOP.md` §D |
| 循環任務（段 `'3q'` 已開） | 每週前 3 條：灰材料 ×1＋字元 ×10（上限 30 字元／週）；第 4 條起不給；做滿 10／30／100 條給稱號。估算占每週總收入約 5～6% | `data/loop.js`（`LOOP`）、`core/progress/hard-loop.js`（`afterHardLoop`）；測試 `core-hard-loop` |
| 圖片導覽「看圖學新功能」（每輪每人一次） | 字元 ×100、綠通用材料 ×1，照商店價約值 350，接近中等同學一週收入（5,240÷14≈374，見 §4.7）；領過舊禮物的補差額一次 | `data/tour.js`（`TOUR.gift`）、`screens/tour-ui.js`；老師 2026-12-29 同意 |
| 教學課 | 每堂 200 字元 | `data/rewards.js`（`LESSON_COINS`） |
| 回報 bug／回饋 | 回饋 30、bug 15×嚴重度（前 5 個確認的） | `data/rewards.js`（`FB_COINS`、`BUG_COINS`、`BUG_REWARD_MAX`）、`core/economy/bug-reward.js` |
| 重複圖紙換字元 | 30 | `data/rewards.js`（`BP_DUP_COINS`） |
| 菁英 | 經驗 ×2、材料 ×1.5 進位＋綠 +1、裝備必掉、保護石 20%、每週最多 3 次獎勵 | `data/side.js`（`ELITE`）、`core/combat/elite.js` |

### 2.5 活動（運動會、加倍）
- **運動會**【現行】：活動期間打贏任何魔物累積場數，**5／10／15／30 場領綠／藍／紫／橙隨機裝備箱**（門檻教師頁可調）；開箱＝從該顏色的裝備池抽一件，等級 3／6／8／10。出處：`data/events.js`（`EVENT_DEFAULTS.sports`、`EVENT_TEMPLATES` 的運動會項）、`core/ranking/sports.js`、`core/gear/gearbox.js`、`screens/sports-bar.js`、`teacher/ev-sports.js`。活動進行中老師能改各階場數與獎品、不能加減階（2026-12-28）：已領的不重領；調低後達標的人，下次進村、開佈告欄或打完一場就領到。
- 加倍活動（boost）：字元／經驗 ×1～5，只取最大、不疊加（引自 RESOURCE-MAP；出處 `core/ranking/events.js`，數值**本次未重驗**）。

### 2.6 老師寄信（GIFT_KINDS）
可寄：武器、字元（`bigNorm 1000`）、回復藥、經驗、道具、材料（含通用材料）、圖紙、裝備、隨機裝備箱、稱號詞條、直接升 HR、區域進度。出處：`data/rewards.js`（`GIFT_KINDS`）；學生領取 `app/reward.js`；教師端 `teacher/gifts.js`（三處同步）。背包滿 60 件，裝備類先留著。

### 2.7 沙盒帳號（不是來源，是測試環境）
`?sandbox=1`＋老師登入才進；存檔預設 HR 50、字元 999999、每種材料與通用材料 ×99、全部圖紙與主線、一整包裝備，**寫入全被擋、不進排行**。出處：`config/sandbox.js`、`app/sandbox.js`、`app/sandbox-seed.js`、`app/sandbox-helpers.js`（`give()` 指令）、`svc/sandbox-gate.js`、`docs/TEACHER-SANDBOX.md`。做平衡驗證請不要把沙盒存檔當真實進度。

## 3. 貨幣與材料名稱對照

| 名稱（畫面） | 內部 id／欄位 | 說明 | 出處 |
|---|---|---|---|
| 字元 | `nw.coins` | 唯一貨幣；強化、商店的錢 | `core/economy/rewards.js` |
| 獵人經驗／HR | `nw.hrExp`、`nw.hr` | 升級需 `20+15(HR−1)`，每升一級 +1 星星，HR 上限 50 | `core/progress/hr.js:10`、`data/balance.js` `HR_MAX` |
| 星星 | `nw.stars`（星圖台用） | 星圖台段 `'5'` **未開放**（`OPEN_STAGES` 沒有 `'5'`），星星只進不出 | `config/flags.js:5`、`data/starchart.js` |
| 魔物材料（灰／綠／藍，各魔物自己的名字） | `nw.mats[id]` | 強化用；沒有數量上限 | `data/monsters.js`、`data/mats.js` |
| **通用材料**＝舊稱「強化石」 | `nw.mats.ust_gray／ust_green／ust_blue` | 3.18.38 只改了畫面名稱（強化石→灰／綠／藍通用材料），id 沿用、不需轉檔；紫橙裝備沒有對應材料 | `data/ust.js`（`UST_NAME`）、`CHANGELOG.md` v3.18.38 |
| 保護石 | `nw.items.protectStone` | +8 以上強化失敗要掉級時碎掉擋住；背包上限 99 | `data/shop.js`（`ITEM_DEFS`）、`core/gear/enhance.js` |
| 回復藥 | `nw.items.potion` | **目前沒有消耗點**（說明寫「現在還不能用」） | `data/shop.js:5` |
| 改名卡、武器兌換券 | `nw.items.*` | 改名／換 4 種初心武器之一 | `data/shop.js` |
| 裝備／武器 | `nw.gear[]` | 上限 60 件（存檔認得到 100 件），滿了新掉落先不發 | `data/gear.js:4`（`GEAR_MAX`）、`data/loot-balance.js`（`GEAR_KEEP_MAX`） |
| 圖紙 | `nw.bp` | 掉裝備旗標開啟後魔物不掉、也沒有消耗出口（純收藏） | RESOURCE-MAP §1.7（**引自 3.18.32**） |
| 稱號詞條（稱號） | （稱號清單，欄位未查到） | 收藏型，只進不出 | `data/words.js`、`core/progress/title-fx.js` |
| 裝備詞條（財富／求知／幸運等） | 裝備上的 `affix` | 見 §6 | `data/affixes.js` |

## 4. 消耗出口（水槽）

### 4.1 強化 +1～+10【現行】
| 項目 | 數字 | 出處 |
|---|---|---|
| 每級（字元／材料／成功率／失敗掉級） | +1:20/1、+2:35/1、+3:55/2、+4:80/2、+5:110/3（成功率 100%）；+6:110/2（.80）、+7:115/2（.65）、+8:150/2（.50、掉級 .5）、+9:210/2（.40、.5）、+10:300/3（.30、.5） | `data/enhance.js` `UP_TABLE` |
| 顏色倍率（字元） | 灰1 綠2 藍3 紫4 橙5 金6 | `data/gear.js:53`（`COLOR_MUL`）、`core/gear/enhance.js:23` |
| 衝 +8～+10 一天合計 | 3 次 | `data/enhance.js`（`ENH.hiDay`） |
| 材料用誰 | +1～+4 用該魔物第 1 種材料、+5 用第 2 種 | `core/gear/up-mat.js`（引自 RESOURCE-MAP；`UP_TABLE.mc` 與此不一致的疑點見 RESOURCE-MAP §4(c)2，**本次未重驗**） |
| 通用材料補材料 | 魔物裝備最多補 `floor(n×0.5)`，**+5 以上（p≥4）不能補**；初心武器／布套不夠整份都能補；只能用同色以上；紫橙裝備沒有可用的通用材料 | `data/ust.js`（`UST_CAP`）、`core/gear/ust.js:19-31`（`ustFill`） |
| 保護石 | 掉級機率 .5 時碎一顆擋 | `data/enhance.js`、`core/gear/enhance.js` |
| 強化最高 +10 旗標 | `ENH.on` 預設開 | `data/enhance.js` |
灰 +0→+10 字元合計 1185（`Σcoins`×1）；藍 3555（×3）：由上表加總（20+35+55+80+110+110+115+150+210+300＝1185）。規格：`docs/SPEC-ENHANCE-10.md`、`docs/BALANCE-ENHANCE-10.md`。

### 4.2 商店【現行】（每日限量用台灣日 `twDay` 重置，引自 RESOURCE-MAP）
| 品項 | 價格／每日上限 | 出處 |
|---|---|---|
| 灰材料 | 40／3（灰綠同色合計） | `data/shop.js` `SHOP` |
| 綠材料 | 200／1 | 同上 |
| 藍材料 | **不賣** | 同上（`blue: false`） |
| 改名卡 | 300／1 | 同上 |
| 保護石 | 250／1（要 `ENH.on`） | 同上 |
| 灰通用材料 | 60／1 | `data/ust.js` `UST_SHOP` |
| 綠通用材料 | 250／1；藍不賣 | 同上 |
一天商店最大花費＝3×40＋200＋300＋250＋60＋250＝**1,180**。規格 `docs/SPEC-SHOP-BOARD2.md`。

### 4.3 分解【現行】
- 裝備 → 掉牠的魔物的**第 1 種（灰）材料** `1+品質` 個（沒有魔物的裝備不給）；字元 `15+15·品質`（灰0…橙4、金5）；綠色以上另給 1 顆**低一階**通用材料（綠→灰、藍→綠、紫橙→藍）；已投入的強化字元**退 8 成**（`SALVAGE_REFUND 0.8`，只算成功那一級）。初心武器不可分解。出處：`core/gear/salvage.js`、`core/gear/salvage-refund.js`、`core/gear/ust.js:ustSalvage`。

### 4.4 其他水槽
- 星圖台：24 格各 1 顆星，**段 5 未開，沒有出口**（`config/flags.js`、`core/progress/starchart.js`）。
- 圖紙、回復藥、稱號：無水槽（見 §3）。
- 打造分頁：掉裝備旗標開啟後無入口（RESOURCE-MAP §1.8，**引自 3.18.32**）。

### 4.5 【計畫中】新增水槽與商店改版（尚未實作）
出處：`docs/SPEC-SINKS-SHOP.md`（**不在 main，在分支 `spec/sinks-shop`**，狀態「提案，未實作」；開頭「老師決定（2026-12-21）」段）。已決定、列入規劃的項目：
- **不做**：指定打造、困難菁英掉圖紙、字元抽箱（老師 2026-12-21 作廢）。
- **做（列入規劃）**：稱號詞條與名字顏色賣字元（不加戰力）；武器鍍金（不加戰力，細節待補）；回復藥改成戰鬥中**輸入指令**觸發、每場最多 1 瓶、要進新手教學；鐵匠鋪新分頁「材料合成」（灰材料 6 個換灰通用材料 1 顆）；強化石重新定位成「魔物通用素材」（只改名、不轉檔）；通用材料**維持**不能補 +6～+10。
- 提案價格（模擬建議值，**未定案**）：回復藥 80／天 3、每週補給包 500、稱號詞條 150～1000、名字顏色 300、背包擴充 300／500／800／1200；分 P0～P5 階段。
- **詞條重新打磨**：程式已做、旗標關，見 §4.6（原本列在這裡的「詞條重鑄」）。
- 星圖台開放前要先把字元去處上線（SPEC-SINKS-SHOP §C.4）。

### 4.6 詞條重新打磨【程式已做、旗標 `REFORGE_ON` 關、數字等老師確認】
規格 `docs/SPEC-REFORGE.md`；數字在 `data/reforge.js`，扣費在 `core/gear/reforge.js`（`doReforge`）。只換一條詞條，新舊自己選；按下就扣，留舊不退；分解不退打磨花費。

| 裝備品質 | 字元（`30×COLOR_MUL`） | 通用材料（同色以上可代替，先用顏色低的） |
|---|---|---|
| 綠 | 60 | 灰 ×1 |
| 藍 | 90 | 灰 ×1 |
| 紫 | 120 | 綠 ×1 |
| 橙 | 150 | 綠 ×1 |
| 金 | 180 | 綠 ×1 |

一人一天合計 **3 次**（台灣日 `twDay`）。一天最多花：綠 180、橙 450、金 540 字元。灰／綠通用材料同時能補強化 +1～+4，兩邊搶同一份。沒有新的字元或材料來源。

### 4.7 資源收支表（商店定價用，估算）
> **打怪字元不調高**（老師 2026-12-29）：提過 ×1.5，老師決定不改，因為後面關卡開放後魔物等級更高，字元會自然變多（每場 `20+6·Lv`）。開新區域時用 `shop-price.mjs` 重算一次：看老同學（沒有一次性 1,220）和換藍裝以上的人夠不夠用。

算式 `node tools/nw-sim/shop-price.mjs`；完整表、定價原則與敏感度在 `docs/SPEC-SHOP-V2.md` §2。新版商店階段 `'3t'` v3.18.44 已開。每日、每週上限一律「日期比紀錄新」才重置（`core/util/period.js`）。

| 一學期 14 週（新同學） | 慢（5～8 字/分） | 中（9～17） | 快（≥18） |
|---|---|---|---|
| 總收入（打怪＋一次性約 1,220＋分解） | 3,715 | 5,240 | 7,078 |
| 必要強化（穿著 5 格到 +5，含換裝損耗 20%） | 2,160 | 3,600 | 5,400 |
| 自由字元（每週） | 1,555（111） | 1,640（117） | 1,678（120） |

前提：場數取 `research/BALANCE-GEAR-LOOP.md`；裝備顏色慢＝武器綠防具灰、中＝全綠、快＝全藍（**高一色也強化到 +5，自由字元全部變負數**）；活動、紀錄榜、回饋沒算；+6 以上算自由花用。**不是學生實際存款**，收入 ±30% 或沒有一次性字元時結論會變。

### 4.8 珊瑚海岸（段 `'3b'`，程式已做、未開放；`data/coast.js`、`docs/SPEC-COAST-V2.md`）
- 來源：五隻海岸魔物各掉 2 種素材（綠 2～3、藍 1～2）；11 件裝備只在海岸掉（綠～橙，不進隨機裝備箱）；字元與經驗照原式（`20+6·Lv`、`20+3·Lv`，★1～★5＝Lv20～32）。
- 主線 5-1～5-7（一次性）：獵人經驗 560、字元 350、綠通用材料 2、藍通用材料 1、藍色沙灘殼甲（Lv11）、稱號詞條「浪花行者」。背包滿時裝備照舊改給字元。
- 出口：海岸裝備強化照 §4.1，素材用掉它那隻魔物的兩種。
- 信箱裝備 Lv 上限 10→15。

## 5. 保底與隱性保底【現行】
| 保底 | 規則 | 出處 |
|---|---|---|
| 掉裝備保底 | 每隻魔物自己算連續沒掉場數，`p` 每場 +0.10（困難 +0.16），掉了歸 0；存 `nw.bpDry['g:'+魔物]` | `core/gear/loot.js`（`rollLoot`） |
| 紫／橙隱性保底（不顯示給學生） | 單位＝掉落**件數**：連續 7 件沒紫起逐件升機率、第 12 件必出；橙 28 起、45 必出；存 `nw.lootPity` | `data/loot-pity.js`、`core/gear/pity.js` |
| 菁英必掉 | 菁英打贏必掉一件（顏色表偏高、金不掉） | `core/gear/loot.js` |
| 圖紙保底 | 掉裝備旗標關時才用（`BP_PITY 5`），現行路徑不用 | `data/rewards.js`（`BP_RATE`、`BP_PITY`） |
| 幸運詞條 | 只放大「起點機率」，**不乘保底** | `core/gear/loot.js`、`core/gear/affix-eco.js` |
| 通用池硬保底 | 【計畫中】藍通用材料 30 場、保護石 25 場 | `docs/SPEC-DROP-POOL.md`（分支 `spec/drop-pool`） |

## 6. 加成與上限一覽

| 加成 | 數字 | 出處 |
|---|---|---|
| 財富（打完字元 +%） | 全身上限 **+10%**，只有防具出；四階區間 0.5～5% | `data/affixes.js` `coin`、`core/gear/affix-eco.js` |
| 求知（打完經驗 +%） | 全身上限 **+3%**，只有頭盔／盔甲出 | `data/affixes.js` `exp` |
| 幸運（掉裝備起點機率 ×(1+%)） | 全身上限 **+6%**，只放大起點、不乘保底 | `data/affixes.js` `drop`、`core/gear/loot.js` |
| 財富／求知／幸運互斥 | 同一件最多 1 條（`luck: 1`） | `data/affixes.js` |
| 星圖寶藏區（字元） | +5／+5／+5／+10%（合計 25%；**段 5 未開＝目前 0**） | `data/starchart.js:40-44` |
| 字元倍率上限 | `1+min(30%, 星圖寶藏＋財富)`，星圖本身已超過 30% 時不被砍 | `core/gear/affix-eco.js`（`coinMulOf`） |
| 困難 | 見 §2.3（材料 ×1.5、掉裝備 ×1.4、保護石 ×1.4、經驗字元 ×1.0） | `data/difficulty.js`、`data/hard-tempo.js` |
| 運動會箱 | 5／10／15／30 場 → 綠／藍／紫／橙 | `data/events.js` |
| 通用材料補材料上限 | 一半（`UST_CAP 0.5`）、+5 以上不能補 | `data/ust.js`、`core/gear/ust.js` |
旗標：詞條 `AFFIX_ON`（預設開，localhost 可用 `__NW_AFFIX__=false` 關）：`config/flags.js`、`core/gear/affix-flag.js`。詞條規格 `docs/GEAR-SPEC.md` §5.7；上線詞條資料 `data/affixes.js`、骰法 `core/gear/affix-roll.js`、加總與上限 `core/gear/affix-sum.js`、戰鬥效果 `core/combat/affix-fx.js`、卡片 `screens/gear-card-affix.js`。

## 7. 已知的失衡與缺口（引自 RESOURCE-MAP，本次未逐項重驗；有修的請更新這裡）
- 沒有水槽：回復藥、星星（段 5 未開）、圖紙、稱號。
- 水槽弱：字元（只有強化＋商店每日 1,180）、灰綠材料（只有強化）。
- 緊的資源：藍材料（商店不賣、只有炎牙狼區掉）、保護石、高段強化一天 3 次。
- 文件與程式不一致：`UP_TABLE.mc:'green'` 與 `upMaterial`、`FORGE_INTRO_LOOT` 寫最高 +5 等 9 條，見 RESOURCE-MAP §4(c)。
- 同一概念多處定義：強化花費（`data/enhance.js` vs `data/gear.js`）、商店（`data/shop.js` vs `data/ust.js`）、掉落機率（`core/gear/loot.js` vs `data/difficulty.js` vs `data/loot-balance.js`）。

## 8. 規格與研究文件索引
| 主題 | 檔案 | 在 main？ |
|---|---|---|
| 掉裝備循環規格 | `docs/SPEC-GEAR-LOOP.md`、`docs/BALANCE-GEAR-LOOP.md`（`docs/research/`）、`docs/HANDOFF-GEAR-LOOP.md` | 是 |
| 強化 +10 | `docs/SPEC-ENHANCE-10.md`、`docs/BALANCE-ENHANCE-10.md` | 是 |
| 商店與委託板 | `docs/SPEC-SHOP-BOARD2.md` | 是 |
| 新世界企畫（用詞表） | `docs/GDD-NEWWORLD.md` | 是 |
| 平衡公式庫 | `docs/research/FORMULAS-BALANCE.md`、`tools/nw-sim/loot-formula.mjs` | 是 |
| 裝備與詞條規範 | `docs/GEAR-SPEC.md` | 是（本次自 `spec/affix-pool` 搬入） |
| 困難節奏 | `docs/SPEC-HARD-TEMPO.md`、`docs/research/HARD-LINE.md`、`tools/nw-sim/hard-line.mjs` | 是（本次自 `spec/hard-tempo` 搬入） |
| 資源盤點 | `docs/RESOURCE-MAP.md` | **否**，分支 `docs/resource-audit` |
| 通用掉落池 | `docs/SPEC-DROP-POOL.md` | **否**，分支 `spec/drop-pool` |
| 消耗出口與商店改版 | `docs/SPEC-SINKS-SHOP.md` | **否**，分支 `spec/sinks-shop` |
| 沙盒帳號 | `docs/TEACHER-SANDBOX.md` | 是 |

查詢提醒：改任何數字前，先改 `data/` 對應檔，再同步這份與上面的規格；用公式算、不要為了「試試看」跑模擬（`CLAUDE.md`）。

made by 資訊老師黃博胤
