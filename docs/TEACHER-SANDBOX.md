# 測試版帳號（教師測試模式）

> 老師 2026-12-21：「幫我設計一個教師的測試，從教師後台進去，不用班級座號，也不存在排行，我以後可以在其他地方線上測試。」補充：「測試版帳號」。
> 這頁前半是給老師的使用說明，後半是設計（給之後改程式的人）。

## 一、使用說明（老師看這段）

**入口**：教師管理頁（`teacher.html`）用老師帳號登入 → 右上角 **🧪 測試版帳號** → 開新分頁進遊戲。
不用輸入班級座號，進去就是「測試版帳號」這個角色，直接到新世界村莊。

**一進去就有**：所有區域與建築都開（含還沒開放的星圖台、海岸）、困難模式與 +10 強化開著、字元 999999、HR 50、每種材料與強化石 99、全部主線任務完成、一整包裝備（每部位六種品質各一件、強化 +0～+10、有詞條；背包留 10 格空位）。
畫面最上面有橫幅「🧪 測試版帳號・測試模式：資料不會存、不會進排行」，左下角有 🧪 面板。

**🧪 面板能做的事**

| 按鈕 | 做什麼 |
|---|---|
| 重設存檔 | 重新整理分頁，回到一進來的狀態 |
| 所有區域／困難／強化 | 開關這三個旗標（關＝跟學生現在看到的一樣） |
| 字元／經驗／材料／強化石／保護石 | 各給一份 |
| HR | 直接設定獵人等級 |
| 打贏 N 場 | 用草原 ★1 的假戰果快進 N 場（任務、場數、掉落照算） |

**console 指令**（F12 → Console）

| 指令 | 做什麼 |
|---|---|
| `giveHelp()` | 列出所有用法 |
| `give('coins', '', 5000)` | 字元 |
| `give('exp', '', 500)` ／ `give('hr', '', 30)` | 獵人經驗／直接設 HR |
| `give('stars', '', 10)` | 星圖台星星 |
| `give('mat', 'ust_blue', 20)` | 材料或強化石（id 看 `await giveList('mat')`） |
| `give('item', 'protectStone', 5)` | 道具（保護石、改名卡…）；`give('potion', '', 5)` 回復藥 |
| `give('gear', 'wolf_mail', 1, { c: 'blue', p: 7 })` | 裝備（c＝顏色、p＝強化；`giveList('gear')`） |
| `give('weapon', '<鍵>')` | 老師武器（`giveList('weapon')`） |
| `give('bp', '<圖紙 id>')` ／ `give('word', '<詞條 id>')` | 圖紙／稱號詞條 |
| `give('zone', 'grass', 5)` ／ `give('dex', 'wolf')` | 區域進度／圖鑑 |
| `give('unl', '*')` ／ `give('quest', '<id>')` ／ `give('tut', 'dodge')` | 解鎖建築／任務標完成／教學標學會 |
| `sandbox.win(10)` | 快進打贏 10 場 |
| `sandbox.blocked()` | 看這個分頁擋下了哪些寫入 |

**不會寫的東西**：成績與存檔（`mg_scores`）、每場紀錄、信件已讀與領取、設定、活動進度、排行榜、抓蟲榜、回報、回饋——**任何 Firestore 寫入都不會送出**。
存檔只在這個分頁的記憶體，**重新整理或關分頁就消失**。也不會建立任何 Firebase 帳號（不做匿名登入）。

**在別的地方用**：同一個入口在正式站、本機、其他主機都一樣：開那個站的 `teacher.html`、登入、按 🧪。
直接打 `index.html?sandbox=1` 的人如果不是已登入的老師，只會看到說明、進不去（就算進去也寫不了任何資料）。

## 二、設計

**單一判斷**：`config/sandbox.js` 的 `isSandbox()`，只看網址有沒有 `?sandbox=1`，頁面載入時決定、之後不能關。
選網址不選 sessionStorage：重新整理還在測試模式（但存檔已清空），別人複製網址進來也一樣被擋寫入。

**資料隔離（全部在 `svc/`，所有讀寫本來就只經過 `svc/fb.js`）**
- 寫：`set`／`update`／`del`／`batch().commit`（`commitAll` 也走 batch）在測試模式一律不碰 SDK，回傳成功的 Promise，記到 `sandbox.blocked()`。`signInAnonymously` 測試模式下直接失敗（不建匿名帳號）。
- 讀：白名單 `svc/sandbox-gate.js` 的 `readOk`。**可讀**：`mg_config/settings`（老師設定）、`mg_events`（活動內容）、`mg_news`（公告）、`mg_admins/{自己}`（教師身分檢查）。
  **其他一律回空的**（文件不存在、查詢 0 筆、計數 0）：`mg_scores`（學生成績與姓名）、`mg_nw_runs`、`mg_nw_flags`、`mg_nw_board*`、`mg_bugboard*`、`mg_mail`（有指定學生的信）、`mg_rooms`、`mg_round`、`mg_clock`、`mg_gift_used`、`mg_admin_log`、`mg_config` 的其他文件（序號、班級人數、投票）。排行榜、活動榜在測試模式是空的。
- 本機：測試模式把 `localStorage` 換成記憶體版（`firebase:` 開頭的登入狀態照樣讀寫真的，老師的登入才帶得過來），所以學生機上的本機存檔、上次登入的班級座號都不會被動到。
- 測試帳號從沒寫進任何集合，所以不會出現在排行榜、班級統計、活動參與人數、運動會進度、抓蟲榜。

**教師身分**：遊戲頁用具名 app `admin`（跟教師頁同一個登入狀態）確認已登入、而且 `mg_admins/{uid}` 存在，才自動登入「測試版帳號」。
這是方便、不是安全邊界：測試模式沒有任何寫入，學生誤入也無害。讀取一律用老師的 admin 連線。

**旗標**：`config/flags.js` 的 `override()` 本來只在 localhost 讀 `window.__NW_*__`；測試模式改讀 `config/sandbox.js` 的 `SANDBOX_FLAGS`（所有段、取消等級門檻、困難、強化），🧪 面板改的就是它。localhost 上 `window.__NW_*__` 仍優先（瀏覽器測試照舊）。

**檔案**：`config/sandbox.js`（判斷、旗標、記憶體 localStorage）、`svc/sandbox-gate.js`（讀寫白名單、假快照）、`app/sandbox.js`（身分檢查、自動登入、橫幅與面板）、`app/sandbox-helpers.js`（`give`／`giveList`）、`app/sandbox-seed.js`（預設存檔）。
測試：`tools/unit/sandbox.test.mjs`（用假 SDK 證明每個寫入函式都不打 SDK）、`tools/browser-test/sb1.test.js`。

**限制**：記憶體 localStorage 靠 `Object.defineProperty(window, 'localStorage')`，目前的 Chrome／Edge／Firefox 都可以；做不到時會在橫幅後加「（本機存檔沒隔離）」。

made by 資訊老師黃博胤
