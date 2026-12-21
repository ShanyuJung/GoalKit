# 卡片優先級

開啟卡片，在 **Priority** 選取等級即可儲存。所有能編輯卡片的工作區成員都能更改優先級，變更會同步到其他成員的看板。選 **No priority** 可移除標示。

![Soft 淺色桌機看板，三欄分別展示高、中、低優先級與原有標籤](board.png)

| 選項 | 看板上的標示 | 儲存值 |
| --- | --- | --- |
| No priority | 隱藏標示 | 缺少欄位或 `none` |
| Low | 一格，Low priority | `low` |
| Medium | 兩格，Medium priority | `medium` |
| High | 三格，High priority | `high` |

優先級與標籤、期限、完成狀態分開顯示。修改等級不會重新排序。上圖的完成比例是 2 / 6，其中一張完成的卡片仍顯示低優先級。

## 篩選與操作

按 **Filter** 展開面板。**Priority** 和 **Key word** 可同時使用，例如將優先級設為 High、關鍵字輸入 `review`，只會顯示標題符合關鍵字的高優先級卡片。各欄的數字會跟著更新，全看板的完成比例維持原值。

| Pixel 深色看板 | 卡片詳情 | 篩選高優先級 |
| --- | --- | --- |
| ![手機看板上的高優先級與逾期標示](mobile-board.png) | ![日期上方的優先級選單](mobile-detail.png) | ![手機直向版的標題與優先級篩選](mobile-filter.png) |

![Classic 手機橫向，關鍵字與優先級並排](landscape.png)

- 選 **All priorities** 可保留關鍵字、取消等級限制。選 **No priority** 可找出尚未分級的卡片。
- 按 Esc 收起面板。篩選生效時會暫停卡片與清單拖曳，按篩選按鈕旁的 **×** 可清除兩項條件並恢復拖曳。
- 篩選只使用目前看板的卡片，不增加 Firestore 查詢，也不改變其他成員的畫面。

## 儲存與發布

舊看板沿用專案文件交易，升級會檢查並保留優先級。新建或已升級的看板沿用單卡交易。舊卡片開啟時不需要補寫欄位。若舊資料帶有無效值，會在升級前停止並提示檢查該卡片。

依[發布順序](../../git-flow-and-spark-recovery.md#卡片優先級發布順序)，先更新 Firestore 規則，再發布前端。舊規則會拒絕寫入帶有新欄位的獨立卡片文件。

## 本機驗收

版本 `f34da68`、`381fb5d`、`315f5a5`。執行方式見[專案驗證步驟](../../../README.md#驗證)。使用 Chrome 與本機 Firebase 模擬器，手機尺寸由瀏覽器模擬。

- [欄位驗證](../../../src/pages/Project/cardFields.test.ts)與[規則測試](../../../tests/security/rules.test.cjs)涵蓋四種合法值、未知等級、錯誤型別，以及非成員與撤權後的寫入。
- [篩選測試](../../../src/pages/Project/components/CardFilter.test.tsx)驗證清除單一條件與焦點回復。[卡片詳情測試](../../../src/pages/Project/components/detail/CardDetail.test.tsx)驗證舊卡片預設值及選取後的交易。
- [Chrome 測試](../../../tests/browser/collaboration.spec.cjs)使用 Soft 1440 × 900、Pixel 320 × 740、Classic 740 × 360，檢查明暗模式文字對比、篩選、進度與重設。另以兩個帳號檢查舊看板和升級看板的同步、跨欄移動、重新整理及組合篩選。
