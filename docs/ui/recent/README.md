# Dashboard 最近瀏覽

開啟工作區或看板後，回到 Dashboard 即可從 **Recently viewed** 繼續工作。每個帳號在這台瀏覽器最多保留三筆捷徑。以下畫面來自同一個測試帳號，依序開啟 Website launch、Brand guidelines 和 Mobile checkout。

![柔和風格桌機版，最近開啟的看板排在工作區清單前方](soft-desktop.png)

| 經典風格，740 × 360 橫向 | 像素風格，320 × 740 深色 |
| --- | --- |
| ![三筆捷徑在手機橫向首屏並排](classic-landscape.png) | ![手機直向以單欄顯示捷徑](pixel-mobile.png) |

## 紀錄與權限

- 同一看板重訪時移到最前面。從工作區進入看板時，工作區捷徑由看板取代。同一工作區的不同看板可以分別保留。
- 按 **Clear** 清除此帳號的紀錄，焦點回到歡迎標題。沒有紀錄時不顯示該區塊。封鎖瀏覽器儲存不會阻止開啟看板。
- 瀏覽器只儲存工作區與看板 ID。名稱來自 Dashboard 最新收到的工作區文件，未另外查詢卡片或寫入瀏覽紀錄。相同瀏覽器和同一帳號共用紀錄，登出不會自動清除。
- 工作區查詢合併擁有者與成員兩種身分，Dashboard 收到伺服器確認前不顯示快取清單。已撤權的工作區或已從工作區清單移除的看板，會在同步後從捷徑刪除。監聽失敗時清空清單並顯示重試。切換帳號或離開 Dashboard 會停止原監聽。
- 工作區異動和重連可能增加 Firestore 讀取。這項監聽只用於 Dashboard，聊天室撤權通知的時機仍有[原本的限制](../account/README.md)。

## 本機驗收

實作版本為 `b8029ff` 及 `d34a926`。依[專案測試說明](../../../README.md#驗證)執行測試。畫面使用 Chrome 模擬桌機、手機直向及橫向，三款風格均切換 Light、Dark 和 Auto，未使用正式帳號或實體手機。

| 驗收項目 | 檢查方式 |
| --- | --- |
| 排序、去重、帳號隔離與儲存例外 | [最近瀏覽單元測試](../../../src/utils/recentVisits.test.ts) |
| 切換帳號、過期回呼、快取、撤權與重試 | [Dashboard 單元測試](../../../src/pages/User/Dashboard.test.tsx) |
| 擁有者與成員查詢、非成員隔離、移除成員後的查詢結果 | [Firestore 模擬器測試](../../../tests/security/rules.test.cjs) |
| 以鍵盤從第三個看板的捷徑進入、清除後重整、雙帳號撤權後同步移除 | [Chrome 驗收](../../../tests/browser/account.spec.cjs) |
