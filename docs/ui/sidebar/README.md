# 左側導覽改版

原版取自 `develop` 的 `15a9da1`。使用本機 Firebase 模擬器與虛構資料，桌機視窗為 1280 × 800，手機為 390 × 844。

## 驗收重點

- 在工作區切換專案與成員，確認目前項目的底色與讀屏標示同步更新。
- 桌機按左下角的向左雙箭頭，確認導覽項目隱藏、側欄縮至 48 px 並延伸至畫面底部。按向右雙箭頭展開，檢查兩種寬度下的底部雙箭頭是否置中。
- 手機開啟選單後，按 Esc 回到選單按鈕，再次開啟並選取項目，確認抽屜收起。
- 在專案看板開啟進度圖表，切到甘特圖，再返回看板。

## 看板收合與展開

桌機的底部像素雙箭頭隨側欄寬度置中。看板窄欄只顯示 20 px 像素圖示，滑鼠移入或用 Tab 移到圖示時才顯示名稱。手機選單保留完整名稱。

| 外觀 | 展開 | 收合 |
|---|---|---|
| 淺色 | ![淺色展開](after-light-board.png) | ![淺色收合](after-light-collapsed.png) |
| 深色 | ![深色展開](after-dark-board.png) | ![深色收合](after-dark-collapsed.png) |

## Dashboard

將登出移至底部，與工作區及個人資料分開。

| 外觀 | 改版前 | 改版後 |
|---|---|---|
| 淺色 | ![Dashboard改版前](before-light-dashboard.png) | ![Dashboard改版後](after-light-dashboard.png) |
| 深色 | ![Dashboard改版前](before-dark-dashboard.png) | ![Dashboard改版後](after-dark-dashboard.png) |

## 工作區

返回按鈕與主要選項分開，聊天室另有開啟狀態。

| 外觀 | 改版前 | 改版後 |
|---|---|---|
| 淺色 | ![工作區改版前](before-light-workspace.png) | ![工作區改版後](after-light-workspace.png) |
| 深色 | ![工作區改版前](before-dark-workspace.png) | ![工作區改版後](after-dark-workspace.png) |

## 專案看板

保留 80 px 窄欄，補上目前看板的位置與圖示。

| 外觀 | 改版前 | 改版後 |
|---|---|---|
| 淺色 | ![專案看板改版前](before-light-board.png) | ![專案看板改版後](after-light-board.png) |
| 深色 | ![專案看板改版前](before-dark-board.png) | ![專案看板改版後](after-dark-board.png) |

## 圖表

進度與甘特圖共用導覽，標示目前圖表。

| 外觀 | 改版前 | 改版後 |
|---|---|---|
| 淺色 | ![圖表改版前](before-light-chart.png) | ![圖表改版後](after-light-chart.png) |
| 深色 | ![圖表改版前](before-dark-chart.png) | ![圖表改版後](after-dark-chart.png) |

## 手機選單

開啟時顯示關閉圖示，選取項目後自動收起。

| 外觀 | 改版前 | 改版後 |
|---|---|---|
| 淺色 | ![手機選單改版前](before-light-drawer.png) | ![手機選單改版後](after-light-drawer.png) |
| 深色 | ![手機選單改版前](before-dark-drawer.png) | ![手機選單改版後](after-dark-drawer.png) |
