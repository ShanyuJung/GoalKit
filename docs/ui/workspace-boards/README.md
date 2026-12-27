# P2－11　讓工作區與看板一眼可辨

2026-12-27 在本機比較 `develop`（`3e49b2f`）與改版後的 `d0ffceb`。用同一組 12 個看板測試，手機套用山湖封面後，**不捲動就能看完前 7 個看板**。原本要往下捲動才能找到第 3 個看板 Research。

| Classic 改版前，2 個完整看板 | Classic 改版後，7 個完整看板 |
| --- | --- |
| ![建立入口獨占一張卡片，Research 只露出圖示](before-Classic-390.png) | ![建立入口在 Boards 旁，可看到從 Website redesign 到 Design system 的清單](after-Classic-390.png) |

## 工作區第一個畫面可見的看板數

從 Dashboard 的 **View all boards** 進入 Design studio。停在頁面最上方，只計入整個連結都在頂部導覽列下方且未超出視窗的既有看板。建立按鈕與只露出一部分的看板都不列入。

| 視窗 | 風格與封面 | 改版前 | 改版後 |
| --- | --- | ---: | ---: |
| 390 × 844 | Classic，預設 | [3](before-default.png) | [9](after-default.png) |
| 390 × 844 | Classic，山湖 | [2](before-Classic-390.png) | [7](after-Classic-390.png) |
| 390 × 844 | Pixel，山湖 | [2](before-Pixel-390.png) | [7](after-Pixel-390.png) |
| 390 × 844 | Soft，山湖 | [2](before-Soft-390.png) | [7](after-Soft-390.png) |
| 1366 × 768 | Classic，山湖 | [8](before-Classic-1366.png) | [12](after-Classic-1366.png) |

## 操作與辨識

- 頁首保留工作區名稱與封面。手機點名稱旁的鉛筆即可更換封面，桌機保留 **Change cover** 文字。個人偏好仍依帳號與工作區儲存在瀏覽器。
- 看板依原有順序排列。色塊由名稱決定，重新排序後維持原色。拉丁字母或數字最多取前兩個詞的首字。中文與表情符號取第一個字或圖示。連結保留完整名稱與看板 ID，讀屏時不重複念出縮寫。
- [擁有者建立看板](create.png)時，焦點直接進入名稱欄。空白與 31 個字元都會顯示錯誤。Esc 取消後焦點回到 **New board**，按 Tab、Enter 能開啟第一個看板。建立 Design review 後重新整理，清單仍有 13 個看板。
- [受邀成員的 320 × 740 畫面](long.png)使用另一個工作區和預設封面。長工作區名稱與連續 30 個英文字母都能換行，中文與表情符號可辨識。成員能開啟看板，畫面不顯示 **New board**。

## 驗證範圍

[元件測試](../../../src/pages/Workspace/components/BoardDirectory.test.tsx)涵蓋名稱縮寫、同名連結、排序與空工作區。[瀏覽器測試](../../../tests/browser/account.spec.cjs)使用本機 Firebase 模擬器與兩個測試帳號。三款風格均在 320 × 740、390 × 844、740 × 360、1366 × 768 切換淺色、深色與自動模式，啟用減少動態效果，並在淺色與深色抽測文字對比。

本機 ESLint、TypeScript 型別檢查、正式版建置、149 項單元測試與 39 項瀏覽器測試均通過。手機尺寸由瀏覽器模擬，尚未在實機或正式站複驗。回到[下一階段待辦](../roadmap-next.md)。
