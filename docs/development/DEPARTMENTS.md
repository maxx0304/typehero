# 部門範圍與資源地圖

> 老師 2026-12-31 定案：三層編制、五個部門。**每位主管開工先讀這頁**，只看「共同」和自己那一節，再開列出的檔。
> 流程與派工單見 [`WORKFLOW.md`](WORKFLOW.md)；這一輪要做什麼、老師決定了什麼，只看 [`../SPEC-UI-UNIFY.md`](../SPEC-UI-UNIFY.md)。

## 1. 編制

```
老師
 └─ 總負責人（主對話）：規格、派工、審查、合併、跟老師溝通
     ├─ 秘書 secretary（Sonnet，子代理）：查資料、核對、整理；不做決定、不代替審查
     ├─ 美術部主管 art-lead（Opus，low）── 員工 art-ui（Sonnet，施工）
     ├─ 企畫部主管 design（Sonnet）
     ├─ 程式部主管 engineering（Sonnet）
     ├─ 維修部主管 maintenance（Sonnet）
     └─ 品管部主管 qa（Sonnet）
   共用員工：research（查資料）、release（準備發版），由主管或總負責人需要時招
```

- 主管是側邊欄看得到的獨立 session，有自己的工作區與分支；員工是主管開的子代理，做完就結束。
- 一個主管同時最多 2 位員工。每開一位約 5 萬 token，一兩個檔的事主管自己做（美術部主管除外：他不寫程式）。
- 主管可以增設崗位：在 `.claude/agents/` 加一份檔（職責、可改的檔、完成標準），回報時告訴總負責人。

## 2. 誰能改什麼

| 路徑 | 負責 | 其他人 |
|---|---|---|
| `art/`、`tools/css/`、`assets/app.css`（用工具產）、`assets/game.css`、`tools/mockups/`、`tools/art/`、`screens/*-css.js` | 美術部 | 不改 |
| `screens/*.js` 的排版、樣式、動畫 | 美術部 | 見下面「畫面檔」 |
| `screens/*.js` 的邏輯、`app/`、`core/`、`svc/`、`data/`、`teacher/`、`oldworld/`、`index.html`、`teacher.html`、`wiki.html` | 程式部 | 維修部可改派工單列的檔 |
| `docs/SPEC-*.md`（本輪規格除外）、`GDD-NEWWORLD.md`、`FORMULAS.md`、`ECONOMY.md`、`GEAR-SPEC.md` | 企畫部 | 發現不符就回報 |
| `docs/UI-ART-SPEC.md`、`docs/ART-HD2D.md`、`docs/research/art/` | 美術部 | 不改 |
| `tools/browser-test/`、`tools/unit/`、`TESTING-GUIDE.md`、`docs/research/qa/` | 品管部 | 程式部、維修部可**新增**自己那項的單元測試，不能改弱舊測試 |
| `docs/maintenance/` | 維修部 | 不改 |
| `docs/SPEC-UI-UNIFY.md`、`config/flags.js`、`CLAUDE.md`、`WORKFLOW.md`、本檔 | **只有總負責人** | 要改就回報 |
| 版本與公告：`config/version.js`、`data/versions.js`、`data/notices.js`、`CHANGELOG.md`、`HANDOFF.md`、`RELEASE-STAGES.md`、版本戳記、`MODULE-INDEX.md`、`tools/architecture/baseline.json` | 發版員工；沒派時總負責人 | 不改 |
| `firestore-rules.txt`、`firestore.indexes.json` | 程式部擬草稿 | **貼到正式環境只有老師能做** |

**畫面檔同時有排版和邏輯**：同一個檔同一時間只有一個人改。開工前看規格 §6「檔案佔用表」，沒列名就先問總負責人。

## 3. 共同規則

1. 開工讀三份就好：`CLAUDE.md` → [`AI-CONTEXT.md`](AI-CONTEXT.md) → 本頁自己那節。找檔用 `MODULE-INDEX.md`（180 KB，**用 grep 查，不要整份讀**）或 `typehero-map` 技能。
2. **commit**：主管只在自己的分支 commit，只加自己改的檔（`git add <檔名>`，不用 `git add -A`）。員工不 commit。**誰都不 push、不合併別人的分支**；合併由總負責人做。
3. 不准 `git stash`／`reset --hard`／`checkout` 掉別人的改動。只停自己開的程序。
4. **要老師開口才能做**：push、發布上線、動到真的資料庫或學生資料、寄信給學生、刪除不是自己建立的檔案。
5. 學生姓名、座號、通關密語、金鑰不進 repo、不進對話、不進截圖。
6. 本機伺服器：`python -m http.server <埠> --bind 127.0.0.1`，網址用 `localhost`。埠號固定，免得互相打架：總負責人 8801、美術 8811、品管 8821、維修 8831、程式 8841、企畫 8851。
7. 測試與截圖一律用 `tools/browser-test/fixtures/full-open.js`（說明在同資料夾 README），不自己造存檔。
8. **往上交之前自己先驗過**：看過 diff、看過截圖。回報 20 行內：做了什麼、證據、沒驗到什麼、要誰決定什麼。不能只寫「完成」。
9. 規格跟程式不一樣、要動到別部門的檔、同一個錯誤修 2 次還在：停下來回報。

## 4. 各部門

### 美術部
- **管**：品牌風格、介面統一、樣稿、畫面施工、動畫、複審。
- **不碰**：數值、存檔、`svc/`、`core/`；主角與裝備新美術這輪只當**參考**，不接進遊戲。
- **先讀**：`UI-ART-SPEC.md` 的「美術方向（老師 2026-12-21）」、§1～§6、最後的「HD-2D 造型方向」；`ART-HD2D.md`；`SPEC-HD2D-INTEGRATION.md` §0、§1、§6。
- **工具**：`tools/mockups/`（`hd2d.html`、`hd2d-battle.html`、`shop-v2.html` 是現成樣稿）；`tools/art/hd-preview.mjs`、`gear-preview.mjs`、`px-compare.mjs`（並排比圖）；`node tools/css/build.mjs`（改 class 後重編）；`typehero-gear-art`、`typehero-tour` 技能。
- **元件在哪**：`art/ui.js`（`px-*`）、`screens/frame.js`（全螢幕面板骨架）、`screens/layout-css.js`（`.nw-big`／`.nw-small`）、`screens/gear-card.js`（裝備卡）、`art/rankboard.js`（榜單）、`screens/box-icon.js`（箱子）。
- **完成標準**：截圖含 1366×768、1093×614、390 寬；字看得清楚；`npm run check` 過。

### 企畫部（有規格要做時才開）
- **管**：玩法、數值、經濟、任務的規格。只寫文件。
- **先讀**：`FORMULAS.md`、`ECONOMY.md`、`research/FORMULAS-BALANCE.md`；點子池 `IDEAS-FUTURE.md`；開放進度 `RELEASE-STAGES.md`。
- **工具**：`node tools/nw-sim/loot-formula.mjs table|hp`。老師沒要求就不跑模擬。
- **完成標準**：200 行內，驗收條件逐條可檢查，寫明引用哪幾條公式。

### 程式部（有規格要做時才開）
- **管**：遊戲邏輯、數值程式、存檔、Firebase、教師頁。
- **不碰**：版面與像素圖；`config/flags.js`（要新旗標就回報）。
- **先讀**：`FEATURE-GUIDE.md`、`CHANGE-IMPACT.md` §3～4；碰存檔或 Firebase 讀 `architecture/FIREBASE-DATA.md`；教師頁讀 `SPEC-TEACHER-ADMIN.md` 對應章節。
- **工具**：`npm run check`、`impact.mjs`、`writes-baseline.mjs --check`、`typehero-map` 技能。
- **完成標準**：舊存檔打得開、旗標關著時跟以前一樣、相關測試過。

### 維修部
- **管**：查學生回報、重現、修小 bug、寫回覆草稿、維護 `docs/maintenance/BUGS.md`。
- **小 bug 的界線**：改 3 個檔以內，不動存檔格式、數值、Firestore、版面設計。超過就寫清楚重現步驟，轉程式部或美術部。
- **回報從哪來**（教師頁現成的功能，`teacher/export-bugs.js`）：老師按「匯出待審回報」（已去識別化）→ 維修部逐則判斷，寫成**可以匯回去的建議檔**（確認／重複／不採用＋嚴重度＋回覆）→ 老師匯入，一則一則按「採用」才會寫入並寄信。維修部**不直接連正式資料庫**。
- **回覆規則**：回覆 60 字內、國小生看得懂、先謝謝、不寫姓名座號（所有同學都可能看到）。只寫 `reply` 欄位學生看不到信，一定要走教師頁的流程寄出。
- **已修好通知**：bug 上線後要再寄一封。教師頁目前沒有這個按鈕，列為程式部待辦。
- **先讀**：`HANDOFF.md`「現況」與「學生 bug 回報處理」；`teacher/export-bugs.js` 檔頭；`ANNOUNCEMENT-GUIDE.md` 的用詞。
- **完成標準**：每個 bug 有重現步驟、原因、改了哪裡、修前失敗修後通過的測試。修好的由品管部驗。

### 品管部
- **管**：基準評分、測試、驗收（包含維修部修的）。**不改遊戲程式**。
- **先讀**：`TESTING-GUIDE.md` §2～5、`WORKFLOW.md` §4、`tools/browser-test/fixtures/README.md`、規格 §5 評分表。
- **工具**：`bash tools/run-tests.sh <名稱>`（這台要先自己開伺服器）、`impact.mjs`、Playwright（已裝）。
- **完成標準**：每條寫「過／沒過／沒驗到」＋證據；沒過的寫重現步驟。新舊版用同一份評分表、同一批畫面。

## 5. 文件互相矛盾時看哪份（2026-12-31 盤點）

| 主題 | 以這份為準 | 舊的說法 |
|---|---|---|
| 主角、魔物的大小與畫法 | `UI-ART-SPEC.md`「量測定案」「魔物定案」「亮度基準」（2026-12-28～29） | `UI-ART-SPEC.md` §1 尺寸表是**現在遊戲裡**的舊圖；`ART-HD2D.md` 的魔物 96×80 與「用零件打光」已被取代 |
| 能不能用柔光、模糊 | **介面不行**；只有戰鬥場景的背景層可以（`ART-HD2D.md` §4） | — |
| 介面元件 | `UI-ART-SPEC.md` §3～4；本輪品牌風格定案後以 `SPEC-UI-UNIFY.md` 為準 | 文中的 `nw-ui.js`、`pixel.js`、`nw-data.js` 是轉接檔，實際在 `art/`、`data/` |
| 分工 | 本頁與 `WORKFLOW.md`（2026-12-31） | 「六個部門、只有兩層」已作廢 |
| 上線狀態 | `HANDOFF.md`「現況」＋`config/flags.js` | 各 `SPEC-*.md` 開頭的狀態多半過期 |
| 測試數量 | 直接列 `tools/browser-test/`、`tools/unit/` | `TESTING-GUIDE.md` 的 53 支、17 檔是舊數字 |
| 強化與傷害上限 | `FORMULAS.md`（2026-12-30） | `SPEC-ENHANCE-10.md`、`GEAR-SPEC.md` 的舊倍率已作廢 |

**不用讀的歷史文件**：`PLAN-v2.md`、`GDD-REVIEW.md`、`ARCHITECTURE-PHASE1.md`、`architecture/CURRENT-STATE.md`、`MIGRATION-PLAN.md`、`HANDOFF.md`「現況」以下、`RETRO-*.md`。

**這台電腦的限制**：沒有 Java，**Firestore 規則測試跑不了**；要動規則時得先裝 Java 或換環境。其他已知狀況見 `WORKFLOW.md` §4。

made by 資訊老師黃博胤
