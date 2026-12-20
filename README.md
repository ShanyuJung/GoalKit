# GoalKit

以 React、TypeScript 與 Firebase 建立的協作看板，提供工作區、卡片拖曳、成員指派、進度圖表及聊天室。

[開啟 GoalKit](https://goalkit-phi.vercel.app/)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/ui/board-dark.gif">
  <img src="docs/ui/board-light.gif" alt="在 GoalKit 看板將卡片拖到進行中，勾選待辦並完成卡片，再移到完成欄。">
</picture>

[淺色示範](docs/ui/board-light.gif) · [深色示範](docs/ui/board-dark.gif)

## 介面與操作

右上角的 **Style**（四格圖示）提供 **Classic** 經典、**Pixel** 像素和 **Soft** 柔和三種風格。按縮圖立即套用，或開啟後按 Tab 移入選項、用方向鍵切換，再按 Esc 關閉並回到按鈕。窄螢幕只顯示圖示。卡片詳情右上角也能切換，無須關閉正在編輯的描述。

視覺風格與 Auto／Light／Dark 可分開設定。風格只存在這個瀏覽器的 `localStorage`（`goalkit.style`），不會同步給協作者。沒有紀錄或紀錄無效時使用 Classic。若瀏覽器禁止儲存，仍可在本頁切換。

Classic 沿用綠色與分格進度條。Pixel 採用點陣背景、方角卡片與階梯狀山景。Soft 使用紫色漸層、圓角卡片、柔和分欄與連續進度條。清單底色只用來區隔欄位，任務是否完成仍以卡片勾選狀態為準。

Dashboard、工作區、專案看板與圖表共用左側導覽。綠底標示目前頁面，登出位於 Dashboard 側欄底部。看板窄欄只顯示圖示，滑鼠移入或用 Tab 移到圖示時會顯示完整名稱。桌機側欄底部的像素雙箭頭會隨欄寬置中，按向左雙箭頭收合，按向右雙箭頭展開。寬度 808 px 以下按左上角選單開啟側欄，選取項目、按 Esc 或點擊遮罩即可關閉。

在 Dashboard 開啟 **Profile** 後，可按 **Edit Profile** 修改姓名。按 Enter 儲存或 Esc 取消後，焦點回到編輯按鈕。按 **Copy ID** 可複製 Member ID，若瀏覽器不允許使用剪貼簿，頁面會選取 ID 供手動複製。加入工作區時只需將這組 ID 提供給擁有者。

在工作區的 **Members** 頁可查看姓名、身分與 Member ID。擁有者可貼上 ID 並按 **Add member**，或按成員旁的 **Remove** 並確認移除。成員清單載入失敗時，按 **Retry** 重新取得清單。沒有權限時會隱藏內容，並提供返回 Dashboard 的入口。

工作區和專案共用建立表單。在工作區按 **Chat Room** 才會開始載入訊息。訊息旁顯示發言者和本機時間。按 Enter 送出，傳送失敗時保留文字，可修正後再送出。按 **Load older messages** 載入較早的訊息，按 Esc 可關閉聊天室。連線失敗可按 **Retry** 重試。聊天室不會定時查詢成員資格。閒置期間可能仍看得到已載入的內容，直到即時監聽、送出訊息或讀取歷史收到拒絕存取的通知，才會清除聊天內容並隱藏工作區。

會員 ID、篩選與編輯欄位、卡片勾選框，以及重試、升級和載入舊訊息的按鈕都會跟隨外觀設定。按 Tab 可移到勾選框，再按空白鍵切換狀態。名片同步失敗時，可在導覽列下方的提示列按 **Retry** 重試。

右上角的三段式外觀切換器預設為 **Auto**。螢幕、太陽和月亮圖示依序代表 Auto、Light 和 Dark，鍵盤可用 Tab 移入後按方向鍵切換。Auto 會即時跟隨系統外觀。選擇 **Light** 或 **Dark** 可固定外觀。偏好儲存在這個瀏覽器的 `localStorage`（`goalkit.theme`），不會寫入 Firebase。若瀏覽器封鎖儲存，仍可在本頁切換。

[翻新規範與驗收方式](docs/ui/README.md) 涵蓋公開頁面和協作看板。首頁的範例看板使用本機內容。右上角可登入或前往工作區，登入頁可直接選擇 **Forgot your password?** 寄送重設連結。

登入、註冊與重設密碼頁會沿用所選的風格和明暗。可按 Enter 送出表單，送出期間按鈕會顯示進度。註冊時會聚焦第一個需要修正的欄位，密碼須使用 6 至 20 個英文字母或數字。寄出重設連結後會在原頁顯示收信提示。

手機橫向開啟首頁時，標題與留白會縮小，讓 **Get Started** 或 **Back to Dashboard** 留在第一個畫面。

首頁的 **Website launch** 範例可用滑鼠或觸控拖曳，也可以按 Tab 移到卡片下方的清單選單，用方向鍵切換欄位。勾選任務才會更新完成數，移動卡片不改變完成狀態。按 **Reset** 或重新整理即可復原範例。示範操作只保留在頁面記憶體中，不讀寫 Firebase。下方用同一個專案介紹指派、完成進度和甘特圖。

進入首頁時，兩行標題會依序淡入，範例看板的「Design the pricing page」卡片會落入 In progress 欄並彈三下，每次彈得更低。開啟系統的「減少動態效果」後，標題和卡片會直接顯示，滑鼠移入時只保留靜態提示。

Dashboard 顯示工作區與專案總數，分成 **My workspaces** 與 **Shared with me**。每張工作區卡片顯示專案和成員數，按名稱可開啟工作區，按下方捷徑可直接前往清單中的前兩個看板。數量和捷徑都使用已載入的工作區資料，沒有額外查詢卡片。

Dashboard 用一個 Firestore 即時查詢取得自己擁有或受邀的工作區。等待伺服器確認權限期間不顯示快取清單，收到撤權更新後移除該工作區，監聽失敗時可按 **Retry**。離開 Dashboard 或切換帳號會停止原監聽。工作區異動與重新連線可能增加讀取量。

**工作區封面**　開啟自己擁有或受邀的工作區，按 **Change cover**，從 **Alpine lake**（山湖）、**Lighthouse**（海岸燈塔）與 **Orbit**（星環）選一款，再按 **Save cover**。工作區頁首和 Dashboard 卡片會一起更新。選 **Theme default** 並儲存即可還原，按 **Cancel** 或 Esc 可放棄變更。

封面偏好依帳號與工作區分開存放在這個瀏覽器的 `localStorage`。登出後保留，不會同步到其他裝置或改變其他成員的畫面。若瀏覽器無法儲存，會顯示提示，選擇只保留到重新整理分頁。圖案隨應用程式提供，不需要上傳圖片或額外讀寫 Firebase。

**Recently viewed** 顯示此帳號在這個瀏覽器最近開啟的三個工作區或看板。從工作區進入看板時，捷徑會直接指向看板。重訪同一頁會移到最前面，按 **Clear** 可清除此帳號的紀錄。沒有紀錄時整區隱藏。

瀏覽紀錄只在本機 `localStorage` 的 `goalkit.recent.<uid>` 保留工作區和看板 ID，登出後保留，不跨裝置同步。名稱取自已確認權限的清單，移除的項目會在同步時從紀錄刪除。封鎖瀏覽器儲存時仍能開啟工作區。共用電腦可在登出前清除紀錄，使用同一個 demo 帳號的訪客在同一瀏覽器會共用這些捷徑。

**個人任務摘要**　在 Dashboard 側欄開啟 **My tasks**，從自己擁有或受邀的工作區勾選看板，按 **Show tasks**。可跨工作區選取，按 **Edit boards** 變更範圍。按統計數字切換清單，按任務名稱可直接開啟原看板的卡片。

| 篩選 | 統計方式 |
| --- | --- |
| Assigned to me | 所選看板指派給目前帳號的全部卡片，包含已完成及未設定期限的任務。多人共同負責仍只算一張。 |
| Due today | 尚未勾選完成，且期限在裝置時區今天零時至明天零時前。今天較早到期的卡片仍會列出並標記 Overdue。 |
| Completed | 已勾選完成的本人任務。移到 Done 欄不會自動完成。 |

任務資料在按下 **Show tasks** 或 **Refresh** 時從伺服器讀取。舊版只讀看板文件，升級版另依指派人查詢本人卡片，空看板省略卡片查詢。切換篩選與每分鐘更新本機日期不會重讀資料。若只有部分看板成功，統計僅涵蓋已載入的部分，按 **Retry failed boards** 可單獨重試。

摘要不會持續監聽卡片變更。協作者修改任務後，按 **Refresh** 取得最新結果。Dashboard 收到工作區撤權更新後會移除該工作區的任務，權限待確認時暫時隱藏摘要。離開 **My tasks** 或切換帳號時清除選取和結果，沒有寫入瀏覽器儲存或雲端。

按 **Create New Workspace** 可在原位輸入工作區名稱，按 Esc 取消。若只有受邀工作區，會先列出受邀內容。桌機左下角可收合導覽列，收合後左側窄欄延伸到視窗底部，點擊窄欄即可展開。手機版由左上角開啟選單。
手機橫向且高度不超過 500 px 時，標題和進度會並排，縮小工具列與卡片間距。

拖曳卡片或清單時，即使前一次移動仍在儲存，也不會誤選看板上的卡片文字或清單標題。新增卡片、清單和編輯內容時，仍可正常選取與複製輸入欄內的文字。

拖曳卡片或清單放開後，畫面會立即顯示新位置。寫入成功後，即使 Firestore 的即時通知晚到，舊排序也不會讓卡片瞬間跳回。其他成員編輯的卡片內容仍會同步。若儲存失敗，看板會回復到最近收到的位置並顯示錯誤訊息。

看板標題和工作區標題使用相同的字級範圍。標題下方的清單可左右捲動，清單名稱旁的數字顯示目前符合篩選條件的卡片數。篩選面板會在按鈕正下方開啟。篩選期間會停用拖曳，按 Esc 可收起面板並保留篩選條件。

按 Tab 移到卡片後，可按 Enter 開啟詳情。按空白鍵拿起卡片、用方向鍵移動，再按空白鍵放下。虛線框表示目前可放下卡片的清單。儲存失敗時會還原最近同步的順序並顯示原因。

拖曳清單標題可調整欄位順序，也可以按 Tab 移到標題後用空白鍵與方向鍵移動。各清單右上角的 **⋯** 可移動整欄卡片或刪除清單，按 Esc 關閉選單並回到按鈕。

看板右上角的像素機器人會眨眼、點頭，開啟系統的「減少動態效果」後會改用靜態圖。旁邊的進度條顯示全看板的完成比例，和進度圖表共用卡片的完成勾選狀態。移到名為 Done 的清單或套用篩選都不會改變完成比例。分享卡片時請使用完整網址。

勾選最後一張未完成的卡片後，進度會更新到 100%。關閉卡片詳情後，機器人會跳起並短暫顯示 **All cards done!**。開啟「減少動態效果」時只顯示靜態提示。重新開關卡片不會重播。初次載入、重整、空看板或刪除最後一張未完成的卡片都不會觸發慶祝。

進度圖表的工期取有效卡片排程中最早的開始時間和最晚的截止時間，日期以 UTC 顯示。開始前顯示還有幾天（不足一天算一天），進行中顯示已經過的時間比例，截止後顯示 **Schedule ended**。沒有有效排程時，可開啟卡片按 **Set date** 設定。工期不影響卡片完成率。

**Progress Chart** 頂端並列卡片完成率、剩餘張數與工期。任務分布圓環下列出各狀態的張數和比例。每張卡片只計入一種狀態，已完成的卡片不再列為逾期。成員與標籤長條圖會分別計入每個指派對象和標籤，因此加總可能超過卡片數。長名稱會換行，空間不足時可在該張圖內左右捲動，也能按 Tab 移入後用方向鍵捲動。

甘特圖使用 gantt-task-react 的自訂表頭、任務列和提示框。提示框依卡片勾選狀態顯示 0% 或 100%。手機開啟時預設收起任務表，可用 **Show Header** 切換。升級套件後，瀏覽器測試會用有排程的卡片檢查時間軸顏色與提示內容。

甘特圖的時間刻度預設為 **Day**。可直接點選半天、日、週、月或年，也可以用 Tab 移入刻度列後按方向鍵切換。移到 **Show Header** 後按空白鍵即可切換任務表。

卡片上方的標籤保留專案選色，標題旁顯示至多兩位負責人及其餘人數。下方依內容顯示日期、描述圖示與待辦完成數。卡片內的進度條只計算待辦，與全看板的完成比例分開。

在卡片詳情的 **Priority** 選擇 **Low**（低）、**Medium**（中）或 **High**（高），會立即儲存並同步給其他成員。看板卡片以文字和一至三格圖示標示優先級。選 **No priority** 可移除標示。優先級不改變卡片位置、完成狀態或期限。

按看板的 **Filter** 可同時依卡片標題與優先級篩選。**All priorities** 包含全部卡片，**No priority** 包含尚未設定的舊卡片。清除關鍵字會保留優先級。關閉篩選面板後，按旁邊的 **×** 可清除全部條件並恢復拖曳。篩選在本機完成，不另查詢 Firestore。

未完成卡片在截止前 24 小時內標示 **Due soon**，超過期限顯示 **Overdue**。時間每分鐘更新。已完成卡片改用勾號與標題刪除線，不再顯示期限警示。

在卡片詳情標題旁勾選完成，若仍有未完成的待辦，請先逐項完成。左欄可編輯描述或按 **Add task** 新增待辦，右欄可展開日期、負責人與標籤。視窗寬度在 720 px 以下時，右欄會移到待辦下方。刪除卡片請開啟右上角的 **⋯** 選單，選擇 **Delete Card** 後確認。

卡片排程可直接輸入 UTC 時間（`YYYY-MM-DD HH:mm`），或開啟日曆選日期。選好日期後，時間欄位會自動反白，方便接著輸入時、分。截止時間必須晚於開始時間。

## Spark 協作版本

本分支使用 Firebase Authentication（Email／Password）與 Cloud Firestore，移除前端對 Realtime Database 上線狀態、Storage 頭像上傳的依賴。頭像改為姓名首字，成員列顯示工作區成員，不代表正在上線。

- 保留原工作區、專案、卡片與成員 UID，沒有批次刪除或遷移雲端資料。
- 只有工作區成員與擁有者能讀取工作區資料；成員能編輯、拖曳卡片，擁有者管理成員與建立專案。
- `users/{uid}` 是私人資料，只允許本人單筆讀取及受限更新，禁止集合查詢。
- `memberProfiles/{uid}` 只含 `uid`、`displayName`。已登入且知道 UID 的人可讀取單張名片，禁止列舉整個集合。這不是同工作區限定的保密名冊。
- 登入或修改姓名時同步名片；舊成員尚未登入新版本時，顯示 `Member <UID 前六碼>`，原本卡片指派不變。
- 每次進入工作區後，首次開啟聊天室才開始監聽最近 50 則訊息。同一工作區關閉再開啟會沿用監聽，離開工作區就停止。按 **Load older messages** 每次載入最多 50 則舊訊息。

Spark 超過適用免費額度時可能無法使用服務，因此不代表能忽略資料權限或濫用風險。連結 Cloud Billing 帳戶會將專案升級為 Blaze；請保持 Spark 與未連結計費帳戶的狀態。服務額度與重設週期以 [Firebase 官方方案說明](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)為準。

工作區與看板遇到 Firestore 用量限制時會顯示 **Firestore has reached a usage limit**。遇到此提示，可到 Firebase Console 的 **Firestore Database → Usage** 查讀寫用量；權限不足或服務暫時無法使用會顯示不同提示。

## 本機開發

應用程式使用 Node.js 24.12 以上的 24.x 和 Vite。本機開發預設使用 3000 埠，`npm start` 也能啟動同一個開發伺服器。

```sh
npm ci --ignore-scripts
npm run prepare
npm run dev
```

在根目錄建立 `.env.local`，填入 Firebase Console「專案設定 → 一般 → 你的應用程式」的 Web 設定：

```dotenv
REACT_APP_FIREBASE_API_KEY=your-web-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_APP_ID=your-app-id
```

`vite.config.mjs` 保留專案原本的 Firebase 環境變數前綴，所以現有 Vercel 設定可沿用。`src/firebase.ts` 仍保留舊設定欄位，應用程式目前使用 Authentication 與 Firestore。這些 Web 設定會被打包到瀏覽器，服務帳戶私鑰應保留在伺服器。正式環境需啟用 Email／Password 登入，並將正式與測試網站網域加入 Authentication 的授權網域。

路由套件使用 React Router 7.18.7。既有工作區、專案、卡片和圖表網址可直接開啟，載入深層頁面時會先顯示載入狀態。

Vite 依頁面延後載入登入、工作區、看板及圖表。開啟甘特圖時才載入甘特圖程式與樣式，Firebase Authentication 和 Firestore 也輸出為獨立的 JavaScript 檔案。正式建置沿用 Vite 預設的 500 kB 警告門檻，可用 `npm run build` 查看各檔案大小。

彈窗使用 SweetAlert2 11。應用程式透過 `showAlert` 將標題與內文當成純文字顯示，並以確認結果決定是否執行刪除或登出。

Firebase Web SDK 更新到 13.5.0，新增 Node.js 24.12 的最低版本要求。Authentication、Firestore 的用法、Web 環境變數和本機模擬器連線方式維持相同。

進度圖表使用 Recharts 3.11.3，卡片等紀錄仍使用 UUID v4，由 `uuid` 11.1.1 產生。雙帳號瀏覽器驗收也會檢查新增卡片、圖表載入及滑鼠移到任務分布圖時顯示的分類與數量。

## Firebase 規則與部署

完整部署順序與 Git 流程見 [Git 流程與 Spark 恢復文件](docs/git-flow-and-spark-recovery.md)。規則與前端必須配套更新：**新規則會拒絕舊網站的 users 集合查詢及不設上限的聊天查詢**。

1. 在測試環境驗證此分支與根目錄 [firestore.rules](firestore.rules)。這份檔案供 Firestore 使用。
2. 在 Firebase Console 的 Firestore Database → Rules 發布核對後的規則，再發布搭配的新前端；切換期間暫停操作。
3. Realtime Database 與 Storage 維持下列拒絕規則。不要將 Firestore 規則貼到其他服務。
4. 每位既有成員登入新版本一次，以建立自己的名片。

### 升級既有看板的卡片儲存

卡片的 `priority` 欄位可省略，允許值為 `none`、`low`、`medium`、`high`。舊卡片缺少此欄位即視為未設定，無須回填。舊看板編輯與升級時由前端驗證，獨立卡片文件另由 Firestore 規則驗證。發布優先級功能前，請先更新 Firestore 規則，再部署前端，否則獨立卡片會拒絕新欄位。

卡片留言使用 `projects/{projectId}/threads/{cardId}`，舊看板和升級後的看板沿用相同文件。請先發布包含留言權限的 Firestore 規則，再部署配套前端。無須回填、另外建立計數欄位或部署 Cloud Functions。詳見[留言發布與驗收順序](docs/git-flow-and-spark-recovery.md#卡片留言發布順序)。

先發布此版 Firestore 規則，再部署配套前端。兩者都上線後，請先用測試看板驗證新增、編輯、拖曳、刪除及圖表。工作區擁有者可在舊看板成員頭像旁開啟 **⋯（Board actions）**，再按 **Upgrade card storage**。僅開啟選單不會升級。一般成員與已升級看板都不顯示此選單。看板賦予成員的編輯權限沿用原設定。

新看板與已升級的看板把每張卡片存成獨立文件。Firestore 會驗證標題、描述、完成狀態、日期範圍、位置、指派 ID、標籤 ID、檢查清單項目與允許欄位。既有看板的升級會在同一筆交易保留卡片 ID、順序和內容。若舊資料格式不符或看板超過 400 張卡，交易會失敗並保留原資料；先修正舊資料再重試。升級後請重新整理舊分頁。需要回復前端版本時，須保留能讀取新卡片文件的版本。

升級看板時，每張卡片都會新增一筆文件。新格式的單卡編輯只讀取看板與該卡片，拖曳、批次移動或刪除清單則會在交易中讀取看板上的卡片。大型看板的操作會增加 Firestore 讀寫用量，建議先從小型測試看板驗證 Spark 用量。

Realtime Database：

```json
{ "rules": { ".read": false, ".write": false } }
```

Storage：

```text
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

不需要部署 `functions/`，該目錄保留歷史上線狀態同步程式。`firebase.json` 只設定 Firestore 規則與本機模擬器，不會啟用計費，也不會自動發布正式規則。Vercel 的環境變數與正式部署分支須在專案設定確認。

Vercel 若顯示 `Found invalid or discontinued Node.js Version: "16.x"`，表示在編譯前就被舊執行環境設定擋住。此版本的 `engines.node` 選用支援的 Node.js 24，部署時應包含此設定。Vercel 的 Settings → Build and Deployment → Node.js Version 也建議同步設定為 24.x。版本覆蓋行為見 [Vercel 官方文件](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)。

`vercel.json` 指定 Vite 建置、`dist` 輸出和單頁應用程式路由的回退設定。Vercel 的安裝命令使用 `npm install --ignore-scripts`，並在安裝及建置時移除 npm 已不接受的 `npm_config_cache_dir` 環境變數。若想本機預覽正式建置的檔案，執行 `npm run build` 後執行 `npm run preview`。

## 新增協作成員

成員先登入新版本，在 **Profile** 複製 **Member ID**，交給工作區擁有者。擁有者在工作區的成員頁輸入該 ID 新增。原本以 email 搜尋的方式已移除，避免公開私人使用者資料。既有成員不必重新加入工作區。

## 驗證

### Husky 提交與推送檢查

使用 `npm ci --ignore-scripts` 後執行一次 `npm run prepare`，讓 Git 啟用本機 hooks。一般的 `npm ci` 會自動執行 prepare。

- 提交前用暫存區內容跑 `npm run check`。ESLint 只要有一則警告或錯誤，或 TypeScript 檢查失敗，就會中止提交。
- 推送前針對要推送的分支版本跑 `npm run check:push`，再檢查 ESLint 和型別，並執行 Vitest 與 Vite 正式建置。測試失敗、建置失敗或 Vite 報告警告都會中止推送。

Git hooks 在暫存目錄檢查已追蹤的檔案，沿用本機安裝的套件。手動執行上述 npm 指令會檢查目前工作目錄。Playwright 和 Firestore 模擬器另依下方步驟執行。

若主機負載高，Vitest 啟動程序或單項測試逾時，可在目前終端機設定環境變數 `GOALKIT_SLOW_TESTS=1` 後重試。此模式使用兩個 `vmThreads` 工作執行緒，保留測試檔隔離，將單項測試及前後處理的逾時延長到 30 秒，關閉測試環境最多等候 60 秒。測試範圍、斷言與建置檢查不變。移除變數即可恢復預設值。

根目錄的開發工具使用 ESLint 10、TypeScript ESLint 8 與 @eslint-react，規則設定集中在 `eslint.config.mjs`。執行 `npm run lint` 檢查 TypeScript 和 React 原始碼。

```sh
npm run lint
npm test
npm run build
npm audit
npm audit --omit=dev
```

`npm test` 會用 Vitest 執行一次前端測試，開發時可用 `npm run test:watch` 持續重跑。正式建置前會執行 TypeScript 型別檢查。

卡片期限顏色與工期、任務分布圖共用每分鐘更新的時間，開著看板或圖表也會反映逾期狀態。

`npm audit` 檢查根目錄鎖定檔的全部相依套件，`npm audit --omit=dev` 檢查正式相依套件。更新 ESLint 與相關外掛後，這兩項掃描當下均為 0 項通報。另有獨立鎖定檔的子目錄須各自執行掃描。

Firestore 規則測試需要 Java 21；測試使用 `demo-goalkit-security` 與 `127.0.0.1:8088`，不需要正式專案帳密：

```sh
cd tests/security
npm ci --ignore-scripts
npm test
```

測試涵蓋跨工作區存取、拖曳寫入、移除成員後撤權、私人資料與名片欄位限制、聊天作者與分頁限制，以及前端名片同步和舊資料 fallback。前端回歸測試也會模擬切換帳號、聊天室、工作區與看板圖表，確認舊的查詢結果或監聽回呼不會覆蓋目前畫面。聊天權限變更時會清除上一段監聽的分頁結果。甘特圖和分布圖測試會確認最後一個清單移除後清空圖表，以及移除成員或標籤後重新計算圖表寬度。註冊表單測試會確認 Firebase 回傳的 email 錯誤會保留至使用者修改 email。

個人任務摘要的單元測試涵蓋多人指派、跨看板相同 ID、當地午夜與缺少期限的情況。規則測試也會確認升級版看板能依指派人查詢，以及工作區移除成員後會拒絕該查詢。

### 本機雙帳號瀏覽器測試

先安裝根目錄與 `tests/security` 的相依套件，並準備 Java 21 和 Chrome。從根目錄執行：

```sh
npm ci --ignore-scripts --prefix tests/browser
npm test --prefix tests/browser
```

這組測試會啟動本機網站和 Firebase Authentication／Firestore 模擬器，使用 `demo-goalkit-browser` 及兩個獨立的 Chrome 工作階段。舊看板和升級後的看板都會測試兩位成員同時拖曳與編輯同一張卡片，確認拖曳提示在放下後清除、鍵盤焦點回到移動後的卡片、重新載入後的位置和標題都正確，以及關鍵字篩選後能恢復完整卡片清單。升級測試也會核對檢查清單原文。瀏覽器主控台出現警告、例外或 HTTP 錯誤時，測試會失敗。模擬器使用本機測試資料，不需正式帳密。若使用 Microsoft Edge，將環境變數 `GOALKIT_BROWSER_CHANNEL` 設為 `msedge`。

另有兩個案例會刻意攔截本機 Firestore 交易並回傳 403，這時預期會看到拒絕儲存的警告。舊版和升級後的看板都應清除拖曳標記、恢復同步順序，鍵盤操作時關閉警告會回到原卡片。重整後也會再核對各欄的卡片順序。

UI 驗收涵蓋三款風格、明暗偏好、桌機與手機直橫向版面，並抽測一般文字對比至少 4.5:1。切換風格時也會檢查草稿、篩選、捲動位置與 Firestore 請求。聊天室測試在 `tests/browser/test-results` 的個案目錄寫入 `revocation.json`，分開記錄移除成員後兩秒內是否收到拒絕通知、舊訊息是否仍可見。收到拒絕時應清除內容，閒置分頁可能延後收到通知。

瀏覽器測試也會實際建置和開啟首頁、登入與註冊，驗證頁面按需載入、每個 JavaScript 檔案都在 500 kB 以內，且主控台無警告。測試用 Firestore 模擬器採用長輪詢。

規則測試會統計經斷言確認的預期拒絕次數，其他警告照常輸出。規則和瀏覽器測試結束後，會透過官方 `/shutdown` 端點正常關閉本機 Firestore 模擬器；兩組測試請依序執行。

### 正式站驗收

使用可寫入的測試工作區和兩個不同帳號。帳號 A 是工作區擁有者，帳號 B 起初沒有成員資格。

1. B 先登入並從 **Profile** 取得自己的 **Member ID**。確認 B 的工作區清單沒有 A 的測試工作區，直接開啟該工作區網址也無法存取。
2. A 輸入 B 的 Member ID 新增成員。B 重新整理後應能開啟測試工作區、看板和聊天。
3. B 將測試卡片移到另一個清單後重新整理，確認位置仍然正確。使用已有超過 50 則訊息的測試聊天室確認 **Load older messages** 可以載入舊訊息。
4. A 移除 B。B 重新整理後，工作區、看板和聊天應無法再存取。

## 已知限制

- 每個工作區最多 100 位成員、100 個專案；每個專案最多 100 個清單、標籤與拖曳記錄；訊息最多 5000 字元，姓名最多 80 字元。超過限制的舊資料仍能讀取，但更新可能遭拒。
- 卡片詳情、拖曳、新增、刪除、批次移動與標籤操作使用交易。刪除標籤時，會一併清除卡片上的標籤引用。若清單在確認刪除後新增或移除了卡片，需要重新檢查並確認。同一欄位以最後一次成功寫入為準。
- 成功拖曳通常寫入專案文件兩次：開始時標記正在拖曳，放開時以同一筆交易更新位置並清除標記。
- 尚未升級的看板沿用專案文件層級的授權與前端欄位驗證。新建或升級後的看板才使用逐張卡片的規則。
- 公開 demo 帳號的使用者共享同一 UID，不能把彼此當成獨立安全身分，請勿放入私人資料。
- 免費配額可能被耗盡；本次沒有加入完整防濫用機制，也沒有全面升級舊套件。
- 本機測試通過不等於正式環境已發布；正式驗收仍需核對部署版本與雲端規則。

## 歷史設計圖

下列圖表記錄舊版架構，其中的上線狀態同步已在 Spark 版本移除。

- [功能圖](https://user-images.githubusercontent.com/96833101/207826943-ea6315c8-37a3-464f-aa76-01c526e2376d.png)
- [架構圖](https://user-images.githubusercontent.com/96833101/207832175-7dd42700-2ed4-49f4-b97c-66240ea2f41c.png)
