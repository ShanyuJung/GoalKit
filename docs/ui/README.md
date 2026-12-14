# GoalKit 介面翻新規範與驗收

## 設計規範

- 使用 src/theme.css 定義的共用色彩。深色以石墨藍為底，淺色以霧白為底。主操作與焦點以綠色標示，保留獨立的錯誤、期限和標籤顏色。
- 間距以 4 px 為基準，任務標題和內文用無襯線字，短碼與進度數字用等寬字。像素元素集中於品牌、進度和狀態。
- 桌機可收合側欄，808 px 以下使用抽屜。手機版保留看板標題與操作列，清單區獨立捲動。

## 實作與驗收順序

1. 留存 develop 原版畫面，再整理導覽、公開頁、工作區、看板與卡片。
2. 套用雙主題並核對桌機、手機。切換作業系統外觀、重整與換頁，確認 Auto 跟隨系統，手選外觀維持原設定。
3. 依根目錄 README 執行 ESLint、前端測試、正式建置和雙帳號瀏覽器測試。確認拖曳、鍵盤焦點、篩選和編輯後重整。
4. 在回到 develop 的草稿 PR 檢查以下三欄畫面，驗收後依專案流程另行發布。

## 翻新範圍

- 以霧白、石墨藍與薄荷綠建立雙主題。右上角可選 Auto、Light、Dark。預設跟隨系統，本機儲存偏好，不新增 Firebase 讀寫。
- 看板採窄側欄、分格進度條和靜態像素機器人。卡片短碼取自 ID 前六碼，可能重複。完成率依完整看板已勾選完成的卡片計算，與進度圖表一致。
- 保留既有路由、權限、升級與拖曳流程。未改動 Firebase 規則、資料格式或計費方案。

## 畫面對照

原版取自 `develop` 的 `add27b0`。桌機 1440 × 900，手機 390 × 844。使用本機 Firebase 模擬器，兩位虛構成員、三欄五張卡片，其中一張勾選完成。舊版公開頁使用內建備用背景。各次建立的測試帳號識別碼與訊息時間可能不同。

### 專案看板

窄側欄、卡片短碼、像素機器人與全看板完成率。

| Before | Light | Dark |
|---|---|---|
| ![專案看板 before](before-board.png) | ![專案看板 light](light-board.png) | ![專案看板 dark](dark-board.png) |

### 手機看板

標題、進度與工具分列，清單區可橫向捲動。

| Before | Light | Dark |
|---|---|---|
| ![手機看板 before](before-mobile.png) | ![手機看板 light](light-mobile.png) | ![手機看板 dark](dark-mobile.png) |

### 卡片詳情

編輯工具、檢查清單與彈窗沿用主題。

| Before | Light | Dark |
|---|---|---|
| ![卡片詳情 before](before-detail.png) | ![卡片詳情 light](light-detail.png) | ![卡片詳情 dark](dark-detail.png) |

### 進度圖表

圖表和看板共用完成率計算，標籤與座標軸配合主題。

| Before | Light | Dark |
|---|---|---|
| ![進度圖表 before](before-progress.png) | ![進度圖表 light](light-progress.png) | ![進度圖表 dark](dark-progress.png) |

### 專案清單

以方格區分建立與開啟專案的操作。

| Before | Light | Dark |
|---|---|---|
| ![專案清單 before](before-workspace.png) | ![專案清單 light](light-workspace.png) | ![專案清單 dark](dark-workspace.png) |

### 工作區清單

集中入口，補上空白清單提示。

| Before | Light | Dark |
|---|---|---|
| ![工作區清單 before](before-dashboard.png) | ![工作區清單 light](light-dashboard.png) | ![工作區清單 dark](dark-dashboard.png) |

### 聊天室

調整訊息對比、換行與傳送按鈕。

| Before | Light | Dark |
|---|---|---|
| ![聊天室 before](before-chat.png) | ![聊天室 light](light-chat.png) | ![聊天室 dark](dark-chat.png) |

### 首頁

用本機看板示意取代遠端背景照片。

| Before | Light | Dark |
|---|---|---|
| ![首頁 before](before-home.png) | ![首頁 light](light-home.png) | ![首頁 dark](dark-home.png) |

### 登入

直接顯示密碼重設入口。

| Before | Light | Dark |
|---|---|---|
| ![登入 before](before-login.png) | ![登入 light](light-login.png) | ![登入 dark](dark-login.png) |

### 註冊

共用表單和欄位樣式。

| Before | Light | Dark |
|---|---|---|
| ![註冊 before](before-signup.png) | ![註冊 light](light-signup.png) | ![註冊 dark](dark-signup.png) |

### 密碼重設

集中呈現目前操作與回到登入的入口。

| Before | Light | Dark |
|---|---|---|
| ![密碼重設 before](before-reset.png) | ![密碼重設 light](light-reset.png) | ![密碼重設 dark](dark-reset.png) |
