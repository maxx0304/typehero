# 工作回顧：為什麼第一次算裝備／詞條／防禦數值沒用到老師的強度公式

> 範圍：只讀檔與 git 紀錄，未改遊戲程式、未跑模擬。強度公式＝`docs/research/FORMULAS-BALANCE.md`＋`tools/nw-sim/loot-formula.mjs`（F1 裝備強度、F2 g_ref、F4 打贏秒數 TTK、F7 招式傷害／受傷速率、F5c 血量倍率）。
> 日期：2026-12-22

## 結論

**根因＝B 為主（約 55%）、C 次之（約 40%）、A 很少（約 5%）。**
公式庫與使用說明其實有寫，但只出現在 `tools/nw-sim/README.md` 表格第 21 列（一句「設計用，最後仍用模擬驗收」）；所有「開工前一定會讀」的指引文件（CLAUDE.md、AI-CONTEXT、typehero-map）都只寫「數值用 nw-sim **模擬**」，等於把人導向模擬、不是公式。再加上派工 prompt 沒有點名公式，子代理就自己重寫一套。

## 1. 各份數值文件／腳本有沒有用到公式庫

公式庫完成於 2026-12-12（最後 commit `2d6626d`），早於詞條規格 9 天，所以「還沒有」不是原因。

| 文件／腳本 | 有引用 FORMULAS-BALANCE／loot-formula？ | 實際用了什麼 |
|---|---|---|
| `docs/SPEC-AFFIX-POOL.md`（`b6cce41`；`e3218de`、`326e516` 只是補丁） | **沒有**（全文無 `FORMULAS`、`loot-formula`、F1～F7） | 自己的「§1 現況盤點：傷害公式」＋§3 新防禦公式 `防禦÷(防禦＋25×魔物Lv＋100)`、上限 20%（`SPEC-AFFIX-POOL.md:20`、`:117～122`） |
| `tools/nw-sim/affix-pool.mjs`（`b6cce41`） | **沒有**。檔頭第 2～3 行說「現況」直接 import 遊戲公式（`core/gear/formula.js` 的 weaponAtk／armorValue、`core/combat` 的 monDmg／regionLv），第 6～10 行為 import 清單 | 沒有 TTK（F4）、沒有受傷速率（F7 `hurtRate`）、沒有 g_ref（F2）。自己寫 `DEF2`、`cutOf`（第 21～36 行）與 `AFFIX` 詞條表；以「代表性存檔的戰力倍率」做表，而不是強度線。用的是遊戲本身的公式（算「現況」），不是平衡公式庫（算「該設多少」） |
| `docs/GEAR-SPEC.md`（`b62417d`、`a74a9eb`，同分支） | **沒有**（全文無 `FORMULAS-BALANCE`／`loot-formula`） | 防禦改 `防禦÷(防禦＋30×魔物Lv＋100)`、上限 18%（`GEAR-SPEC.md:10`、`:306`、`:426`）；詞條上限用「同格減傷 ≤ 15%」之類的**手訂**門檻（`:270`、`:306`） |
| `tools/nw-sim/gear-spec.mjs`（同分支） | **沒有**（import 清單第 6～15 行：weaponAtk、uOf、monDmg、nwMaxHp、strikeDamage、atkInterval、castTime、`STD_SECS`、`STD_SECS_LOOT`） | 第 262～265 行 `fight()`：`secs = std / gear.out * skill.spd * Math.exp((rnd()-.5)*.5)`——**自己寫的逐場隨機模擬**，用 `STD_SECS` 表格＋隨機，不是 F4 解析式。老師說的「模擬也是隨機取數，等於數學算」就是指這裡 |
| `docs/SPEC-HARD-TEMPO.md`（`spec/hard-tempo`，`855a7f8`、`baaa403`） | **有**（`:14`、`:231`、`:236`） | 引用「血＝(440+20Lv)×0.4、單下＝6+0.9Lv、標準秒≈135+7.03Lv」、`loot-formula.mjs table`、g_ref。但這是主 session 在 jsonl 第 11495 行派工 prompt **明確寫出**「就是 docs/research/FORMULAS-BALANCE.md……F1、F2、F4、F7」之後才有的 |

另見：`hard-line.mjs`、`loot-affix.mjs` 有引用 FORMULAS-BALANCE（repo 內全文檢索僅此 4 處：SPEC-HARD-TEMPO、hard-line.mjs、loot-affix.mjs、tools/nw-sim/README.md）——也就是說**除了 nw-sim README，沒有任何指引文件指向它**。

## 2. 指引文件逐份檢查

| 文件 | 有無提到公式庫 | 位置 | 明確度 |
|---|---|---|---|
| `CLAUDE.md` | 無 | `:48`「試玩數值用 `tools/nw-sim/`（依真實學生手速模擬），不要憑感覺調」 | **反向引導**：只說模擬，沒說先用公式 |
| `docs/development/AI-CONTEXT.md` | 無 | `:16`「數值：不憑感覺調，用 `tools/nw-sim/` 模擬、golden 比對」；`:35` 目錄表 | 同上，只列 nw-sim 目錄 |
| `docs/development/WORKFLOW.md` | 無（`強度`、`平衡`、`nw-sim` 均無命中） | — | 沒寫 |
| `.claude/skills/typehero-map/SKILL.md` | 無 | `:33`「數值、公式 → `core/<領域>/`；`data/`；`tools/nw-sim/` 模擬」 | 只指到模擬 |
| `docs/BALANCE.md` | **無**。開頭（`:1～10`）自稱「血量、傷害、經驗、等級、難度層級的**唯一規格書**」，指向 `oldworld/tuning.js`；§7（`:355` 起）的 `ctk0／slope`（`:113`、`:124～126`）是舊世界、新世界 V2 已不用（SPEC-HARD-TEMPO `:14` 自己指出） | — | **會誤導**：「唯一規格書」＋沒有「已被取代」警語，AI 讀到會當成現行數值依據 |
| `tools/nw-sim/README.md` | **有** | `:21`（第 21 列）「平衡公式庫（`docs/research/FORMULAS-BALANCE.md`）……設計用，最後仍用模擬驗收」 | 只是表格一列、沒有「做平衡先用它」；而且同表前 20 列都是模擬器，容易被當成其中一個工具 |
| `docs/HANDOFF.md` | 無（無 `FORMULAS`、`loot-formula`） | 多處寫「用 tools/nw-sim 重算」（如 `:394`、`:311`） | 只指向模擬 |

`FORMULAS-BALANCE.md` 自己開頭（`:1～5`）寫得很清楚：「設計新區域、魔物、武器時『算』而不是『打』」。問題是**沒有人指到它**。

## 3. 根因判斷

- **A（沒寫）~5%**：不是完全沒寫——公式庫本身、README 一列都存在。
- **B（寫了但不夠明確／埋太深／被舊文件誤導）~55%**：入口文件（CLAUDE.md `:48`、AI-CONTEXT `:16`）只說「用 nw-sim 模擬」，沒有「公式優先、模擬只驗收」；FORMULAS-BALANCE 只被 README 一列指到；BALANCE.md 自稱唯一規格書又是舊世界曲線。
- **C（寫了沒照做／派工沒帶入）~40%**：主 session 派工 prompt（jsonl 第 9260 行，`description:"數值盤點與詞條池設計"`）全文 0 次出現 `FORMULAS`／`loot-formula`／「強度」，步驟 A 還叫子代理「找出遊戲真正的傷害公式」「用代表性存檔算戰力」，沒有要它用 F1/F4/F7。jsonl 中第一次把 FORMULAS-BALANCE 寫進派工 prompt 是第 11495 行，也就是老師追問「我記得有強度線」之後。主 session 自己在更早的第 4124／4139 行其實讀過 README 的那一列，但沒把它轉成派工指示。

一句話：**公式庫存在，但入口文件只喊「模擬」，派工又沒點名，所以子代理自己重造輪子。**

## 4. 修正建議（最少改動，3 個檔 + 1 個警語）

diff 形式建議，**未實際修改**。

### 4.1 `CLAUDE.md` 第 48 行
```diff
-- 試玩數值用 `tools/nw-sim/`（依真實學生手速模擬），不要憑感覺調。
+- **平衡／數值設計（血量、傷害、防禦、裝備強度、詞條上限、難度）一律先用 `docs/research/FORMULAS-BALANCE.md`
+  的公式（`tools/nw-sim/loot-formula.mjs`：F1 裝備強度、F2 g_ref、F4 打贏秒數 TTK、F7 受傷速率）算，
+  不要另寫一套、也不要用隨機模擬「試」數值；`tools/nw-sim/` 逐場模擬只用來最後驗收。**
+  新文件／新腳本若算數值，必須註明引用了哪幾條 F，沒引用要寫原因。
```

### 4.2 `docs/development/AI-CONTEXT.md` 第 16 行
```diff
-- **數值**：不憑感覺調，用 `tools/nw-sim/` 模擬、`tools/golden/check.sh` 比對。
+- **數值**：不憑感覺調。**先用 `docs/research/FORMULAS-BALANCE.md` 的公式算（設計）**，再用 `tools/nw-sim/` 模擬驗收、`tools/golden/check.sh` 比對。
+  派子代理做任何數值工作時，派工 prompt 必須寫明「以 FORMULAS-BALANCE 的 F1/F2/F4/F7 為基礎」。
```

### 4.3 `docs/development/WORKFLOW.md`（新增一小節，放在「規格／設計」相關段落）
```diff
+### 數值／平衡設計檢查表
+1. 先讀 `docs/research/FORMULAS-BALANCE.md`「公式一覽」，列出這次用到哪幾條 F。
+2. 用 `node tools/nw-sim/loot-formula.mjs table|hp` 算；中位手速取中間值，不用隨機模擬取數。
+3. 規格文件開頭寫「引用公式：F? F? …；沒引用 F? 的原因」。
+4. 最後才用 `tools/nw-sim/` 驗收（驗收不等於設計）。
```

### 4.4 `.claude/skills/typehero-map/SKILL.md` 第 33 行
```diff
-| 數值、公式（傷害、打造、獎勵、排名） | `core/<領域>/`；參數在 `data/` | `npm run unit`、golden、`tools/nw-sim/` 模擬 |
+| 數值、公式（傷害、打造、獎勵、排名） | `core/<領域>/`；參數在 `data/` | **先讀 `docs/research/FORMULAS-BALANCE.md`**（平衡設計用公式算）；`npm run unit`、golden、`tools/nw-sim/` 模擬驗收 |
```

### 4.5 `docs/BALANCE.md`（開頭第 1～10 行，緊接標題後）
```diff
 # 數值平衡總表（BALANCE）
+
+> ⚠️ **本文件是舊世界（oldworld）的數值。§7 的 `ctk0／slope` 難度層級曲線新世界 V2 已不用（一律 B 層、程式裡沒有 ctk0）。**
+> **新世界的血量、傷害、標準秒、裝備強度請看 `docs/research/FORMULAS-BALANCE.md`（`tools/nw-sim/loot-formula.mjs`）與 `data/balance.js`。**
```
並把 `:3` 的「唯一規格書」改成「**舊世界**的唯一規格書」。

### 4.6 `tools/nw-sim/README.md` 開頭（第 3 行之前）
```diff
 純 node，不開瀏覽器。數字依真實學生手速模擬，**不要憑感覺調數值**。
+**設計（決定數字）先用 `loot-formula.mjs` 的公式（見表中 `loot-formula.mjs` 列、`docs/research/FORMULAS-BALANCE.md`）；本目錄其他模擬器只用來驗收。**
```

### 4.7 主 session 習慣（不用改檔）
派數值類子代理時，prompt 固定帶一句：「強度基準＝`docs/research/FORMULAS-BALANCE.md` F1/F2/F4/F7；先用公式算，不跑隨機模擬；文件開頭列引用的 F」。

## 5. 對現有成果的影響（供老師決定，未動手）
- `SPEC-AFFIX-POOL`／`GEAR-SPEC` 的防禦常數（25／30×Lv、上限 20%／18%）與詞條上限是手訂，應用 F7 `hurtRate(lv, cut)`、F4 TTK 重新驗：整身防禦的 `cut` 要讓 `expectedDowns`、`surviveSecs` 落在強度線目標內。
- `gear-spec.mjs` 的 `fight()` 隨機項 `Math.exp((rnd()-.5)*.5)` 可整個拿掉，改成 `ttk()`（F4）與 `hurtRate`（F7）取中位手速的解析結果，同時符合老師「取中間值、不用模擬」的要求。

— 以上證據：`git show b6cce41:docs/SPEC-AFFIX-POOL.md`、`git show b6cce41:tools/nw-sim/affix-pool.mjs`、`docs/GEAR-SPEC.md`、`tools/nw-sim/gear-spec.mjs`（分支 `spec/affix-pool`）；`CLAUDE.md:48`、`AI-CONTEXT.md:16`、`BALANCE.md:1～10,113,124`、`tools/nw-sim/README.md:21`、`SPEC-HARD-TEMPO.md:14,231,236`；jsonl 第 9260、4124／4139、11495 行。

made by 資訊老師黃博胤
