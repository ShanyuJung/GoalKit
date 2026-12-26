# 工作區與看板搜尋

2026-12-27 在本機以 Chrome 和 Firebase Auth、Firestore 模擬器驗收[待辦 05](../roadmap-next.md)。兩個測試帳號共建立 15 個工作區與 32 個看板。Alex 擁有 11 個工作區，另有 4 個由 Jamie 共用。對照圖採用同一組匿名資料、Classic 淺色與減少動態效果設定。

## 操作對照

| 視窗 | 改版前 | 改版後 | 搜尋 Summer |
| --- | --- | --- | --- |
| 桌機 1366 × 768 | [兩個捷徑](before-1366.png) | [搜尋與完整清單入口](after-1366.png) | [兩個同名看板](results-1366.png) |
| 模擬手機 390 × 844 | ![只有前兩個捷徑](before-390.png) | ![分組下方有搜尋框，卡片底部可開啟完整清單](after-390.png) | ![同名看板分別屬於 Design studio 和 Community](results-390.png) |

## 驗收方式

- **開啟完整清單**　Design studio 有 12 個看板。原有的 Website redesign 和 Brand guidelines 捷徑仍在。點選 **+10 more** 或同一列的 **View all boards** 會開啟工作區，清單中可看到第 12 個看板 Summer launch。
- **跨組搜尋**　從 Shared with me 搜尋 Summer。兩個 Summer launch 下方分別列出 Design studio 與 Community 及其分組。兩個連結的目標不同，可用 Tab 選到 Design studio 的結果，按 Enter 直接開啟第 12 個看板。
- **回到原分組**　在搜尋框按 Esc，可回到 Shared with me。找不到名稱時顯示 0 results 和提示。按 × 清除後，焦點回到搜尋框，最近瀏覽也會恢復。單元測試另涵蓋中文、英文大小寫、頭尾空白與輸入法組字。
- **撤銷共用**　Jamie 移除 Alex 的 Community 成員資格。重新確認權限期間隱藏清單，確認後仍以 Summer 搜尋，只剩 Design studio 的結果。切換帳號時清除搜尋文字。搜尋沿用 Dashboard 的工作區監聽，不另外讀取看板或卡片。
- **版面與配色**　在 320 × 740 檢查無空格長名稱。另在 320 × 740、740 × 360 與 1366 × 768 切換 Classic、Pixel、Soft 的淺色、深色和 Auto，檢查搜尋結果沒有水平溢出，並量測淺色及深色的搜尋文字、結果名稱和所屬工作區對比。

本機通過 134 項單元測試與 31 項瀏覽器測試。可查閱 [Dashboard 單元測試](../../../src/pages/User/Dashboard.test.tsx)與[瀏覽器測試](../../../tests/browser/collaboration.spec.cjs)。手機尺寸由瀏覽器模擬，尚未在實機或正式站複驗。
