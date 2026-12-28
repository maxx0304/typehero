# SPEC-ACCOUNT：學生密碼與忘記密碼

狀態：草案，等老師決定（§14）。引用公式：無（不涉及血量、掉落、倍率等數值）。
查證標示：【模】＝2026-12-27 用 `firebase@11.0.1` 真 SDK＋本機 Auth／Firestore 模擬器（假專案 `demo-acct`）實測過，**正式環境仍可能不同**；【摘】＝2026-12-27 搜尋摘要引述官方文件（官方網域在雲端被擋，沒打開原頁）；【未】＝沒查證，上線前要在試行時實測。

## 1. 目標與第一分鐘
- 目的：同學不能隨便打別人的班級座號，就改到別人的角色。
- 帳號＝原本的「班級＋座號」，學生**不用另外記帳號名稱**，只多一個密碼。
- 第一次：填班級座號 → 輸入老師發的「設定碼」→ 打兩次密碼 → 選 3 題、回答 → 進遊戲（約 2 分鐘）。
- 之後：班級座號＋密碼 → 進遊戲。打密碼順便練英文、數字鍵位。
- 不蒐集個資：不收 email、電話、生日、地址、家人姓名。

## 2. 現況
- `oldworld/boot.js` 一開頁就匿名登入；身分只靠 `班級_座號號`（`seatDocId`，例 `五年級4班_5號`），跟匿名 uid 沒有關係。
- 規則：`mg_scores/{id}` 任何登入者都能讀寫任何一份，只有刪除限老師。所以**只改網頁、不改規則，擋不住任何會開 F12 的人**。
- 老師已經用 Email/Password 登入（具名 app `admin`），這個登入方式應已開啟。

## 3. 三種做法
| | 甲：Firebase Email/Password＋歸屬文件 | 乙：Cloud Functions 驗證 | 丙：前端雜湊鎖 |
|---|---|---|---|
| 密碼放哪 | Firebase 保管，沒人讀得到 | 只有伺服器讀得到的文件 | Firestore 或本機，讀得到 |
| 擋得住 | 別人改你的存檔（規則收緊後）；離線猜密碼 | 甲的全部；可自訂「錯幾次鎖多久」、老師直接改密碼 | 只擋「不小心打到別人座號」 |
| 擋不住 | 熟同學猜中提問；讀別人的存檔；鎖定次數無法自訂 | 熟同學猜中提問；讀別人的存檔（要另改） | F12 直接改資料、離線猜雜湊 |
| 老師要做 | 貼規則、調註冊額度、發設定碼 | 升級 Blaze（綁信用卡）、部署程式 | 無 |
| 費用 | 免費方案可用（用量上限見 §11） | Functions 要 Blaze【摘】；每月 200 萬次呼叫內免費【摘】，超過收費 | 免費 |

**推薦甲**：不用付費、不用伺服器，密碼與猜測限流都由 Firebase 在伺服器端處理。

## 4. 甲案資料設計
- **假 email 用隨機代號**（`<16 位亂數>@acct.invalid`），不含班級座號：猜得到的 email 會被同學先註冊佔走。`.invalid` 是保留網域，沒有人收得到重設信；模擬器收【模】，正式專案收不收【未】。
- `mg_accounts/{班級_座號號}`（歸屬文件；登入者可 get，只有老師可 list）
  `{ v:1, uid, h, ruid, rh, qs:[題號×3], code, t, rt? }`：`uid／h`＝主帳號與代號，`ruid／rh`＝復原帳號與代號，`rt`＝最後一次重設密碼的時間。
- `mg_account_codes/{班級_座號號}`：`{ code, t }`，**只有老師能讀寫**；規則用 `get()` 比對。
- 設定碼：6 碼大寫英數，去掉 0 O 1 I L（31 種字，約 8.9 億組）。規則拒絕不會限流，所以不能只用 4 位數字。
- `mg_config/settings` 新欄位：`acctClasses: []`（開放密碼功能的班；`['*']`＝全校）、`acctEnforce: false`（規則收緊開關）。已確認：現在寫這份文件的只有 `oldworld/admin.js` 的儲存設定，用 `merge: true`，不會洗掉新欄位；新的設定分頁也必須 merge。
- 不存任何密碼、答案或其雜湊。
- `mg_scores` 與存檔格式不變，舊存檔原樣接上。

## 5. 流程
**三個 app 分開**（`svc/fb.js`）：`lobby`＝長駐匿名，只做登入前查詢（設定、歸屬文件、紀錄）；預設 app＝遊戲本身（現有 `db`、`uid()` 不用改），學生帳號用 session persistence；`recover`＝只在重設密碼時用。匿名帳號不用 `linkWithCredential` 升級（共用電腦的匿名 uid 是整台共用的）。
- **不可多建匿名帳號**：沒設密碼的人進遊戲（與登出後）用 SDK `updateCurrentUser` 把 `lobby` 的匿名使用者帶到預設 app。可行【模】：SDK 原始碼只比對 apiKey 與 tenant 後複製使用者；帶過去立刻寫 Firestore，`request.auth.uid` 正確，不會多建帳號。反方向（舊電腦預設 app 的匿名使用者搬到 `lobby`）也一樣。§11 的「兩倍量」不會發生。
- **登入前的讀寫一律走 `lobby`**：`boot.js` 的 `settings`／`round` 監聽、`lookupHistory`、「新世界預告・投票」（`app/nw-bridge.js` 傳給 `initNwPreview` 的 `db`）。否則預設 app 還沒登入會被規則擋。題庫是靜態 JSON，不受影響。

- **設定**：預設 app 建主帳號 → `recover` 建復原帳號 → 主帳號 create 歸屬文件（含 `code`）。設定碼打錯時，只重送歸屬文件，**不可再建新帳號**。
- **登入**：`lobby` 讀歸屬文件 → 預設 app 用 `h`＋密碼登入 → 確認 uid 相符 → 才能載入存檔、補寫姓名（現在 `doLogin` 的補寫要移到這之後）。
- **忘記密碼**：讀 `qs` 出 3 題 → 答案導出復原密碼 → `recover` 用 `rh` 登入 → 打兩次新密碼 → 預設 app 建**新**主帳號（新代號）→ 由 `recover` 改歸屬文件的 `uid／h／rt`。最後一步失敗就重試該步；中途關頁面就重做一次，多出的空帳號無害。
- 復原帳號只能改 `uid／h／rt`，不能寫存檔。
- 復原密碼＝PBKDF2-SHA256(三個正規化答案以分隔字元串接, 鹽=`rh`, 10 萬次) 取 40 字。
- **登出**：`saveNow()` 等成功 → `signOut` → 清掉本機這位的 `mg_nw_{id}`、`mg_hist_{id}`、`mg_me` 的姓名。存檔沒成功就提示、不清本機。現在的 `gotoLogin()` 不存檔也不登出；`save()` 有 800ms 延遲，不先等完會用下一個人的身分送出。關掉分頁即登出（session）；F5 不用重打。

## 6. 密碼與提問規則
**密碼**
- 6～20 字，只收英文和數字（模擬器拒收 5 碼 `auth/weak-password`【模】；正式專案的密碼規則【未】）。全形轉半形、英文一律當小寫（大寫鎖定開著也能進）。
- 不收：全部同一個字、`123456`／`654321`／`abcdef` 這類連號、只由班級座號組成（如 `50405`）、`password`。
- 建議孩子用「喜歡的英文字＋兩三個數字」。

**提問：選 3 題、3 題都要答對**，A 組至少 2 題、B 組最多 1 題。
- A 組（答案很多）：最喜歡的一本書／自己想的一個秘密暗號／幫玩偶或遊戲角色取的名字／最想去的一個地方／最喜歡的一首歌。
- B 組（容易被猜）：最喜歡的科目／最喜歡的食物／最喜歡的運動。
- 答案至少 2 個字、三題不能一樣。畫面提醒「選以後也不會改變的答案，不要讓別人看到」。
- 正規化（版本 `v:1`，之後不可改）：NFKC（全形轉半形）→ 轉小寫 → 只留文字與數字（空白、《》、標點都拿掉）→「臺」視為「台」。
- 弱點（要誠實說）：好朋友很可能猜得到；「最喜歡的科目」只有十種左右；答錯時**無法告訴學生錯在哪一題**；孩子常忘記當初怎麼打（「哈利波特」和「哈利波特1」不同）。最後靠老師重設。

## 7. 打錯、鎖定、限流
- 連錯 3 次：倒數 60 秒（「忘記密碼」一開始就看得到、可以按，倒數中也能按）；之後每再錯 3 次倒數 5 分鐘。提問答錯同樣規則。倒數記在本機（依班級座號）。
- 前端倒數**換瀏覽器就繞得過**，真正的限流是 Firebase 的 `too-many-requests`【摘】；門檻、鎖多久、會不會連累同一個對外 IP 的全班【未】（模擬器不限流，驗不到）。打錯密碼的錯誤碼模擬器回 `auth/wrong-password`／`user-not-found`，開了 Email enumeration protection 會回 `invalid-credential`【未】；程式三種都當打錯。
- 同學故意亂打，可能害本人暫時進不去。顯示「試太多次了，等一下再試，或找老師」。

## 8. 老師端（`teacher/tab-students.js`、`tab-settings.js`）
- 學生表加「密碼」欄：已設／未設／重設過（顯示 `rt` 時間）；快速篩選「還沒設密碼」。
- 按班產生設定碼（依班級人數 1～N 號，只補沒有帳號也沒有碼的座號），可列印裁條。清單只在老師畫面，不進 repo。
- **重設密碼**：同一個 batch 刪歸屬文件、寫**新**設定碼、寫 `mg_admin_log`（舊碼不換會被拿來重搶）。進度不動。靜態網頁不能替別人改密碼，所以一律用這個做法。
- **學年清空**：整班刪歸屬文件與設定碼。不清的話，今年同班同座號的新同學設不了。進度搬移目前沒有工具（§14-6）。
- 設定分頁：開放班級、規則收緊開關。老師看不到任何人的密碼與答案。

## 9. 規則草稿（加在 `firestore-rules.txt`）
```
function acct(id) { return /databases/$(database)/documents/mg_accounts/$(id); }
function enforce() { return exists(/databases/$(database)/documents/mg_config/settings)
  && get(/databases/$(database)/documents/mg_config/settings).data.get('acctEnforce', false) == true; }
function mine(id) { return isTeacher() || !enforce() || !exists(acct(id))
  || get(acct(id)).data.uid == request.auth.uid; }

match /mg_scores/{doc} { allow read: if signedIn(); allow create, update: if signedIn() && mine(doc); allow delete: if isTeacher(); }
match /mg_account_codes/{id} { allow read, write: if isTeacher(); }
match /mg_accounts/{id} {
  allow get: if signedIn();
  allow list, delete: if isTeacher();
  allow create: if signedIn() && request.auth.token.firebase.sign_in_provider == 'password'
    && request.resource.data.keys().hasOnly(['v','uid','h','ruid','rh','qs','code','t'])
    && request.resource.data.uid == request.auth.uid
    && request.resource.data.ruid is string && request.resource.data.ruid != request.auth.uid
    && request.resource.data.h is string && request.resource.data.h.size() <= 32
    && request.resource.data.rh is string && request.resource.data.rh.size() <= 32
    && request.resource.data.qs is list && request.resource.data.qs.size() == 3
    && request.resource.data.t == request.time
    && request.resource.data.code == get(/databases/$(database)/documents/mg_account_codes/$(id)).data.code;
  allow update: if signedIn() && request.auth.uid == resource.data.ruid
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['uid','h','rt'])
    && request.resource.data.uid is string && request.resource.data.uid != resource.data.ruid
    && request.resource.data.h is string && request.resource.data.h.size() <= 32
    && request.resource.data.rt == request.time;
}
```
**這次不保護**（仍可冒用座號）：`mg_rooms`、`mg_nw_runs`、`mg_nw_flags`、`mg_gift_used`、`mg_clock`、投票。所有登入者仍**讀得到**全部 `mg_scores`。

**規則測試**（`tools/rules-test/rules.test.mjs`）
1. 收緊關：匿名寫任何 `mg_scores` 過（跟現在一樣）。
2. 收緊開：沒歸屬的座號匿名可寫；有歸屬的只有 `uid` 與老師可寫，匿名、別的帳號、`ruid` 都不過。
3. create 歸屬：碼對過；碼錯、沒有碼文件、匿名、`uid` 非自己、多欄位、已存在，都不過。
4. update：`ruid` 改 `uid／h／rt` 過；改 `ruid／rh／qs` 不過；`uid` 改成 `ruid` 自己不過；旁人與主帳號不過。
5. `mg_account_codes` 學生 get／list／寫不過；`mg_accounts` 學生 list、delete 不過。
6. 原有 145 條全過。

## 10. 特殊情況
- **不想設的人**：第 1～4 階段可按「先不設，直接玩」（行為同現在，但他的座號沒有保護）。是否強制見 §14-2。
- **斷線**：開放班級離線時一律「練習」：可以玩，**不寫入該座號的本機存檔**。否則離線冒用後，`save.load()` 取較新的一份，本人下次登入雲端會被蓋掉。`acctClasses` 要快取在本機。刻意的取捨：該班**沒設密碼的人也一樣**不能離線存進度，因為離線時分不出哪些座號已設。
- **存檔被拒**：現在 `push()` 失敗只 `warn`。遇 `permission-denied` 要提示「存檔沒成功，請重新登入」。開著舊分頁的要按 F5。
- **換電腦**：打班級座號＋密碼就接上，不靠本機資料。
- **換班、升年級**：帳號跟著座號、不跟著人；照 §8 清空後重發碼。
- **測試版帳號**：不顯示任何密碼畫面；`svc/fb.js` 新增的建帳號、登入函式都要過 `SB.on()` 擋下。

## 11. 上線風險：註冊額度
- 每個對外 IP 每小時最多 100 個新帳號（含匿名），主控台可排程暫時調高【摘】。學校通常全校共用一個 IP。
- 一班 30 人第一次設定＝主 30＋復原 30＋匿名最多 30（還原卡電腦每次開機都是新的）≈ **90 個／節**。同一小時兩班就超過。
- 平常上課：現在每節最多約 30 個匿名帳號。若 `updateCurrentUser` 行不通，旗標一開**全站每班**（含未開放的班）都變約 60 個，兩班就超過；要先調高額度才能開旗標。
- 舊站（`competition`／`scores`）同一個 Firebase 專案，若也匿名登入會一起吃額度。
- 做法：設定週前在主控台調高（估計 500 個／小時夠用；主控台允許上限【未】），或一小時只排一班。超過時顯示「現在太多人，先玩，下次再設」。
- 其他：免費方案的每日活躍登入上限，查到的說法互相矛盾（3000 DAU 與 5 萬 MAU）【未】。收緊後每次寫入多 1～3 次讀取【未】，試行時看用量頁。

## 12. 分段上線與退回
旗標 `ACCOUNT_ON`（`config/flags.js`，預設 `false`；localhost 用 `__NW_ACCOUNT__`）。畫面出現＝旗標開**且**班級在 `acctClasses`。
| 階段 | 做什麼 | 過關條件 |
|---|---|---|
| 0 | 程式上線、旗標關；貼新規則（`acctEnforce` 沒開＝行為同現在） | 規則測試全過、學生無感 |
| 1 老師試 | 開旗標、`acctClasses`＝測試班、試開收緊 | 設定、登入、忘記、重設、登出全走通；下列實測 |
| 2 一班 | 加一個班、收緊開 | 一週內沒有「進不去又救不回」 |
| 3 全校 | `acctClasses=['*']` | 額度沒爆、讀取量正常 |
| 4 收尾 | 更新公告（依 `ANNOUNCEMENT-GUIDE.md`） | — |

**退回，順序不能反**：① 先把 `acctEnforce` 關掉（或貼回舊規則）→ ② 再清 `acctClasses`／關 `ACCOUNT_ON`。反過來做，已設密碼的學生會以匿名身分被規則擋住、存不了檔。歸屬文件留著無害。

階段 1 實測【未】項目（過關條件寫的「實測」）：`updateCurrentUser` 能否跨 app；`.invalid` 能不能註冊；連錯幾次會被擋、多久解除、同 IP 別人受不受影響；密碼下限；主控台 Email enumeration protection 開著（2023-09-15 後建的專案預設開【摘】）時流程正常。

**實作時定下的細節**
- 「登出」鈕在畫面左下角（舊世界、新世界、登入頁），戰鬥畫面不顯示；舊世界的「換人／回登入」在密碼登入時改成「登出」。登出成功後重新載入頁面。
- 清本機前會比對雲端：本機的 `nw.savedAt` 或舊世界累計欄位比雲端新（上次沒傳成功就 F5），不清本機，改提示先補存。
- 忘記密碼鈕照 §7：一開始就在（老師原話「三次以上都無法成功，或者是他按忘記密碼」）。
- 離線練習：整頁不寫雲端（`fb.sdk.freeze`），這個座號的本機存檔不寫；要恢復得重新載入。
- 開放班級讀歸屬文件失敗時不當成「沒設密碼」：只能再試一次、先練習或回上一頁。
- 設定中途關頁面再重做，會多出沒用的 Auth 帳號（無害）；同一頁內打錯設定碼不會多建。
- 電腦第一次開、又完全離線、也沒有開放班級的快取時，判斷不出班級有沒有開放，照舊進入（寫本機）。

## 13. 給學生看的字
- 「設一個密碼，別人就動不了你的角色。」
- 「設定碼：問老師拿，只能用一次。」
- 「密碼：6 個以上的英文或數字。不要用座號。不要告訴別人。」
- 「忘記密碼？回答你當初選的 3 個問題，就能換新密碼。」
- 「答案好像不太一樣。3 題都要跟當初一樣。想不起來就找老師。」
- 「錯太多次了，休息 60 秒再試。」
- 「密碼改好了！」／「你的密碼在 ◯月◯日 改過。不是你改的話，快告訴老師。」
- 「下課記得按『登出』，換下一個人用。」

## 14. 要老師決定（附建議）
1. 用設定碼防搶座號？**建議要**。不發碼的話，誰先打誰就佔走同學的座號。
2. 沒設的人能不能玩？**建議全校上線兩週內可以，之後再決定是否強制**。
3. 帳號只用班級座號、不另取名稱？**建議是**。
4. 提問照「選 3 答 3、至少 2 題 A 組」？**建議是**。
5. 規則在階段 0 就貼、用開關收緊（而不是最後才貼）？**建議是**：老師只貼一次，試行時就驗得到保護，退回只要撥開關。
6. 升年級要不要做「進度搬到新座號」工具？**建議另案**，8 月前決定。

## 15. 改哪些檔、不做什麼
| 檔 | 改什麼 |
|---|---|
| `svc/fb.js`、`oldworld/fb.js` | `lobby`／`recover` app、建帳號與登入函式（含 sandbox 擋） |
| `svc/paths.js` | `account`、`accountCode`、`COLLECTIONS`、LS 鍵 |
| 新增 `core/account/rules.js`、`svc/account.js` | 正規化、密碼檢查、導出（純函式）；設定／登入／復原流程 |
| `oldworld/boot.js`、`oldworld/auth.js`、`app/nw-bridge.js` | 登入前讀寫改用 `lobby`；`doLogin`、`gotoLogin` |
| `screens/login.js`、`login-css.js`、`app/main.js` | 密碼、設定、忘記密碼畫面（`px-*` 元件）；改掉「之後會加密碼」 |
| `svc/save.js`、`app/store.js` | `push()` 回報成敗與 `permission-denied` |
| `teacher/tab-students.js`、`tab-settings.js`；`config/flags.js` | §8；`ACCOUNT_ON` |
| `firestore-rules.txt`、`tools/rules-test/`、`tools/browser-test/mock/auth.js`、`mock/fs.js` | §9；假 Auth 要能建多個帳號 |
| `docs/DATA.md`、`architecture/FIREBASE-DATA.md`、`LAUNCH-TEACHER.md` | 新集合與老師步驟 |

動到共用核心（存檔、Firebase 轉接、假 Firebase），測試要加跑 `impact.mjs` 的「改了對外介面才加跑」。
不做：email／手機驗證、自訂帳號名、改提問（找老師重設）、讀取隱私、§9 列出的不保護集合。

## 16. 驗收條件
1. 旗標關，或班級不在 `acctClasses`：登入畫面與行為跟現在一樣，既有登入相關測試全過。
2. 沒有設定碼或打錯碼，建不出歸屬文件；打錯碼重試不會多建 Auth 帳號。
3. 設定完，Firestore 任何文件都搜不到密碼、答案或它們的雜湊；Auth email 不含班級座號姓名。
4. 換一台電腦用班級座號＋密碼登入，看到同一份進度（含本來就有的舊存檔）。
5. 打錯密碼不載入存檔、不寫任何 `mg_scores`；「忘記密碼」一開始就看得到可以按；第 3 次出現 60 秒倒數，F5 後倒數還在。
6. 三題答案換成全形、多空白、大小寫不同，仍能重設；任一題錯就失敗且不透露哪一題。
7. 重設後舊密碼進不去、新密碼進得去、畫面顯示改過的時間、教師頁看得到。
8. 收緊開：F12 用匿名身分寫已設密碼的 `mg_scores`，被拒。復原帳號寫 `mg_scores` 也被拒。
9. 按「登出」後按上一頁或 F5 都進不了前一位的角色；本機沒有他的 `mg_nw_`；下一位的資料不會混到。
10. 登出後立刻換人登入，前一位最後一次進度有存到，且沒有寫到下一位身上。
11. 開放班級離線只能練習，本機該座號存檔不變。
12. 老師重設：舊密碼、舊設定碼都失效，新碼可重設，進度不變，`mg_admin_log` 有紀錄。
13. 存檔被規則拒絕時，學生看得到提示。
14. 測試版帳號：看不到密碼畫面，沒有任何建帳號或寫入送出。
15. 退回演練：照 §12 順序關掉後，已設密碼的學生用原本方式能進、能存檔。
16. §9 規則測試全過。
17. 未開放班級的學生從開頁到進遊戲，新建的匿名帳號數不比現在多。
18. 旗標開、還沒登入時，新世界預告與投票能用。
19. 在舊控制台按「儲存設定」後，`acctClasses`、`acctEnforce` 不變。
