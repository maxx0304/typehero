---
name: typehero-gear-art
description: 打字勇者畫裝備圖（武器、頭盔、盔甲、護手、護腳）的固定流程：找同種素材、寫設定單、用程式畫 36 格圖示、並排檢查、盲測、給老師看。任何新增或修改裝備與武器像素圖時先用它。
---

# 畫裝備圖

**先讀 [`WORKFLOW.md`](WORKFLOW.md)**：看種類清單 → 找同種素材 → 設定單（自己決定）→ 畫 → 並排檢查 → 盲測 → 老師看成品 → 整批再盲測一次。
其他美術文件在哪，看總目錄 `docs/ART-README.md`。

- 圖在 `tools/art/gear/icon36/<鍵>.mjs`，打光 `tools/art/gear/icon.mjs`，設定單 `docs/research/art/gear/<鍵>.md`；用程式畫，不用 Canva。
- 武器握把在左下、尖端朝右上；長弓的弦在右下；護手袖口在右上；靴子鞋尖在左下。
- 只動 `art/`、`tools/art/`、`docs/`；接進 `data/`、`core/` 走工作流程（`docs/development/WORKFLOW.md`）。

```bash
node tools/art/gear/count.mjs            # 哪一種比較少
python3 -I tools/art/gear/blind.py …     # 出盲測題目
python3 -I tools/art/gear/sheet.py       # 更新一覽圖
```

## 老師說過的
| 老師說過 | 意思 |
|---|---|
| 10 件樣品看起來很塑膠，不知道是不是太多曲線或太多亮面 | 少圓弧、少圓珠，用硬折角；亮點只留幾小塊、暗面要夠多；材質反光要不同（金屬有小白點，殼、皮、布不畫白點） |
| 鈍錘和彎刀不配 | 零件要跟主體同一種線條：利的刀配薄、斜、有尖的護手。魔物特徵放不進去就改用顏色帶，不要硬塞造型 |
| 你寫設計也要思考一下 | 設定單要有設計理由，不是把特徵拼上去 |
| 去找其他遊戲的彎刀設計，現在不行 | 參考圖要找同一種類型；彎刀是刀尖上揚、刀刃在凸的外側、根部窄前段寬、護手小 |
| 螳螂蝦應該是拳套，刀給彈塗魚 | 武器種類要配魔物的打法，不是只配顏色 |
| 建種類清單，設計新的看哪種比較少 | 先跑 `count.mjs` |
| 法杖全怪物都會掉，保留海洋要素 | 共用裝備不放單一魔物的特徵，只用那一區的元素，配色跟該區套裝一致 |
| 頭盔有點呆 | 圓、對稱、平的額圈就會呆。眉線要壓成 V、兩端上揚，鼻護拉長，外側有往外張的層次；眼縫要窄 |
| 和新楓之谷還是有點差距、是不是少了陰影 | 少的是每個零件自己的明暗，不是整片加黑（見 WORKFLOW「畫風規則」） |
| 為什麼感覺陰影太多 | 暗面要留顏色，純黑只給 1 格線；不要拿百分比當目標 |
| 同類型各自比較、放一起要盲測通過 | 每件都跑 `blind.py`，沒過要照實講 |
| 以後交出來前，整批武器和裝備一起過一次盲測 | WORKFLOW 第 6 步；沒過不交，結果照實寫 |
| 不要做一個盲測一次，做一批一起盲測 | 整批畫完才測，被認出來的集中改、集中重測 |
| 規範要讓人類也看得懂 | 新增、搬動美術文件要同步 `docs/ART-README.md`；過時的段落在開頭寫「現在看哪裡」 |

## 改遊戲裡的舊版圖（16／28 格）才看這段
流程在 `docs/UI-ART-SPEC.md` 的「畫裝備（武器與防具）的固定流程」。圖在 `art/gear-sets.js`，外型庫 `art/weapon-ref.js`、`art/armor-ref.js`，鍵對照 `docs/research/GEAR-KEY-MAP.md`。已上線的鍵不能改名；畫完在 `ASSIGNED` 登記。

```bash
node tools/art/weapon-pick.mjs <staff|bow|dagger|crossbow> <魔物id>   # 抽沒用過的武器外型
node tools/art/armor-pick.mjs <hat|vest|gloves|boots> <套裝id>        # 抽沒用過的防具外型
node tools/art/gear-preview.mjs out.png gear:coo_g_hat weapon:coo_bow --scale 8   # 預覽，要自己讀圖
node tools/art/gear-lint.mjs gear:coo_g_hat                           # 孤點、色數、光源、填滿率
```
