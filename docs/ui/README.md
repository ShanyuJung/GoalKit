# GoalKit 介面翻新規範與驗收

[下一階段 UI 待辦](roadmap-next.md) 依正式站檢視結果，列出工作區導覽、看板操作、圖表可讀性與視覺調整的優先順序和驗收條件。

[統一看板用語](board-terminology/README.md) 追蹤一個新看板從建立、搜尋、最近瀏覽到 My tasks 的操作路徑，並對照 Dashboard、側欄與進度圖的文字。

[手機導覽與圖表位置](mobile-navigation/README.md) 對照手機上的返回路徑、圖表與看板名稱、外觀面板，並記錄常用按鈕的觸控範圍。

[首頁範例操作提示](home-demo/README.md) 比較三款風格的第一個畫面，並對照把卡片移到 Done 和勾選完成後的進度。

[工作區與看板識別](workspace-boards/README.md) 比較三款風格在同一個工作區能完整顯示幾個看板，並記錄長名稱、建立流程與受邀成員的畫面。

[進度圖表的空白狀態與計數說明](progress-counts/README.md) 對照空看板、全未指派和混合資料，說明多人共同負責或多個標籤時如何計算張數。

[日期格式與時區說明](schedule-dates/README.md) 用同一筆跨年排程對照看板與甘特圖，驗證臺北和洛杉磯的 My tasks 當地日期。

[手機卡片摘要與留言順序](mobile-card/README.md) 對照 320 × 568 下零則與 50 則留言的第一個畫面，記錄屬性編輯、草稿保留與桌機雙欄驗收。

[手機看板定位與跳欄](mobile-lists/README.md) 對照空白首欄的直向與橫向畫面，記錄滑動、鍵盤切換、長欄名及跨欄拖曳驗收。

[My tasks 看板選取](task-picker/README.md) 對照 32 個看板的分組版面，記錄搜尋、已選清單、取消與撤權驗收。

[工作區與看板搜尋](workspace-search/README.md) 對照 15 個工作區與 32 個看板的 Dashboard，記錄完整清單入口、跨組同名結果與撤權驗收。

[甘特圖日期與任務表](gantt/README.md) 對照跨月刻度與視窗縮窄後的時間軸，記錄手機清單、鍵盤導覽及捲動位置驗收。

[看板篩選與空結果](board-filters/README.md) 對照沒有符合卡片時的桌機與手機畫面，記錄篩選計數、全板進度、鍵盤移除條件與恢復拖曳的驗收方式。

[Dashboard 主要操作](dashboard-actions/README.md) 對照 15 個工作區下的建立入口、分組切換與最近瀏覽，並記錄手機版及鍵盤驗收。

[上一階段 UI 改版紀錄](roadmap.md) 收錄 P0 至 P3 與五項後續功能的驗收結果及相關 PR。

[卡片留言數](comments/README.md) 收錄看板計數、留言與刪除操作、雙帳號同步和卡片刪除後的清理驗收。

[卡片優先級](priority/README.md) 收錄等級標示、卡片詳情、組合篩選與雙帳號跨欄驗收。

[自訂工作區封面](covers/README.md) 收錄三款圖案、手機直橫向版面、Dashboard 卡片，以及同一瀏覽器切換帳號的驗收方式。

[Dashboard 個人任務摘要](tasks/README.md) 收錄看板選取與三種任務清單的操作、日期判定、跨工作區讀取及撤權驗收。

[Dashboard 最近瀏覽](recent/README.md) 收錄三款風格的捷徑畫面，以及本機保存、切換帳號和撤權驗收。

[P0、P1 改版對照與跨頁驗收](acceptance/README.md) 收錄首頁、風格選單、工作區總覽、看板和卡片的前後對照，並記錄鍵盤拖曳復原、手機橫向、文字對比與聊天室撤權的實測結果。

## 設計規範

[P3 帳號與工作區介面](account/README.md) 收錄登入、註冊、重設密碼、個人資料、成員管理及聊天室的改版對照、鍵盤操作與撤權驗收。

[P2 完成回饋與進度圖表](progress/README.md) 收錄工期負值的重現方式、改版前後對照及三種風格的驗收畫面。

[左側導覽改版對照](sidebar/README.md) 涵蓋 Dashboard、工作區、看板、圖表與手機選單的深淺色畫面。

[新版字級與間距圖集](typography/README.md) 並排呈現淺色和深色畫面，包含桌機與手機的卡片詳情。

- 使用 src/theme.css 定義的共用色彩。深色以石墨藍為底，淺色以霧白為底。主操作與焦點以綠色標示，保留獨立的錯誤、期限和標籤顏色。
- 間距以 4 px 為基準，任務標題和內文用無襯線字，短碼與進度數字用等寬字。像素元素集中於品牌、進度和狀態。
- 桌機可收合側欄，808 px 以下使用抽屜。手機版保留看板標題與操作列，清單區獨立捲動。

## 本機風格設計稿

下載後用瀏覽器開啟 [互動設計稿](style-preview/index.html)，即可在首頁、工作區總覽與看板切換經典、像素、柔和三款風格。選「並排比較」可同時檢視三款，點選風格名稱可放大單款。明暗與裝置尺寸可分開切換。

建議先在看板勾選第一張逾期卡片，確認三款的進度都從 33% 變為 50%，再切成手機尺寸，左右滑動清單。這份設計稿使用固定範例資料，勾選時一併示意待辦全數完成的畫面。重新整理即重設，不會讀寫 Firebase。正式產品的拖曳、編輯與登入流程不在這份設計稿內。

## 實作與驗收順序

1. 留存 develop 原版畫面，再整理導覽、公開頁、工作區、看板與卡片。
2. 套用雙主題並核對桌機、手機。切換作業系統外觀、重整與換頁，確認 Auto 跟隨系統，手選外觀維持原設定。
3. 依根目錄 README 執行 ESLint、前端測試、正式建置和雙帳號瀏覽器測試。確認拖曳、鍵盤焦點、篩選和編輯後重整。
4. 在回到 develop 的草稿 PR 檢查以下三欄畫面，驗收後依專案流程另行發布。

## 回歸測試

- 用方向鍵切換外觀，確認 Auto 跟隨系統、手選外觀在重新載入及換頁後保留，並檢查 320 px 寬時的三個圖示。
- 用三種手機橫向尺寸檢查首張任務與進度。直向檢查圓環與長條圖寬度。
- 檢查篩選面板位置、Esc 關閉、清除條件後的結果數與拖曳把手。
- 以有排程的任務驗證甘特圖深淺配色、提示框進度與天數。

## 翻新範圍

- 以霧白、石墨藍與薄荷綠建立雙主題。右上角以三段式按鈕切換 Auto、Light、Dark，支援鍵盤方向鍵。預設跟隨系統，本機儲存偏好，不新增 Firebase 讀寫。
- 看板採窄側欄、分格進度條和靜態像素機器人。卡片短碼取自 ID 前六碼，可能重複。完成率依完整看板已勾選完成的卡片計算，與進度圖表一致。
- 保留既有路由、權限、升級與拖曳流程。未改動 Firebase 規則、資料格式或計費方案。

## 畫面對照

[控制項改版前後對照](form-controls/README.md) 收錄帳號、工作區、看板、卡片與甘特圖的淺色和深色畫面。

原版取自 `develop` 的 `add27b0`。桌機 1440 × 900，手機直向 390 × 844、橫向 568 × 320。使用本機 Firebase 模擬器，兩位虛構成員、三欄五張卡片，其中一張勾選完成。舊版公開頁使用內建備用背景。各次建立的測試帳號識別碼與訊息時間可能不同。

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

### 手機橫向看板

568 × 320 下並排標題和進度，保留第一張任務的閱讀空間。

| Before | Light | Dark |
|---|---|---|
| ![手機橫向看板 before](before-landscape.png) | ![手機橫向看板 light](light-landscape.png) | ![手機橫向看板 dark](dark-landscape.png) |

### 篩選面板

面板跟隨篩選按鈕。按 Esc 收起後，按鈕旁的 × 可直接清除條件並恢復拖曳。

| Before | Light | Dark |
|---|---|---|
| ![篩選面板 before](before-filter.png) | ![篩選面板 light](light-filter.png) | ![篩選面板 dark](dark-filter.png) |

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

### 手機進度圖表

圖表依可用寬度調整，圓環內顯示任務數與比例。

| Before | Light | Dark |
|---|---|---|
| ![手機進度圖表 before](before-mobile-progress.png) | ![手機進度圖表 light](light-mobile-progress.png) | ![手機進度圖表 dark](dark-mobile-progress.png) |

### 甘特圖

另為兩張卡片加入排程，以檢查任務表與時間軸的深淺色。

| Before | Light | Dark |
|---|---|---|
| ![甘特圖 before](before-gantt.png) | ![甘特圖 light](light-gantt.png) | ![甘特圖 dark](dark-gantt.png) |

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
