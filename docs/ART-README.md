# 美術總目錄（先看這份）

想看圖、想畫圖、想知道哪份規範算數，都從這裡開始。最後整理：2026-12-30。

## 一張圖看現況
新版裝備圖（還沒接進遊戲）：

![新版裝備圖一覽](research/art/gear-now.png)

重新產生：`python3 -I tools/art/gear/sheet.py`

## 我想做什麼 → 看哪份
| 想做的事 | 看這份 | 圖放在哪 |
|---|---|---|
| **畫裝備、武器圖示** | `.claude/skills/typehero-gear-art/WORKFLOW.md`（七步流程） | `tools/art/gear/icon36/` |
| 看某件裝備為什麼長這樣 | `docs/research/art/gear/` 的設定單，一件一份 | — |
| 裝備做到哪、誰掉什麼、還剩什麼 | `docs/research/art/GEAR-ART-HANDOFF.md` | — |
| 下一件該設計哪一種 | `docs/research/art/GEAR-KINDS.md`（各種類有幾件） | — |
| **畫怪物** | `.claude/skills/typehero-monster-art/SKILL.md` | `tools/art/mon/` 原稿、`art/hd/mon/` 成品 |
| 開一種新美術、風格一直不穩 | `.claude/skills/typehero-art-tuning/SKILL.md` | — |
| **畫介面、按鈕、村莊** | `docs/UI-ART-SPEC.md` §1～§6 | `art/`、`screens/` |
| 主角穿在身上的裝備 | `docs/research/art/WEAR-ON-BODY.md` | `art/hd/hero-px-gear.js` |
| HD-2D 場景與光影（備用） | `docs/ART-HD2D.md` | `art/hd/` |
| 把新圖接進遊戲 | `docs/SPEC-HD2D-INTEGRATION.md` | — |

## 裝備圖有三代，不要搞混
| 代 | 大小 | 在哪 | 狀態 |
|---|---|---|---|
| 舊版 | 防具 16 格、武器 28 格 | `art/gear-sets.js`、`art/weapons.js` | **遊戲裡正在用**，要不要換老師還沒決定 |
| 48 格樣品與提案 | 48 格 | `art/hd/gear-*.js`、`tools/art/gear/old48/` | 不用了，只留著對照 |
| **新版** | 36 格 | `tools/art/gear/icon36/` | **現在畫的都是這種**，還沒接進遊戲 |

`tools/art/gear/shore_c_vest.mjs`（沙灘殼甲）是老師選定的造型，還是舊畫法，先不動。

## 一件新裝備怎麼走完
找同種武器的參考圖 → 寫設定單 → 畫 → 跟參考圖並排自己看 → 盲測 2 次 → 老師看 → 整批好了再一起盲測 → 接進遊戲（另外派工）

盲測：把我們的圖混進 5 張真的遊戲圖裡，請沒看過的人挑出「別人畫的」。挑不出來才算過。

## 常用指令
| 指令 | 用途 |
|---|---|
| `python3 -I tools/art/gear/sheet.py` | 新版裝備一覽圖 |
| `python3 -I tools/art/gear/blind.py …` | 出盲測題目 |
| `node tools/art/gear/count.mjs` | 數各種類有幾件 |
| `node tools/art/gear-preview.mjs 輸出.png gear:鍵 weapon:鍵` | 看遊戲裡的舊版圖 |
| `node tools/art/hd-preview.mjs 模組 匯出表 輸出.png` | 看 `art/hd/` 的圖 |

## 規範打架時聽誰的
1. 老師最新說的話（記在各流程的「老師說過」表）。
2. 裝備圖示聽 `WORKFLOW.md`；怪物聽怪物的 `SKILL.md`。
3. 介面聽 `UI-ART-SPEC.md`；場景與光影聽 `ART-HD2D.md`。

## 只供參考的舊研究
內容沒錯，但不是規定：`docs/research/art/` 的 `GEAR-REFS.md`、`GEAR-PROPOSALS.md`、`PIXEL-REFS.md`、`MONSTER-EYES.md`、`MONSTER-PROPOSALS.md`；`docs/research/` 的 `WEAPON-REF.md`、`ARMOR-REF.md`（舊版 16／28 格用的外型庫，設計新外型時仍可翻）、`GEAR-KEY-MAP.md`（舊版鍵對照）。

## 大家都要守的
- 別人遊戲的圖只學做法：不描、不上傳、不放進這個倉庫，生圖提示詞不寫遊戲名。
- 已上線的裝備鍵（存檔在用）不能改名。
- 學生姓名、座號、密語不寫進任何檔案。
