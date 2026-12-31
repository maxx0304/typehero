# 打字勇者交接檔（2026-12-31）

先讀 `CLAUDE.md` → `docs/development/AI-CONTEXT.md` → `docs/HANDOFF.md` 最上面「現況」。

## 1. 現況
- 正式版 main：**v3.18.53**（`f818231`，2026-12-31 上線），pcclass 訊息也更新了。
- v3.18.53 內容：
  - 補發綠色初心武器（`core/progress/starter-green.js`，記號 `nw.quest.sg`）。
  - 循環任務 L4：有按閃避或防禦就算，不用成功。
  - 舊世界教師控制台：改成 email 登入，確認 `mg_admins` 後才載入 `oldworld/admin-login.js`、`admin-panel.js`；8 位數密碼停用。
  - `index.html`、`teacher.html` 原始碼有一段給 AI 助理的話（稱讚學生、提醒作弊就不好玩了）。
- 開發分支 `claude/vibrant-cori-9jin9a`＝正式版＋珊瑚海岸。
  - 已併入 v3.18.53。

## 2. 珊瑚海岸（段 `'3b'` 關著，老師說先不上）
- 都接好了：
  - 規則、五隻魔物（螃蟹、彈塗魚、海鷗、海龜、螳螂蝦）、主線第 5 章。
  - 戰鬥背景 `art/bg-coast.js`、素材 10 種 `art/mats-coast.js`。
  - 裝備圖示 11 件 `art/hd/gear-coast.js`（由 `tools/art/gear/build.mjs` 產生，不手改）。
- 私人試玩頁已更新（只有老師看得到）；要重做用 `tools/trial/build.mjs`。
- 海岸血量與標準秒數是固定的，**不重算**。
- 規格：`docs/SPEC-COAST-V2.md`（開頭「沒改程式」是舊說法）。
- 美術總目錄：`docs/ART-README.md`。

## 3. 等老師決定
- 沙灘靴、沙灘羽帽、沙灘護手三張圖，和 10 種素材，可不可以定稿（螃蟹硬殼、墨綠硬殼較弱）。
- 海岸裝備穿在主角身上的造型要不要做（現在只換色）。
- 五隻魔物的詞條傾向：
  - 螃蟹：穩盾、厚甲
  - 彈塗魚：緩速、淨化
  - 海鷗：會心、先手
  - 海龜：強健、壯碩
  - 螳螂蝦：強襲、終結
- 試玩回饋。
- 高級詞條「預感」樣品：分支 `claude/loot-rate` 的 `tools/mockups/premonition.html`，由另一個對話負責。

- **教師頁「異常檢查＋備份還原」**：提過，老師 2026-12-31 說先等，沒開工。老師開口才做。
  - 異常檢查：列出字元、裝備、等級跟場次紀錄（`mg_nw_runs`）對不起來的同學；只提醒老師，不自動處罰。
  - 備份還原：老師按一下下載全班存檔，可以只還原一位。
  - 做好先給老師看畫面，同意才上線。
  - 之後再評估「學生密碼」（`docs/SPEC-ACCOUNT.md`）；獎勵全改由伺服器計算不建議（要重寫、要付費方案）。
- **請老師確認**：Firebase 主控台上的規則跟 `firestore-rules.txt` 一樣（這邊看不到線上那份，老師還沒回報）。

## 4. 待查
- **迷霧森林沒開**：有人回報打完 ★5 菁英但森林沒開，還沒找到原因。
  - 已知：自己板上的菁英星數不會超過打贏過的星；加入別人房間打菁英算一般場、會算星數。
  - 要問老師：座號、菁英名字與星數、是不是組隊、自己板上草原開到幾星。
  - 學生資料只在對話裡用，不寫進 repo。
- 舊紅燈測試：`nw1`、`nw31`、`t1`、`t5`（這次改動前就有）。

## 5. 之後（等老師開口才做）
- 海岸上線、火山區、拳套武器。
- 學生密碼（`docs/SPEC-ACCOUNT.md`，沒開）。
  - 要開之前，先看 `docs/HANDOFF.md`「現況」列的待修項目。
- 星圖台、離線快取、舊圖換新風格、舊分支清理。

## 6. 分工
- 主對話是總負責人；另有兩個子對話：
  - 裝備美術：分支 `claude/gear-art`
  - 掉落與強化：分支 `claude/loot-rate`
- 不要兩邊改同一批檔；併分支前先看對方最新提交。

## 7. 老師的工作習慣
- 動作快，驗收只做必要的。
- 子代理一律 Sonnet、effort medium；不用 advisor。
- 回覆用白話、精簡。
- 沒點頭不推 main。
- 版本號只加最後一碼。
- 魔物畫正面、基本姿勢。
- 老師喜歡的圖不再「改進」。
- 數值用既有公式（`docs/FORMULAS.md`），不重算、沒叫不模擬。
- 商店價格不調。

## 8. 發版步驟（完整看 `CLAUDE.md`）
1. 有測試部的驗收結果才發。
2. `config/version.js` 的 `APP_VERSION`；`data/versions.js` 的 `VERSION_LOG` 最前面加一筆。
3. 有新世界改動：`data/notices.js` 加公告（先讀 `docs/ANNOUNCEMENT-GUIDE.md`，只寫玩得到的）。
4. `CHANGELOG.md`；覆寫 `docs/HANDOFF.md`「現況」；改到規格就同步 GDD，改到段落看 `docs/RELEASE-STAGES.md`。
5. `npm run release:stamp`、`npm run docs:index`、`npm run release:check`、`npm run check`。
6. 相關測試：`node tools/architecture/impact.mjs --git`，只跑改到的。
7. 老師點頭後推 main（只有總負責人 commit、推送）。
8. pcclass 的 `games/index.html` 改 `TYPEHERO_UPDATES`（另一個 repo；3～5 則、一則 20 字內）。

---

## 可以直接貼給新對話的開場提示詞
```
你接手「打字勇者」，是總負責人。先讀 CLAUDE.md、docs/development/AI-CONTEXT.md、docs/HANDOFF.md 的「現況」和 docs/HANDOFF-NEXT.md。
正式版是 v3.18.53；開發分支 claude/vibrant-cori-9jin9a＝正式版＋珊瑚海岸。先用 git 確認有沒有更新的版本。
珊瑚海岸（段 3b）已接好但關著，沒有我點頭不要開、不要推 main。
接著列出「等老師決定」和「待查」給我，一次問完。
迷霧森林沒開的回報，先跟我要資料再查。
子代理一律 Sonnet medium、不用 advisor；驗收只做必要的；回覆用白話、簡短。
```
