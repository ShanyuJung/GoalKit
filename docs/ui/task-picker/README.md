# My tasks 看板選取

2026-12-27 在本機以 Chrome 和 Firebase Auth、Firestore 模擬器驗收[待辦 06](../roadmap-next.md)。用兩個測試帳號建立與共用 15 個工作區、32 個看板。對照圖採用相同資料與視窗尺寸，使用 Classic 淺色並啟用減少動態效果。

## 分組前後

| 視窗 | 改版前 | 改版後 |
| --- | --- | --- |
| 1366 × 768 桌機 | [每個選項重複工作區名稱](before-1366.png) | [第一組的 12 個看板都在畫面內](after-1366.png) |
| 390 × 844 模擬手機 | ![可看到五個完整選項](before-390.png) | ![搜尋框、清單切換與七個完整選項](after-390.png) |

工作區名稱只在每組開頭出現。較高的視窗中，捲動時標題會停留在該組頂端。組名旁顯示目前列出的看板數，下方的已選總數包含被搜尋條件隱藏的看板。

## 跨組選取

| [搜尋同名看板](search-390.png) | [清除搜尋後只看已選](selected-390.png) |
| --- | --- |
| ![兩組各有一個 Summer launch](search-390.png) | ![已選清單保留兩個不同工作區](selected-390.png) |

1. 在 Design studio 用空白鍵勾選第 12 個看板 Summer launch，再搜尋 Community 並勾選同名看板。輸入前後帶空白的大寫 SUMMER，兩個選項都維持勾選。
2. 改搜不存在的名稱，顯示 **2 selected · 0 shown**，按 Enter 不會送出。在搜尋框按 Esc 清除文字，於 All boards 按右方向鍵切至 Selected，仍可核對兩項。
3. 按 Show tasks 載入兩個看板。按 Edit boards，再按 Tab 可移到搜尋框。搜尋第三個工作區並勾選看板後按 Cancel，摘要仍維持兩個看板。重新編輯時第三個看板未勾選。
4. 編輯時由另一個帳號移除 Community 的存取權。已選清單只剩 Design studio，取消最後一個勾選後會回到 Selected 控制項，Show tasks 停用。按 Cancel 返回摘要，已撤權的看板不會恢復。

## 資料與版面驗收

- [單元測試](../../../src/pages/User/components/MyTasks.test.tsx)記錄任務讀取次數。搜尋、勾選、切換清單和取消都沒有呼叫讀取函式。兩個已選看板中只顯示一個時按 Show tasks，仍只讀取原先選取的兩個。撤權後再加入不會自動勾回。
- [瀏覽器測試](../../../tests/browser/account.spec.cjs)涵蓋 Classic、Pixel、Soft 的淺色、深色及 Auto。以 320 × 740 檢查長名稱與搜尋提示寬度，740 × 360 檢查 Show tasks 是否完整可見，另測 1280 × 850 桌機。淺色及深色檢查搜尋文字、分組、看板名稱和選取控制項的對比。

以下使用另一組兩個工作區、各一個看板的測試資料。在 320 × 740 下，搜尋提示與兩個分組名稱都完整可見。

| Classic | Pixel | Soft |
| --- | --- | --- |
| ![Classic 深色](Classic-320.png) | ![Pixel 深色](Pixel-320.png) | ![Soft 深色](Soft-320.png) |

本機通過 ESLint、型別檢查、137 項單元測試、正式版建置與 32 項瀏覽器測試。手機尺寸由瀏覽器模擬，尚未在實機或正式站複驗。
