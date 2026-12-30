---
name: typehero-gear-art
description: 打字勇者畫裝備圖（武器、頭盔、盔甲、護手、護腳）的固定流程：抽外型參考、用 PX 程式畫、登記、預覽、lint。任何新增或修改裝備與武器像素圖時先用它。
---

# 畫裝備圖

流程全文在 `docs/UI-ART-SPEC.md` 的「畫裝備（武器與防具）的固定流程」；這裡只放指令。

```bash
node tools/art/weapon-pick.mjs <staff|bow|dagger|crossbow> <魔物id>   # 抽沒用過的武器外型
node tools/art/armor-pick.mjs <hat|vest|gloves|boots> <套裝id>        # 抽沒用過的防具外型
node tools/art/gear-preview.mjs out.png gear:coo_g_hat weapon:coo_bow --scale 8   # 預覽，要自己讀圖
node tools/art/gear-lint.mjs gear:coo_g_hat                           # 孤點、色數、光源、填滿率
```

- 圖寫在 `art/gear-sets.js`；參考庫 `art/weapon-ref.js`、`art/armor-ref.js`；鍵對照 `docs/research/GEAR-KEY-MAP.md`。
- 只用 `PX`／`art/core.js` 程式畫，不放圖檔；顏色沿用魔物原色；屬性只剩外觀。
- 已上線的鍵不能改名；同類外型不重複；畫完在 `ASSIGNED` 登記、看圖、再回報。
- 只動 `art/`、`tools/art/`、`docs/`；接進 `data/`、`core/` 的事走工作流程（`docs/development/WORKFLOW.md`）。

## 新版裝備圖 48×48（調整中，2026-12-30）
**畫之前先讀 [`WORKFLOW.md`](WORKFLOW.md)：找同種武器當素材 → 選類型名稱 → 設定單（自己決定）→ 畫 → 檢查並排 → 老師看成品。** HD-2D 畫法保留備用，也寫在那份。
範本：老師指定的**預告「升級版美術」那把升級版炎牙刀**（`art/hd-blade.js`）。`art/hd/gear-sample.js` 那 10 件不是範本。
- 造型寫在 `tools/art/gear/<鍵>.mjs`，只回答每格的材質與高度；光源、分階、外框一律用 `tools/art/gear/forge.mjs`。
- 武器先用程式畫，不用 Canva（刀、法杖、弓、連弩都試過可行）。
- 武器握把在左下、尖端朝右上。
- 給老師看時，跟範本、沙灘殼甲並排，附原始大小。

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
| 和新楓之谷還是有點差距、是不是少了陰影 | 用 `measure.py` 跟參考圖比暗部、亮點、色數；影子三種都要有（見 WORKFLOW「立體感」） |
