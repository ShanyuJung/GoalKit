# P2－14　統一看板用語

**Workspace 是工作區，Board 是工作區裡的看板。** 2026-12-29 在本機比較 `develop`（`3ff77ec`）與 `032b4f9`。用同一組測試名稱與視窗大小，從新帳號建立第一個工作區，直到在 My tasks 選取剛建立的看板。

## 搜尋同一個看板

| 改版前 | 改版後 |
| --- | --- |
| ![Dashboard 統計使用 project，搜尋結果只有工作區名稱與分組](before-search.png) | ![統計顯示 1 board，搜尋結果標明 Board、Design studio 和 My workspaces](after-search.png) |

| 畫面 | 改版前 | 改版後 |
| --- | --- | --- |
| 新帳號的第一步 | [提示開始一個 project](before-welcome.png) | [先建立工作區，再新增看板](after-welcome.png) |
| 工作區側欄 | [Project Boards](before-workspace.png) | [Boards，與清單標題一致](after-workspace.png) |
| Dashboard 統計 | [1 project](before-dashboard.png) | [1 board](after-dashboard.png) |
| 進度圖的工期 | [Project schedule](before-progress.png) | [Board schedule](after-progress.png) |

## 建立與選取

1. 在 Dashboard 建立 **Design studio**。此時顯示 **1 workspace · 0 boards**。
2. 進入該工作區的 **Boards**，按 **New board**，輸入 **Website launch** 後按 **Create board**。返回 Dashboard，總數更新為 **1 workspace · 1 board**。
3. 搜尋「launch」，確認結果顯示 **Board · Design studio · My workspaces**。按 Enter 開啟看板，再進入 **Progress Chart**。空看板的 **Go to board** 與[最近瀏覽](after-recent.png)都連回同一個網址。
4. 開啟 **My tasks**，在 [Choose boards](after-picker.png) 勾選 Website launch，按 **Show tasks**。即使還沒有指派任務，也會顯示 **1 of 1 board loaded**。

## 本機驗收

- [同名物件測試](../../../src/pages/User/Dashboard.test.tsx)讓工作區與看板都叫做「Project Atlas」。搜尋結果會標示各自類型，完整保留使用者輸入的名稱與原本連結。
- [新帳號流程](../../../tests/browser/account.spec.cjs)與[協作回歸測試](../../../tests/browser/collaboration.spec.cjs)涵蓋建立、搜尋、最近瀏覽、個人任務與圖表。三款風格均檢查淺色、深色、自動模式與手機直橫向。上方圖例使用 Classic 淺色，進度圖為 1440 × 940，其餘為 1366 × 768。
- 保留 `/workspace/:workspaceID/project/:projectID`、Firestore 的 `projects` 集合及工作區的 `projects` 欄位。既有連結與資料不需轉換。

ESLint、型別檢查、正式版建置、151 項單元測試和 41 項瀏覽器測試均通過。使用本機 Chrome 模擬視窗與 Firebase 模擬器，尚未在實機或正式站複驗。回到[下一階段待辦](../roadmap-next.md)。
