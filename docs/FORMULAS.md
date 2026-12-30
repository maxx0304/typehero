# 打字勇者 公式總表（「數值怎麼算」的唯一入口索引）

> **改任何數值（血量、傷害、防禦、裝備、詞條、強化、掉落、獎勵、難度、倍率）之前，先讀這份與 [`ECONOMY.md`](ECONOMY.md)。** 改了公式或倍率，要**同步更新這兩份**（`ECONOMY.md` 講「東西怎麼流動」，這份講「數字怎麼算」）。
> 用公式算，不憑感覺；老師沒叫你模擬、也沒指定特別值，就不要跑模擬、不要另寫一套公式（`CLAUDE.md`）。
> 基準：origin/main **3.18.41**（2026-12-22）的程式與資料，已逐條對過。**數字以程式與規格為準、每條標出處；查不到就寫「未查到」，不要編。**
> 狀態標記：**【現行 3.18.41】**＝已在 main（3.18.41 版）；**【現行 3.18.42】**＝已實作（3.18.42 發版分支）；**【計畫中】**＝只有提案。
> 本檔提到的程式檔路徑用反引號寫，`npm run check`（`tools/architecture/formulas-check.mjs`）會檢查它們還在不在、關鍵資料檔有沒有被引用。**只在規格分支才有的檔案，不要用反引號寫路徑**（會被誤報）。

## 0. 怎麼用（給下一個 AI）

1. 先在下面「索引表」找到你要改的那條，**照「程式位置」開檔、照「規格出處」讀原因**；數字只改資料檔（`data/`），公式只改一處。
2. 要設計新區域／魔物／武器的強度：用 `docs/research/FORMULAS-BALANCE.md` 的 F1～F8 與 `tools/nw-sim/loot-formula.mjs`（`table`／`hp` 指令）**算**，在規格開頭寫「引用公式：F?」。
3. 改完：更新本檔該條（含狀態）、`ECONOMY.md` 對應列、單元測試；`npm run check`。
4. 派子代理做數值工作時，派工提示要包含「範本片段」（見 `docs/development/AI-CONTEXT.md`「派子代理的提示範本」）。

## 1. 總索引

| # | 項目 | 狀態 | 詳見 |
|---|---|---|---|
| 2 | 魔物血量、單下傷害、出招間隔、讀條；玩家打字傷害、連擊、區域上限；武器攻擊力、品質、強化倍率 | 現行 | §2 |
| 3 | 強化成功率與消耗、保護石、一天高段上限、分解退款、通用材料補材料 | 現行 | §3 |
| 4 | 防禦：舊 `min(18%, DEF/(DEF+30·Lv+100))`（旗標關時仍用）；新兩層（現行 3.18.42） | 舊（旗標關時仍用）／現行 3.18.42 | §4 |
| 5 | 詞條擲骰（槽數、稀有度、階、區間）、群組上限、戰鬥詞條常數 FXC、暴擊、經濟類 | 現行 | §5 |
| 6 | 困難節奏（Lv+10、血傷、讀條、間隔、連擊）、HARD-LINE 通過率模型 | 現行／研究工具 | §6 |
| 7 | 經驗與字元、獵人經驗曲線、掉落（機率、保底、顏色）、材料與強化石與保護石、困難倍率、星圖上限、運動會門檻 | 現行 | §7 |
| 8 | 強度線公式庫 F1～F8、`loot-formula.mjs` | 研究工具（設計用） | §8 |
| 9 | 通用掉落池（能量／額度） | 計畫中 | §9 |

## 2. 戰鬥與強度

| 名稱 | 公式（白話＋式子） | 變數 | 程式位置 | 規格出處 | 單元測試 | 狀態 |
|---|---|---|---|---|---|---|
| 魔物血量（新世界，V2 開） | 基準血 `(440+20×Lv)` 乘魔物自己的 `hpMul`、乘 V2 係數 `k=0.4`。式子：`round((440+20·Lv)×hpMul×0.4)`。例：Lv22＝880×hpMul×0.4＝352×hpMul | `Lv`＝魔物等級；`hpMul`＝魔物欄位（`data/monsters.js`，未逐隻抄）；`k`＝`NW_V2_PARAMS.k` | `core/combat/monsters.js`:`nwMaxHp`／`monMaxHp`；`data/balance.js`（`BAL.hpBase 440`、`hpPerLv 20`、`NW_V2_PARAMS.k 0.4`） | `docs/SPEC-BALANCE-V2.md`；`docs/research/FORMULAS-BALANCE.md` F5 | `core-combat` | 現行 3.18.41 |
| 森林★5 血量 ×1.10 | 只在森林★5（基準等級 Lv22）、掉裝備旗標開時再乘 1.10；困難節奏等級 +10 時用「基準等級」判斷，不會誤乘 | `FOREST5_HP_LOOT=1.10` | `core/combat/monsters.js`:`nwMaxHp`；`data/loot-balance.js` | `docs/research/BALANCE-GEAR-LOOP.md` | `core-combat` | 現行 3.18.41 |
| 魔物單下傷害 | `max(4, round((6+0.9×Lv) × 招式倍率 mul))`；例：Lv22＝25.8×mul | `Lv`、`mul`（`data/monsters.js` 的 `ATTACK_DMG`／招式 `mul`） | `core/combat/monsters.js`:`monDmg`；`data/balance.js`（`BAL.atkBase 6`、`atkPerLv 0.9`） | FORMULAS-BALANCE F7 | `core-combat` | 現行 3.18.41 |
| 重壓（Alt 舉盾那招） | 沒擋住只扣一次、傷害 ×1.5；魔物倍率 `st.mul` 先乘 | `slam` | `core/combat/damage.js`:`strikeDamage` | `docs/SPEC-BALANCE-V2.md` | `core-combat` | 現行 3.18.41 |
| 出招間隔 | `t = 30 − 15×(Lv−1)/54`，乘層級係數（V2 開時層級 B：×1）；炎牙狼生氣時減半 | `Lv`、`TIERS[B].slow=1` | `core/combat/monsters.js`:`atkInterval`；`data/balance.js`（`TIERS`） | `docs/SPEC-BALANCE-V2.md` | `core-combat` | 現行 3.18.41 |
| 讀條秒數 | `max(castMin, cast − floor(Lv/15)) × castMul`；層級 B：cast 8、castMin 4、castMul 1.5 | `Lv` | `core/combat/monsters.js`:`castTime`；`data/balance.js` | 同上 | `core-combat` | 現行 3.18.41 |
| 玩家打字傷害（一題） | `round(9 × 打對字數 × 武器特技倍率 × 連擊倍率 × 生氣倍率 × 流派打字折扣 × 星圖倍率)` | `BAL.perChar=9`；`連擊倍率＝1+0.02×min(20,連續全對題數)`（最高 ×1.40）；生氣＝魔物血量 ≤50% 時承傷 ×1.2；星圖倍率＝`1+力量／狀態+專注（全對）+閃避後下一題`（星圖台沒開＝全 0） | `screens/battle.js`:`submit`（約 281～283 行）；常數 `data/balance.js`（`BAL`） | FORMULAS-BALANCE F3、F4 推導 | `screens-battle-fx`、`core-combat` | 現行 3.18.41 |
| 武器特技倍率 | 法杖每 5 題詠唱 ×3（全對才算）；短刀連環斬 `clamp(1.2+字數/秒×0.5, 1.2, 3.2)`；弓每一輪有 3 發 ×2；弩每發 ×0.5、累積滿 `gaugePer` 字齊射（齊射細節見 FORMULAS-BALANCE「F4 的推導」） | `chantEvery 5`、`chantMul 3`、`sharpShots 3`、`sharpMul 2`、`flurryMin/Max/Slope`、`arrowMul 0.5`、`gaugePer 22` | `screens/battle.js`:`submit`；`data/balance.js`（`BAL`） | FORMULAS-BALANCE F3 | `screens-battle-fx` | 現行 3.18.41 |
| 打到魔物的傷害 | `dmg × gearMul`，`gearMul = min(區域上限, 武器攻擊力÷100)`；區域上限：草原 1.76、森林 2.10；沒帶區域用 2.10 | `GEAR_CAP_LOOT` | `core/gear/stats.js`:`gearMul`；`data/loot-balance.js`（`GEAR_CAP_LOOT`） | FORMULAS-BALANCE「決定紀錄補充」 | `core-gear`、`core-gear-formula` | 現行 3.18.41 |
| 武器攻擊力 | `round((97+3×裝備等級) × 品質倍率 × (lo+(hi−lo)×r/100) × enhMul(+N))`；`r` 是 0～100 的骰值 | 品質倍率 `QUALITY_MUL`：灰 1.00／綠 1.06／藍 1.12／紫 1.19／橙 1.32／金 1.35；骰值範圍 `ROLL_RANGE`：灰 .96～1.00、綠 .97～1.02、藍 .98～1.04、紫 .99～1.06、橙 1.00～1.08、金固定 1.05 | `core/gear/formula.js`:`weaponAtk`、`uOf` | `docs/SPEC-GEAR-LOOP.md` §2.4；FORMULAS-BALANCE F1 | `core-gear-formula` | 現行 3.18.41 |
| 強化倍率 | `enhMul(p) = 1 + 0.02×min(p,5) + 0.01×max(0,p−5)`（+5＝×1.10、+10＝×1.15）；只乘基底，不放大詞條 | `ENH_PER 0.02`、`ENH_PER_HI 0.01` | `core/gear/formula.js`:`enhMul`；`data/enhance.js`（`ENH_PER_HI`） | `docs/SPEC-ENHANCE-10.md` | `core-gear-formula`、`core-enhance` | 現行 3.18.41 |
| 武器等效倍數 u（F1） | `u = (97+3Lv)/100 × 品質倍率 × 骰值 × enhMul`；武器攻擊力＝100u | — | `core/gear/formula.js`:`uOf`；研究版 `tools/nw-sim/loot-formula.mjs` | FORMULAS-BALANCE F1 | `core-gear-formula` | 現行 3.18.41 |
| 防具舊基底（詞條旗標關時） | 頭盔生命 `10+150×(u−1)`、盔甲受傷少 `0.05+0.5×(u−1)`（上限 35%）、護手舉盾秒 `0.2+2×(u−1)`、護腳預警秒 `0.10+1×(u−1)` | `ARMOR_BASE`、`ARMOR_SLOPE`、`ARMOR_CUT_CAP 0.35` | `core/gear/formula.js`:`armorValue` | `docs/SPEC-GEAR-LOOP.md` | `core-gear-formula` | 現行 3.18.41 |
| 防具新基底（詞條旗標開） | 防禦 `round(部位權重×0.55×裝備等級×DQ×骰值×enhMul)`，部位權重：盔甲 3／頭盔 1.5／護手 1／護腳 1；DQ：灰 1／綠 1.25／藍 1.6／紫 2.0／橙 2.6／金 2.7。頭盔生命 `round(1.2×core2)`；護手舉盾 `0.05+0.02×core2`；護腳預警 `0.03+0.012×core2`；`core2=(2+Lv)×品質倍率×骰值×enhMul` | `DEF2` | `core/gear/def2.js`:`defOf`／`helmHp`／`shieldSec`／`warnSec`；`data/gear-def2.js` | GEAR-SPEC §2.2～2.3（分支 spec/affix-pool 的 docs/GEAR-SPEC.md） | `core-affix` | 現行 3.18.41 |
| 戰力（顯示用、榜單用） | `itemPower ＝ round(B×L) ＋ round(K×Σe)`。B＝`gearPowerOf`（`POWER_BASE` 灰 10／綠 22／藍 34／紫 46／橙 58／金 70＋強化，+6 起每級減半）；L＝這件 `uOf` ÷ 同品質同強化、預設等級（`LV_BY_COLOR`）、骰 50 的 `uOf`（沒有 lv 也沒有 r 的舊件 L＝1，無詞條裝備戰力不變）；e＝每條詞條折成「全身有效強度 %」：鋒利 v÷武器攻擊力×100、強襲 v、會心 0.5v、致命 0.05v、先手 v÷25、終結 0.5v、借力／盾勢取較大值×0.3、燒傷／冰凍／緩速／暈眩由 `FXC` 常數算一場觸發量、反擊 v÷25×8×0.5、烈焰加深乘在燒傷、重擊加在暈眩秒數；防禦、控場、回血類（堅固、厚甲、強健、壯碩、護盾、減傷、穩盾、復原、見招拆招、淨化、冰凍、緩速、暈眩、吸血、傷口癒合）折成少受傷 % 再 ×0.5；經濟類（財富、求知、幸運、藥師）× 0.3。K＝2.4（校準＝全部詞條 T1～T4 中位值平均每條約 2.5 點）。**人物總戰力**＝每件 `round(B×L)` 加總＋`round(K×Σe)`，Σe 用整身 `sumAffix`（含各條與群組上限）重算，超過上限不加分。**升降箭頭**＝換上去後總戰力 − 現在總戰力（紅▲變強、綠▼變弱，持平不畫）。顯示位置：裝備卡（圖示右邊資訊欄）、人物欄每格與上方總戰力、背包頂端、鐵匠鋪打造確認與強化頁、委託板「你的戰力」、組隊房間「你 N／建議 M」、榜單 `nwPw` | `POWER`（K、DEF_W 0.5、ECON_W 0.3、NQ 25 等）、`POWER_BASE`、`PER_HI` | `data/power.js`；`core/gear/power.js`:`itemPower` 的詞條部分；`core/gear/power-view.js`:`bodyPower`／`totalPower`／`powerLine`；`core/gear/items.js`:`itemPower`；`data/gear.js`；`data/enhance.js` | `docs/SPEC-ENHANCE-10.md` §A.1；老師 2026-12-22 定案 | `core-gear-power`、`core-gear-power-card`、`core-gear`、`core-enhance` | 現行 3.18.42 |
| 標準秒數（目標打贏時間） | 資料 `data/std-secs.js`；擬合式 `STD_SECS ≈ 135.1 + 7.03×魔物Lv`，`stdCorr(星)=1+0.03×(星−1)`；`T0=11 秒` | — | `data/std-secs.js`；研究 `tools/nw-sim/loot-formula.mjs` | FORMULAS-BALANCE F5b | — | 現行（資料）／研究（擬合式） |

### 2.9 珊瑚海岸（段 `'3b'`，未開放；數字全在 `data/coast.js`，規格 `docs/SPEC-COAST-V2.md`）

| 名稱 | 公式 | 變數 | 程式位置 | 單元測試 | 狀態 |
|---|---|---|---|---|---|
| 海岸血量倍率 | 上面的魔物血量式再乘 `COAST_HP[基準等級]`（只限 `region:'coast'`） | Lv20／23／26／29／32＝0.74／0.76／0.72／0.73／0.87 | `core/combat/monsters.js`:`nwMaxHp` | `core-coast` | 程式已做、未開放 |
| 海岸武器上限 | `gearMul` 上限 2.35；沒帶區域的預設也改 2.35 | `COAST_GEAR_CAP` | `data/loot-balance.js` | `core-coast` | 同上 |
| 海岸菁英招式上限 | `am = min(菁英 am, 1.4)` | `COAST_ELITE_AM_MAX` | `core/combat/coast-rules.js` | `core-coast` | 同上 |
| 海岸困難節奏 | 血 ×1.1；間隔倍率沿用森林列；不做連擊；Lv+10、傷 ×1.4 同其他區 | `COAST_HARD` | `data/hard-tempo.js` | `core-coast` | 同上 |
| 浪潮與潮濕 | ★2 起；約每 25±3 秒、隨機一線、泡泡 2 秒、停 6 秒；停留中站著或跨過→潮濕 8 秒（離開水才倒數、不疊加）。打字與連射傷害 ×0.85（`hitMonster` 最後一步；流派、詞條燃燒與反擊不乘）；防禦值 `GS.def` ×0.8（進 `twoLayer` 之前） | `TIDE` | `core/combat/tide.js` | `core-coast` | 同上 |
| 海龜縮殼 | 血量第一次 ≤75／50／25% 各一次；縮殼中所有傷害 ×0.5；敲開後 8 秒 ×1.5；滿 60 秒自己開。單人連續 3 題全對，2／3／4 人加總 5／7／9 | `SHELL` | `core/combat/shell.js` | `core-coast` | 同上 |
| 海鷗三連啄 | 出招時 40% 換成三連啄；3 下、每下 `mul` 0.35、間隔 ★1～★5＝1.4／1.4／1.2／1.2／1.0 秒，預告＝間隔（≥0.9） | `PECK` | `core/combat/peck.js` | `core-coast` | 同上 |

**標準秒數（F5b）**：螃蟹、彈塗魚、海鷗、螳螂蝦照 `SPEC-COAST-V2` §6。**海龜**＝原估 `[230,256,275,300,381]` ＋ `3 × 0.5 × 60 = 90` 秒＝`[320,346,365,390,471]`。算法：11 字/分時一題約 34～45 秒（F4 每題秒數 `L×60/cpm×e^(0.3²/2)+0.5`，cpm＝11×0.75×0.85），連對 3 題要約 100 秒以上，超過 60 秒上限，所以每次縮殼都是「半傷 60 秒、沒敲開」，等於多花 30 秒。手快的人敲得開，實際多花的時間較少。

## 3. 強化與分解

| 名稱 | 公式 | 變數 | 程式位置 | 規格出處 | 單元測試 | 狀態 |
|---|---|---|---|---|---|---|
| 強化成功率與消耗 | `UP_TABLE` 第 i 列＝從 +i 衝 +(i+1)：+1～+5 成功率 1；+6 0.80、+7 0.65、+8 0.50、+9 0.40、+10 0.30。字元 `row.coins × COLOR_MUL[顏色]`，由 +0→+1 起依序 20／35／55／80／110／110／115／150／210／300；材料數 1／1／2／2／3／2／2／2／2／3 | 失敗掉 1 級機率：+8～+10 三列各 0.5，其餘 0；`COLOR_MUL`＝灰 1／綠 2／藍 3／紫 4／橙 5／金 6；藍色裝備 +6 起材料收綠（`mc`） | `data/enhance.js`（`UP_TABLE`、`ENH`）；`data/gear.js`（`COLOR_MUL`）；`core/gear/enhance.js`:`upCost`、`doUpgradeX` | `docs/SPEC-ENHANCE-10.md`；`docs/BALANCE-ENHANCE-10.md` | `core-enhance` | 現行 3.18.41 |
| 保護石與高段上限 | 要掉級時保護石碎掉、擋住掉級；+8～+10（`hi`）一人一天合計 3 次（`ENH.hiDay`） | `ENH.hiDay 3`；保護石 id `protectStone` | `data/enhance.js`；`core/gear/enhance.js`:`hiUsed` | SPEC-ENHANCE-10 | `core-enhance` | 現行 3.18.41 |
| 強化材料種類 | +1～+4 用該魔物第 1 種材料、+5 節點用第 2 種（稀有一點）；通用材料最多補一半（`UST_CAP 0.5`，無條件捨去），+5 那一級不能補 | `UST_CAP` | `core/gear/up-mat.js`:`upMaterial`；`data/ust.js`；`core/gear/ust.js` | SPEC-GEAR-LOOP §4 | `core-gear-ust` | 現行 3.18.41 |
| 分解所得 | 材料 `1+q`、字元 `15+15×q + 強化退款`，`q`＝顏色序（灰 0、綠 1、藍 2、紫 3、橙 4、金 5）；退款＝已投入強化字元（每級 `upCost` 加總，不含失敗重衝）×0.8 無條件捨去；綠以上另掉低一階通用材料（紫以上給藍） | `SALVAGE_MATS_BASE 1`、`SALVAGE_COINS_BASE 15`、`SALVAGE_COINS_PER 15`、`SALVAGE_REFUND 0.8` | `core/gear/salvage.js`:`salvageGain`；`core/gear/salvage-refund.js` | 老師 2026-12-21（8 折） | `core-gear-salvage`、`core-ust-drop-refund` | 現行 3.18.41 |
| 詞條重新打磨（程式已做、旗標 `REFORGE_ON` 關、數字等老師確認） | 字元＝`30 × COLOR_MUL[顏色]`（綠 60／藍 90／紫 120／橙 150／金 180）＋通用材料 1 顆（綠藍最低灰、紫橙金最低綠，同色以上代替、先用低色）；一天合計 3 次。機會＝權重 `RARITY_W` ÷ 池總和 × 階機率 `TIER_P` × 該階區間四捨五入後各值（兩端值是中間值的一半），拿掉和原本相同的 `k`＋`v` 後換算成 100% | `REFORGE { coinBase 30, perDay 3, mat }`；`on≠1` 的詞條不進池 | `data/reforge.js`；`core/gear/reforge.js`:`reforgeTable`、`reforgeCheck`、`doReforge`；`core/gear/affix-pool.js`:`affixPool` | `docs/SPEC-REFORGE.md` | `core-gear-reforge` | 旗標關 |
| 商店通用材料 | 灰 60 字元、綠 250 字元，各一天 1 顆 | `UST_SHOP` | `data/ust.js` | `docs/ECONOMY.md` §4.2 | `core-gear-ust` | 現行 3.18.41 |

## 4. 防禦

| 名稱 | 公式 | 變數 | 程式位置 | 規格出處 | 單元測試 | 狀態 |
|---|---|---|---|---|---|---|
| **防禦（舊，旗標關時仍用）** | `減傷率 cut = min(18%, DEF ÷ (DEF + 30×魔物Lv + 100))`；`strikeDamage` 裡 `dmg − ceil(dmg×cut − 1e-9)`，**至少扣 1**（無條件進位，1～5% 的小減傷會被進位成約 7.7%） | `DEF`＝整身 4 件防禦點＋堅固／厚甲（群組 ≤ +22 點）；分母用「基準等級」，困難節奏也不用 Lv+10 | `core/gear/def2.js`:`cutOf`；`data/gear-def2.js`（`K 30`、`C 100`、`CAP 0.18`）；`core/combat/damage.js`:`strikeDamage` | GEAR-SPEC §2.2、§3（舊公式對照） | `core-affix`、`core-combat` | 舊（旗標關時仍用） |
| **防禦（新，兩層）** | ① **固定扣除** ＝ `min(一招傷害×50%, 0.03 × HM.dmgMul × 防禦值)`；② 再乘 **百分比減傷** `min(50%, 詞條「減傷」dr 加總)`。**實際受傷 ＝ `max(1, (一招 − 固定扣除) × (1 − 百分比))`，小數用機率進位**（`floor(x) + (rnd() < x−floor(x) ? 1 : 0)`，期望值不變）。舉盾擋一半（`ceil(/2)`）放最後；亂打反擊、燃燒、中毒不吃防禦 | `HM.dmgMul`＝戰鬥內難度傷害倍率：困難節奏開＝1.4、一般＝1、困難節奏關＝1.3（`c.base` 已含它，係數**另外再乘一次**；菁英 `EL.am` 不進係數）；`防禦值`＝防具基底防禦（4 件）＋堅固／厚甲；舊的 18% 上限取消（固定扣除已受「≤ 一招 50%」限制） | `core/combat/defend.js`:`twoLayer`；係數 `data/gear-def2.js`（`FLAT_K／FLAT_MAX／PCT_MAX`）；`screens/battle.js`:`resolveStrike` 在 `GS.def` 有值時使用（不動 `core/combat/damage.js`）。研究腳本 tools/nw-sim/defence-formula.mjs | 規格分支 spec/affix-pool 的 docs/GEAR-SPEC.md §3b（讀法：`git show spec/affix-pool:docs/GEAR-SPEC.md`）；對照研究 docs/research/DAMAGE-FORMULAS-OTHER-GAMES.md（規格分支） | `tools/unit/core-defend.test.mjs` | **現行 3.18.42** |
| 新公式的最壞情形 | 森林★5（困難節奏開，一招約 49）：橙 +10（防禦 111）固定扣除 4.7、實際總減傷 9.5%；防禦滿＋減傷 20%（防禦 138）約 29.5%。一般難度（一招 26）：沒詞條 13.4%、防禦滿＋減傷 20% 32.7%、理論極限（減傷 50%）58.0% | 係數 0.03 讓橙 +10 滿裝在森林★5 與舊公式等強（新 12.8%、舊 12.7%） | 同上 | GEAR-SPEC §3b 表格 | — | 現行 3.18.42 |
| 防禦邊際遞減（舊公式） | 同樣 +10 防禦點：森林★5 沒防禦時多減 1.30%、橙 +10 骰滿時多減 0.98%（邊際約降 25%） | — | — | GEAR-SPEC §6.0 | — | 現行（舊公式）；新公式取代 |

## 5. 詞條（3.18.41 已在 main：31 條＋3.18.42 的「減傷」`dr`＝32 條）

| 名稱 | 公式 | 變數 | 程式位置 | 規格出處 | 單元測試 | 狀態 |
|---|---|---|---|---|---|---|
| 槽數 | 灰 0／綠 1／藍 2／紫 3／橙 4／金 4；**前綴（P，數值類）與後綴（S，效果類）各最多 2 條**；同件不重複；幸運類（財富／幸運／求知）同件最多 1 條；經濟類不出在武器 | `SLOTS_BY_COLOR`、`PER_SIDE 2` | `core/gear/affix-roll.js`:`rollAffixes`、`SLOTS_BY_COLOR`；`data/affixes.js`（`PER_SIDE`） | GEAR-SPEC §5.1、§7 | `core-affix` | 現行 3.18.41 |
| 稀有度權重 | 先篩出「該部位能出、沒抽過、前後綴沒滿、品質夠」的詞條，抽中權重＝稀有度權重。權重（綠／藍／紫／橙）：R1 常見 100／100／90／80；R2 少見 0／40／55／65；R3 稀有 0／0／15／30；R4 罕見 0／0／0／30 | `RARITY_W`、`RARITY_NAME` | `data/affixes.js`；`core/gear/affix-roll.js` | GEAR-SPEC §5.3 | `core-affix` | 現行 3.18.41 |
| 階（T1～T4）與最高階 | 最高可出現階：裝備等級 1～3→T1、4～6→T2、7～9→T3、10 起→T4。擲階機率［擲到最高階, 低一階］，其餘低兩階（不低於 T1）：綠 10%／40%、藍 20%／45%、紫 30%／45%、橙 40%／45%。區間內均勻取值（小數取 `dec` 位；整數類 `int` 取下限） | `TIER_P`、`maxTier(lv)` | `data/affixes.js`（`TIER_P`、`AFFIX[k].t`）；`core/gear/affix-sum.js`:`maxTier`、`tierOf`；`core/gear/affix-roll.js` | GEAR-SPEC §5.2 | `core-affix` | 現行 3.18.41 |
| 詞條區間與全身上限 | 每條詞條的 T1～T4 區間 `t`、全身上限 `cap` 都在資料表（例：鋒利 cap 6；堅固 cap 16；強健 cap 10；會心 cap 10；先手 cap 50；財富 cap 10；幸運 cap 6；求知 cap 3）。**數字全以 `data/affixes.js` 為準，這裡不重抄區間** | `AFFIX` | `data/affixes.js` | GEAR-SPEC §5.4、§6.1 | `core-affix` | 現行 3.18.41 |
| 群組上限 capEffect | 每條先過自己的全身上限，再過群組：**條件式傷害（借力＋盾勢＋終結）合計 ≤ +12%**、**生存點數（強健＋壯碩%×124＋護盾）≤ +16**、**防禦點數（堅固＋厚甲%×116）≤ +22**。現在是硬截斷 `min(raw, cap)`，所有上限只經過 `capEffect` 這一個出口（要改成邊際遞減只改它與資料的 `k`）。神聖的傷害與暴擊折進強襲、會心後再算 | `GROUP_CAP`（g_dmg 12／g_hp 16／g_def 22，`k:null`）、`BASE_REF`（hp 124、def 116） | `core/gear/affix-sum.js`:`capEffect`、`sumAffix`；`data/affixes.js` | GEAR-SPEC §6.0～6.1 | `core-affix` | 現行 3.18.41 |
| 戰鬥詞條常數 FXC | 暴擊基礎率 5%、上限 15%；暴擊倍率基礎 1.5、上限 1.6；暴擊額外傷害上限＝魔物最大血 12%；追加傷害（燒傷＋反擊）上限 8%；回血上限 20 點；吸血冷卻 5 秒、一場 ≤ 6 次；燒傷 3 秒、冷卻 10 秒、每秒扣魔物最大血 0.05%×(1＋烈焰加深)；冰凍／暈眩共用冷卻 25 秒、冰凍 1.5 秒、暈眩 2.5 秒＋重擊；緩速觸發率 15%、冷卻 12 秒、持續 8 秒；反擊一場 ≤ 8 次；借力／盾勢加成 10 秒內有效；傷口癒合 3 秒內分次回復；對首領強度／秒數 ×0.5 | `FXC`（`critBase .05`、`critRateMax .15`、`critMulBase 1.5`、`critMulMax 1.6`、`critExtraCap .12`、`extraCap .08`、`healCap 20`、`leechCd 5`、`leechMax 6`、`burnSecs 3`、`burnCd 10`、`burnPerSec .0005`、`ccCd 25`、`freezeSecs 1.5`、`stunSecs 2.5`、`slowP .15`、`slowCd 12`、`slowSecs 8`、`counterMax 8`、`bonusSecs 10`、`recoupSecs 3`、`bossHalf .5`） | `core/combat/affix-fx.js`:`FXC`、`attackFx`、`laneFx`、`tickFx`；呼叫端 `screens/battle.js` | GEAR-SPEC §5.5、§5.5a、§6.1 | `core-affix-fx` | 現行 3.18.41 |
| 各詞條機率／數值（逐條） | 見 `data/affixes.js` 的 `t` 與 `txt`（例：燒傷每次攻擊 4～15%；冰凍 3～10%；暈眩擋下重壓後 30～50%；緩速強度 10～40%；反擊一題平均傷害的 10～25%；見招拆招 0.3～2%；傷口癒合 2～10%）。**以資料表為準** | — | `data/affixes.js` | GEAR-SPEC §5.4 | `core-affix`、`core-affix-fx` | 現行 3.18.41 |
| 條件傷害縮放 | 借力＋盾勢＋終結的實際加總超過群組 12% 時，按比例縮小：`condScale = dmg ÷ (借力+盾勢+終結)` | — | `core/combat/affix-fx.js`:`condScale` | GEAR-SPEC §6.1 | `core-affix-fx` | 現行 3.18.41 |
| 暴擊 | 每次攻擊（每題打對字數>0）獨立擲一次：`rate = min(15%, 5%+會心)`、`mul = min(1.6, 1.5+致命)`；額外傷害 `dmg×(mul−1)`，**累計 ≤ 魔物最大血 12%**；乘在星圖倍率之後、`gearMul` 之前；期望倍率 `1+rate×(mul−1)`（基礎 ×1.025、全封頂 ×1.09）；燒傷、反擊、連弩、藤蔓不暴擊 | 見 FXC | `core/combat/affix-fx.js`:`critRate`、`critMul`、`rollCrit` | GEAR-SPEC §5.6 | `core-affix-fx` | 現行 3.18.41 |
| 經濟類詞條 | **財富**（字元）：`字元 = huntCoins × ratio × boost × 難度倍率 × (1+min(30%, 星圖寶藏區+財富))`，財富全身 ≤ +10%；**幸運**（掉寶）：放大「一場掉 2 件以上」的機率 `(p2+p3)×(1+幸運)`，≤ +6%；**求知**（經驗）≤ +3%。只出在防具四件，同件最多 1 條幸運類 | `coinMulOf`、`ecoOf` | `core/gear/affix-eco.js`:`ecoOf`、`coinMulOf`；`core/gear/loot.js`:`rollLoot`；`screens/hunt.js`（結算） | GEAR-SPEC §5.7 | `core-affix`、`core-gear-loot-roll` | 現行 3.18.41 |
| 詞條傾向 | 掉牠的裝備，下列詞條抽中權重 ×3：咕咕＝會心、致命、先手、借力；菇菇＝強健、壯碩、吸血、傷口癒合；泡泡蛙＝緩速、冰凍、穩盾、淨化；炎牙狼＝燒傷、強襲、終結、厚甲。部位與品質門檻照舊（咕咕的盔甲、泡泡蛙的頭盔抽不到傾向詞條）；新掉落與重新打磨套用，已有的詞條不變 | `AFFIX_LEAN`、`LEAN_MUL` | `data/loot-drop.js`；`core/gear/affix-pool.js`:`affixPool`、`leanOf` | 老師 2026-12-30 | `core-affix` | 同上 |
| **減傷（dr）詞條** | 百分比減傷，全身上限 50%（實際預期 ≤ 約 20%）；屬新防禦第二層 | 見 §4 | `data/affixes.js`:`dr`（前綴、R2；T1～T4 名稱：庇護／屏障／護佑／不壞；區間 1～1.5／1.5～2.5／2.5～3.5／3.5～5%） | GEAR-SPEC §3b、§5.1～5.4 | `tools/unit/core-defend.test.mjs` | **現行 3.18.42** |

## 6. 困難模式

| 名稱 | 公式 | 變數 | 程式位置 | 規格出處 | 單元測試 | 狀態 |
|---|---|---|---|---|---|---|
| 困難節奏（總則） | 只限：困難、旗標 `HARD_TEMPO_ON` 開、非菁英、非組隊、該區域有節奏表。魔物戰鬥用等級＝基準 **+10**（`lvPlus`）；稱號、排名、任務經驗、速度紀錄一律用基準等級 | `hardActive`、`monLv` | `core/combat/tempo.js`:`hardActive`、`monLv`；`data/hard-tempo.js`（`HARD_TEMPO.lvPlus 10`）；旗標 `config/flags.js` | `docs/SPEC-HARD-TEMPO.md` §0.00 | `core-tempo` | 現行 3.18.41 |
| 困難血量、傷害 | 血量：基準血（等級已 +10）再 ×1.3（草原）／×1.2（森林）；單下傷害再 ×1.4（`dmgMul`）。舊表 `difficulty.js` 的 hard 血 ×1.5／傷 ×1.3 只在節奏旗標關時才用 | `HARD_TEMPO.hpMul`、`dmgMul` | `data/hard-tempo.js`；`core/combat/tempo.js`:`hardMuls`；`data/difficulty.js`（`DIFFICULTIES.hard`） | SPEC-HARD-TEMPO §0.00；`docs/research/HARD-LINE.md` | `core-tempo`、`core-difficulty` | 現行 3.18.41 |
| 困難讀條 | `castTime(Lv+10) × (咕咕鳥 0.75) × durMul`，`durMul=0.65` | `H.durMul` | `core/combat/tempo.js`:`hardCastDur` | 同上 | `core-tempo` | 現行 3.18.41 |
| 困難出招間隔 | `max( atkInterval(Lv+10) × (咕咕鳥 quickMul 0.6) × iv[區][星] × ivS , 讀條×durMul + minGap )`；`ivS=0.30` 讓每格都撞到下限，所以實際間隔＝讀條×0.65＋2.5 秒（草原約 9.3～10.3、森林約 8.4～9.3 秒）。`iv` 草原 .82/.78/.74/.70/.66、森林 .88/.85/.82/.80/.78；`minGap 2.5`；炎牙狼生氣時間隔減半 | `HARD_TEMPO.iv`、`ivS`、`durMul`、`minGap` | `core/combat/tempo.js`:`hardInterval`；`data/hard-tempo.js` | 同上 | `core-tempo` | 現行 3.18.41 |
| 草原連擊（困難） | 每招有機率換成連打兩下：草原 ★1～★5＝0／10%／20%／25%／30%，森林不做；兩下間隔 `comboGap 2.0` 秒；各魔物兩下倍率：咕咕鳥 0.7+0.7（第 2 下左右紅線）、青蛙 0.9+0.9（左右紅線）、跳跳菇 1+1（第 2 下全場重壓）。旗標 `HARD_COMBO_ON` | `chainP`、`comboGap`、`HARD_COMBO` | `core/combat/tempo.js`:`comboChance`、`pickCombo`、`comboStrikes`；`data/hard-tempo.js` | SPEC-HARD-TEMPO | `core-tempo` | 現行 3.18.41 |
| 困難經驗與字元 | **×1.0**（等級已拉高獎勵公式）；節奏旗標關掉才退回 ×1.5 | `expMul 1`、`rewardMul 1` | `core/combat/tempo.js`:`hardRewards`；`data/hard-tempo.js` | SPEC-HARD-TEMPO | `core-tempo` | 現行 3.18.41 |
| 困難通過率模型（HARD-LINE，研究工具，不跑模擬） | 見下方「HARD-LINE 模型」。**這是設計用的相對關係，不是精確百分比** | E、W、ρ、pass | `tools/nw-sim/hard-line.mjs` | `docs/research/HARD-LINE.md` | —（工具，`npm run check` 不跑） | 研究工具 |

**HARD-LINE 模型**（`tools/nw-sim/hard-line.mjs` 檔頭；公式＝F2 g_ref、F4 TTK、F7 受傷速率，加防禦減傷）：
- `T` ＝ F4 算出的打贏秒數（該手速、該裝備）。
- **E（被考次數）** ＝ `出招率 × (T − 6) × (1 + 交錯機率)`；出招率 ＝ `1 / max(atkInterval(Lv)×iv, 讀條×durMul + minGap)`，咕咕鳥間隔 ×0.6，炎牙狼後半場間隔減半。
- **W（預期總傷害）** ＝ `E × c × d × (1 − 減傷)`；`c`＝每次被考的打中機率（真實 0.45／中間值 0.29／認真 0.12），`d`＝`(6+0.9Lv) × 招式倍率 × dmgMul`。
- **承受上限 U** ＝ 3×100（倒下 3 次才輸；每次回滿血）；**壓力比 ρ ＝ W ÷ U**。
- **通過率**：`pass(ρ) = clamp((1.05 − ρ) ÷ 0.70, 0, 1)`、`pass(T) = clamp((600 − T) ÷ 150, 0, 1)`；通過率＝兩者較小。即 ρ ≤ 0.35 全過、ρ ≥ 1.05 過不了；T ≤ 450 秒不受時間影響、T ≥ 600 過不了（10 分鐘魔物逃走）。端點 0.35、1.05 用既有逐場模擬 24 格勝率校準過一次。
- 防禦減傷分母用基準等級（`baseLvCut`）。工具裡的 `cutOf` 還是**舊公式**（18% 上限，旗標關時仍用）；新防禦（`core/combat/defend.js`）已上線。

## 7. 獎勵、掉落、經驗

| 名稱 | 公式 | 變數 | 程式位置 | 規格出處 | 單元測試 | 狀態 |
|---|---|---|---|---|---|---|
| 經驗與字元（打贏一場） | 經驗 `round((20+3×魔物Lv) × ratio)`；字元 `round((20+6×魔物Lv) × ratio)`（輸／逃走 ratio 打折）；再乘難度倍率、活動加倍、求知／財富加成 | `ratio`＝贏 1；輸／逃走 `0.3u + 0.7·f·min(1,2u)`，`u`＝有在打字秒數÷max(場秒數, 300)；`failBase 0.3`、`uFloor 300` | `core/economy/rewards.js`:`huntExp`、`huntCoins`；`screens/hunt.js`；`data/balance.js`（`NW_V2_PARAMS`） | `docs/SPEC-BALANCE-V2.md`；ECONOMY §2.1 | `core-economy` | 現行 3.18.41 |
| 材料：一天前 4 場全額、第 5 場起 ×0.5 | 經驗字元不減；勤勞（有在打字滿 10 分鐘 +1 綠材料，一天最多 2）；⚡快手（比標準秒快 +1 綠材料） | `dayFull 4`、`dayHalf 0.5`、`workEvery 600`、`workMax 2`、`bonusMat 1` | `core/economy/rewards.js`；`data/balance.js` | SPEC-BALANCE-V2 | `core-economy` | 現行 3.18.41 |
| 每種魔物的材料數量 | **未查到逐項**（資料在 `data/monsters.js` 的 `drops`，未抄） | — | `data/monsters.js`、`screens/hunt.js` | ECONOMY §2.1 | — | 現行 3.18.41 |
| 獵人經驗曲線 | 升到下一級要 `hrNeed(HR) = 20 + 15×(HR−1)`；每升 1 級 +1 星星；上限 `HR_MAX=50`（滿級經驗歸 0） | `HR_MAX 50` | `core/progress/hr.js`:`hrNeed`、`addHrExp`、`expTotal`；`data/balance.js`（`HR_MAX`） | `docs/META-GROWTH.md` | `core-progress` | 現行 3.18.41 |
| 掉裝備件數 | 打贏**至少 1 件**，先骰件數再一件件骰顏色。1／2／3 件：一般 60／30／10%（平均 1.5）、困難 45／40／15%（1.7）、菁英 0／85／15%（2.15）。幸運只放大「2 件以上」：`min(1, (p2+p3)×(1+幸運))`。輸、逃走不掉。同一場優先還沒有的（70%） | `DROP_COUNT`、`PREFER_NEW` | `data/loot-drop.js`；`core/gear/loot.js`:`rollLoot`；`core/gear/loot-count.js`:`rollCount`、`preferNew` | 老師 2026-12-30 | `core-gear-loot-roll`、`core-difficulty` | 現行（分支 claude/loot-rate，未上線） |
| 掉落顏色 | 每件各自依星級查表（％）：★1 灰40綠45藍15；★2 灰28綠47藍22紫3；★3 灰18綠45藍30紫6橙1；★4 灰10綠45藍33紫10橙2；★5 灰5綠40藍35紫15橙5；菁英 綠30藍40紫22橙8。**骰到灰就是灰**（那件裝備平常最低是綠也一樣）；其他顏色沒有符合的裝備時往下降一級 | `COLOR_ODDS` | `data/loot-drop.js`；`core/gear/loot.js`:`rollColor`、`pickLoot` | 老師 2026-12-30 | `core-gear-loot-roll` | 同上 |
| 隱性保底（紫、橙） | 計數單位是「掉落件數」（不是場數），每件各算。連續 `start` 件沒出該色以上，下一件起機率線性升高、到第 `hard` 件必出：`(n−start+1)/(hard−start)`；紫 start 12／hard 20、橙 start 45／hard 75；先橙後紫；不顯示給學生 | `LOOT_PITY` | `core/gear/pity.js`:`pityFires`、`applyPity`；`data/loot-pity.js` | 老師 2026-12-30 | `core-gear-loot-pity` | 同上 |
| 強化石（通用材料）掉落 | 只有**困難**打贏才擲；一場最多 1 顆；機率 ★1 0.30、每高 1 星 +0.04（★5 0.46）、菁英 0.70；顏色：草原 灰80綠20、森林 灰25綠65藍10、更後面 灰10綠55藍35；★4 以上再把 5 個百分點挪到藍 | `UST_DROP_BASE 0.30`、`PER_STAR 0.04`、`ELITE 0.70`、`MAX 1`、`STAR_BLUE 5`、`UST_DROP_ODDS` | `core/gear/ust-drop.js`:`rollUstDrop`；`data/ust-drop.js` | `docs/ECONOMY.md` §2.2 | `core-gear-ust`、`core-ust-drop-refund` | 現行 3.18.41 |
| 保護石掉落 | ★3 以上打贏 2%、菁英 20%；困難 ×1.4（`stoneMul`）；強化 +10 旗標開著才掉 | `ENH.dropStar 3`、`dropRate 0.02`、`dropElite 0.2` | `data/enhance.js`；`data/difficulty.js`（`stoneMul 1.4`） | SPEC-ENHANCE-10 | `core-enhance`、`core-difficulty` | 現行 3.18.41 |
| 困難獎勵倍率 | 魔物材料 ×1.5（`matMul`）；掉裝備件數較多（平均 1.7，一般 1.5）；保護石 ×1.4；強化石只有困難掉；經驗字元 ×1.0（節奏開）。解鎖：主線 1-7 | `DIFFICULTIES.hard` | `data/difficulty.js`；`data/hard-tempo.js` | ECONOMY §2.3 | `core-difficulty` | 現行 3.18.41 |
| 菁英 | 經驗 ×2、材料 ×1.5 進位＋綠 +1、裝備 2～3 件、保護石 20%、每週最多 3 次獎勵（`expMul 2`、`matMul 1.5`、`perWeek 3`） | `ELITE` | `data/side.js`；`core/combat/elite.js` | `docs/SPEC-QUESTS-ELITE.md` | `core-economy` | 現行 3.18.41 |
| 紀錄榜獎勵 | 第 1／2／3 名＝3／2／1 場的字元，只補名次進步的差額 | `REC_WINS` | `core/ranking/records.js`:`REC_WINS`、`recCoins` | ECONOMY §2.4 | `core-records` | 現行 3.18.41 |
| 教學、回饋、重複圖紙 | 教學課每堂 200 字元；回饋 30；bug 15×嚴重度（前 5 個確認的）；重複圖紙 30 字元 | `LESSON_COINS`、`FB_COINS`、`BUG_COINS`、`BP_DUP_COINS` | `data/rewards.js`；`core/economy/bug-reward.js` | ECONOMY §2.4 | `core-bug-reward` | 現行 3.18.41 |
| 經濟類加成上限（彙整） | 財富 ≤ +10%、幸運 ≤ +6%、求知 ≤ +3%（防具四件加總，同件最多 1 條）；**字元與星圖寶藏區合計 ≤ +30%**；字元活動加倍只取最大、不疊加（數值**未重驗**，引自 ECONOMY §2.5） | — | `data/affixes.js`；`core/gear/affix-eco.js` | GEAR-SPEC §5.7、§6.1 | `core-affix` | 現行 3.18.41 |
| 星圖加成上限 | 六區各 4 顆（3 小星＋1 大星），全亮：力量 dmg +17%、狀態 dmg +12%（兩區合計 +29%）、專注（一題全對）+25%、閃避後下一題 +50%、防禦成功回血 +30、寶藏字元 +25%。**星圖台（段 '5'）沒開時 `starFx` 全 0**；開放前要把力量／狀態／專注／閃避收進條件傷害 +12% 群組，否則詞條上限被繞過 | `STAR_BRANCHES` | `data/starchart.js`；`core/progress/starchart.js`:`starFx` | GEAR-SPEC §6.1 | `core-starchart` | 現行（段未開，不生效） |
| 運動會階段門檻 | 活動期間打贏累積場數，**5／10／15／30 場**領綠／藍／紫／橙隨機裝備箱（門檻教師頁可調；`maxStages 5`）；箱子等級 3／6／8／10 | `EVENT_DEFAULTS.sports` | `data/events.js`；`core/ranking/sports.js`；`core/gear/gearbox.js` | ECONOMY §2.5 | `core-sports` | 現行 3.18.41 |
| 循環任務上限（段 `'3q'` 未開） | 每週前 `3` 條各給灰材料 ×1＋字元 `10`（週上限 30 字元）；台灣週一換週，只有新的週數比存的大才歸 0；每 `3` 條第 3 條出困難題；有效場＝`live÷max(secs,60)≥0.6` | `afterHardLoop`、`LOOP` | `core/progress/hard-loop.js`、`data/loop.js` | `docs/SPEC-MAIN-HARD-LOOP.md` §C、§D | `core-hard-loop` | 已實作、未開放 |

## 8. 強度線公式庫（設計用；沒要求不要模擬）

完整說明與驗證在 `docs/research/FORMULAS-BALANCE.md`，實作在 `tools/nw-sim/loot-formula.mjs`（`validate`／`table`／`hp`）。八條摘要：

| # | 公式 | 用途 |
|---|---|---|
| F1 | `u = baseW(lv)/100 × QMUL[品質] × 隨機倍率 × 強化倍率`；武器攻擊＝100u | 一件裝備的強度 |
| F2 | `g_ref(lv, 星) = baseW(lv)/100 × Σ(QTAB[星][q]·QMUL[q]) × E_PROG`，`E_PROG=1.09` | 這個節點「中位學生穿的裝備」大概多強（森林★5 約 1.52） |
| F3 | 一題的傷害／耗時分布 `qClasses`（題長、錯字率、連擊期望、發怒 ×1.2、武器特技） | F4 的零件 |
| F4 | `TTK = T0 + (HP/2)/E[D₁]·E[t₁] + (HP/2)/E[D₂]·E[t₂] + 最後一擊多打項`，`T0=11 秒` | 打贏要幾秒（留出格偏差中位 9.8%） |
| F5 | `hpFor(目標秒, g, 手速, 武器)`：對 F4 二分法反解；F5b `STD_SECS≈135.1+7.03·Lv`；F5c `gearTimeFit` | 想要幾秒 → 血量要多少；新區域目標秒（現決定：★5 固定 192 秒） |
| F6 | `P(逃跑) = 1 − Φ(ln(cap/T)/σ)`，`σ=0.20`，`cap=600` | 慢手會不會被「魔物逃走」卡住 |
| F7 | 受傷速率 `= 招式傷害/出招間隔 × c × (1−盔甲減傷)`，`c=0.45`；倒下次數 ≈ 受傷總量 ÷ 100 | 盔甲、血量夠不夠 |
| F8 | 每場掉落期望 `1/E[連續沒掉場數]`，p0=.35、pity=.10 → 0.446 件／場（舊制；2026-12-30 起期望＝`Σ n×DROP_COUNT[n]`） | 掉落量、橙件期待 |

另有兩條總帳：攻方 `有效 DPS = 血量 ÷ (TTK − T0)`；守方 `承受 DPS = 招式傷害 ÷ 出招間隔 × 打中率 × (1−減傷)`，`撐住秒數 = 玩家血量 ÷ 承受 DPS`。乘區約定（同區相加、區與區相乘）：裝備區 g、暴擊區 `1+p(m−1)`、增傷區、易傷區、持續傷害區（與打字並行，加在速率上）；**新機制先決定屬於哪一區，不要直接乘 g**。
**要注意：** F6 的 σ、F7 的 c、`stdCorr` 的 0.03、`E_PROG` 都是「起點」（FORMULAS-BALANCE 已註明）；`tools/nw-sim/hard-line.mjs` 的防禦還是舊公式。

## 9. 計畫中（尚未實作，不要當成現況）

| 名稱 | 內容 | 出處 | 狀態 |
|---|---|---|---|
| 通用掉落池（能量／額度） | 每場打贏產生掉落能量（★1～5＝3／4／6／8／10，菁英 ×2，困難 ×1.5，準確度最多 +20%），抽池；結餘上限 40；防農第 11～30 場 ×0.6、30 場後 ×0.3；藍通用材料連 30 場沒出、保護石連 25 場沒出的硬保底 | 分支 spec/drop-pool 的 docs/SPEC-DROP-POOL.md（提案、未實作） | 計畫中 |
| 商店改版、藥水、指定打造 | 水槽擴充 | `docs/ECONOMY.md` §4.5 | 計畫中 |

## 10. 找不到的東西（誠實清單）

- 每種魔物的材料掉落數量表：未逐項查（`data/monsters.js`）。
- 活動加倍（boost）與任務金額明細：引自 docs/RESOURCE-MAP.md（分支 docs/resource-audit），本次未重驗。
- 新防禦與「減傷」詞條：main 沒有程式，以規格為準，實作後要把程式位置與單元測試補進 §4、§5。
- 魔物 `hpMul` 逐隻數字、各魔物招式 `mul`：在 `data/monsters.js`，這份不抄。

相關：[`ECONOMY.md`](ECONOMY.md)（流向循環）、`docs/research/FORMULAS-BALANCE.md`（強度線）、`docs/research/HARD-LINE.md`（困難通過率）、[`development/WORKFLOW.md`](development/WORKFLOW.md)（數值設計檢查表）。

*made by 資訊老師黃博胤*
