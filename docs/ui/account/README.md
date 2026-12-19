# P3 帳號與工作區介面

## 改版前後對照

改版前使用 `develop` 的 `2b33bb6`。新版各頁共用 Classic、Pixel、Soft 的色票與控制項。截圖來自本機 Chrome 和 Firebase 模擬器，姓名、信箱、會員 ID 與對話皆為測試資料。

| 頁面 | 改版前 | Soft 桌機淺色 | Pixel 手機深色 | Classic 手機橫向 |
| --- | --- | --- | --- | --- |
| 登入 | [舊版](P3-before-login.png) | [1280 px](P3-login-Soft-1280.png) | [320 px](P3-login-Pixel-320.png) | [740 px](P3-login-Classic-740.png) |
| 註冊 | [舊版](P3-before-signup.png) | [1280 px](P3-signup-Soft-1280.png) | [320 px](P3-signup-Pixel-320.png) | [740 px](P3-signup-Classic-740.png) |
| 重設密碼 | [舊版](P3-before-forgot-password.png) | [1280 px](P3-forgot-password-Soft-1280.png) | [320 px](P3-forgot-password-Pixel-320.png) | [740 px](P3-forgot-password-Classic-740.png) |
| 個人資料 | [舊版](P3-before-profile.png) | [1280 px](P3-profile-Soft-1280.png) | [320 px](P3-profile-Pixel-320.png) | [740 px](P3-profile-Classic-740.png) |
| 成員管理 | [舊版](P3-before-members.png) | [1280 px](P3-members-Soft-1280.png) | [320 px](P3-members-Pixel-320.png) | [740 px](P3-members-Classic-740.png) |
| 聊天室 | [舊版](P3-before-chat.png) | [1280 px](P3-chat-Soft-1280.png) | [320 px](P3-chat-Pixel-320.png) | [740 px](P3-chat-Classic-740.png) |

## 操作驗收

- **帳號表單**（`5d35038`）　用 Enter 送出登入、註冊與密碼重設。輸入錯誤時檢查欄位說明和焦點，修正後再送出。重設信只在模擬器產生，沒有實際寄送郵件。
- **個人資料**（`0569411`）　編輯姓名時按 Esc 取消，或按 Enter 儲存。確認焦點回到編輯按鈕。按 Copy ID 複製自己的會員 ID，若無剪貼簿權限則改為選取文字。
- **成員管理**（`80f7129`）　以兩個帳號測試重複邀請、新增、移除及重新載入。一般成員看不到管理按鈕或他人的信箱。名片載入失敗後可按 Retry。
- **聊天室**（`90596f3`）　確認空聊天室、兩人互傳、送出空白訊息的錯誤提示，以及按 Esc 關閉後的焦點。切換風格時聊天室不能遮住外觀選單。載入歷史失敗時保留現有訊息，收到權限拒絕時則清掉內容。

### 撤權通知的時機

測試時，擁有者移除成員後，模擬器沒有立即通知閒置中的聊天室。這段期間先前載入的訊息仍可能留在畫面上。即時監聽、傳送訊息或載入歷史收到拒絕存取的通知後，介面會清除訊息、隱藏工作區內容，並將焦點移到權限提示。未加入背景輪詢，沿用首次開啟聊天室時才開始的訊息監聽。

## 本機驗證

- `npm run check:push` 執行 ESLint、TypeScript、單元測試與嚴格建置。
- `npm test --prefix tests/browser` 使用 Chrome 與本機模擬器。帳號和工作區案例在 [account.spec.cjs](../../../tests/browser/account.spec.cjs)，每頁檢查 3 種風格和 3 種視窗尺寸。各組會切換固定明暗與 Auto，並將畫面存到 `tests/browser/test-results`。
