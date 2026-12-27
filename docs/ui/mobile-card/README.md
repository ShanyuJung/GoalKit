# 手機卡片摘要與留言順序

2026-12-27 使用本機 Chrome、Firebase Auth 與 Firestore 模擬器驗收[待辦 08](../roadmap-next.md)。改版前後使用相同的範例卡片、三項待辦、Classic 淺色與 320 × 568 視窗。

| 留言數 | 改版前 | 改版後 |
| --- | --- | --- |
| 0 則 | ![待辦下方已出現輸入框，屬性仍在畫面外](before-0.png) | ![標題下可見優先級、日期、負責人與標籤，點 Write 即可撰寫](after-0.png) |
| 50 則 | ![畫面下緣顯示留言已達上限，仍看不到日期與負責人](before-50.png) | ![保留相同的屬性位置，Comments 顯示 50，隱藏撰寫按鈕](after-50.png) |

## 驗收結果

| 操作 | 結果 |
| --- | --- |
| 開啟短標題卡片 | 兩種留言數下都能完整看到 High、Jan 4 – 8, 2027 UTC、Alex 與留言數，無須捲動。 |
| 點日期、負責人與優先級 | 可展開日期編輯器再取消。移除 Alex 後顯示 Unassigned，把 High 改為 Low，模擬器確認兩項變更都已儲存。 |
| 點 **Write**，輸入後收合 | 輸入框直接取得焦點。用 Enter 啟動 **Resume draft** 後，[原文與焦點都保留](draft.png)。在輸入框按 Esc 可收合並回到留言按鈕。 |
| 將同一張卡片從手機切到 [1440 × 900 桌機](desktop.png)再切回 | 桌機左側是描述、待辦與留言，右側是屬性。切回手機後點 **Comments** 仍可看到草稿。關閉卡片或重新載入不保留草稿。 |
| 展開 50 則留言 | 看到上限提示及完整的 50 則留言，第 50 則排在最前面。仍可[刪除自己的留言](../comments/README.md)。 |

卡片詳情和日期編輯器都使用 UTC。範例截止時間為 1 月 8 日 17:00 UTC，臺灣時間已是 1 月 9 日。這份驗收的桌機對照圖背景仍依本地日期顯示，後續調整見 [P1－09 日期格式與時區說明](../schedule-dates/README.md)。

## 測試範圍

[瀏覽器測試](../../../tests/browser/collaboration.spec.cjs)另以 Classic、Pixel、Soft 搭配 Light、Dark、Auto 檢查 320 × 740、740 × 360、1440 × 900 的卡片寬度與關閉按鈕，並在 320 px 檢查三項屬性與留言入口。另有[留言焦點與草稿測試](../../../src/pages/Project/components/detail/Comments.test.tsx)及[跨年與缺少日期測試](../../../src/pages/Project/components/detail/Time.test.tsx)。

本機通過 ESLint、型別檢查、141 項單元測試、正式版建置與 35 項瀏覽器測試。手機尺寸由瀏覽器模擬，尚未在實機或正式站複驗。
