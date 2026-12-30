# 裝備美術交接（2026-12-30）

給專門調裝備美術的 session。方法看 `.claude/skills/typehero-art-tuning/SKILL.md`。

## 要做什麼
把裝備圖調出一套固定流程，做到換一件也能一次畫對，寫回 `.claude/skills/typehero-gear-art/`。第一批是海岸 8 件（`docs/SPEC-COAST-V2.md` §4）：沙灘殼甲、沙灘靴、沙灘羽帽、沙灘護手、浪花連弩、浪花法杖、浪花長弓、浪花雙刀。

## 已知
- **沙灘殼甲造型：老師選「原本那版」**（2026-12-30），原稿 `tools/art/gear/shore_c_vest.mjs`，Canva 圖 `MAHfKdBpt7E`。不要再改造型。
- 它的做法：怪物母版 `MAHfH-A797I` 當參考圖＋怪物風格段（改成 equipment icon、32×32、12 色、無人穿著），轉成 40 格寬。
- 老師問過能不能照「HD-2D 新裝備範本」畫。倉庫裡最像的是 `art/hd/gear-sample.js`（10 件，48×48，塊面大、明亮、金屬反光清楚），**老師還沒確認是不是這份**。看圖：`node tools/art/hd-preview.mjs art/hd/gear-sample.js HG_SAMPLE out.png 4 "" 5`。
- 照範本試過一件殼甲，老師說不如原本那版。同法試過一把海螺法杖（Canva `MAHfKaZMgq0`），老師沒表示意見。
- 海岸舊提案：`art/hd/gear-prop-sea.js`（`HGP_S`）、`gear-prop2-coast.js`（`HGP2_C`）。
- 連弩生圖被安全過濾擋過一次；`gear-sample.js` 有程式畫的連弩可參考。
- 現在遊戲裡的裝備圖示是 16 格，新的約 40～48 格，會有落差。舊的要不要換，老師還沒決定。
- 「穿在主角身上」是另一組圖（`art/hd/hero-px*.js`），不在這次範圍，除非老師說要。

## 老師 2026-12-30 的回答
- 範本**不是** `gear-sample.js`（看起來像塑膠：可能曲線或亮面太多），是**預告裡「升級版美術」的那把刀**：`art/hd-blade.js`。
- 第一件武器：浪花雙刀 `tools/art/gear/tide_dagger.mjs`，用範本同一套打光程式畫。
- 想把範本上傳 Canva 當參考圖時，`www.canva.com` 被這個環境的網路設定擋下；目前程式畫就對得上，先不需要。

- 流程定案：`.claude/skills/typehero-gear-art/WORKFLOW.md`。設定單自己決定，不用先給老師看；HD-2D 畫法保留備用。
- 浪花雙刀：老師合格，定稿。浪花法杖：老師合格，定稿。浪花長弓：老師合格，定稿。浪花連弩：初稿畫好，等老師看。設定單都在 `docs/research/art/gear/`。

- 老師：螳螂蝦應該是拳套，雙刀改給彈塗魚（握柄已換色）。拳套是還沒開放的武器種類，老師接著說：海龜全掉防具、法杖所有怪物都會掉、保留海洋要素。老師確認**四件防具都由海龜掉**，主對話已改好 `SPEC-COAST-V2.md` §4（在它自己的分支）；拳套要不要補由主對話問老師，這裡先不畫。

## 界線
只動 `art/`、`tools/art/`、`docs/`、`.claude/skills/`。不接進遊戲、不開旗標、不改版本號、不推 main、不開 PR。海岸的規則與主線由原本的主對話負責。
