# 協作指引

- 回覆與維護文件使用臺灣繁體中文。
- 修改前先閱讀 `docs/git-flow-and-spark-recovery.md` 與 README。
- 功能分支從 `develop` 建立，PR 回 `develop`，驗收後再由 `develop` 合入 `main`。不要直接推送到 `main`。
- 程式碼或操作方式有變更時，同步維護 README；涉及規則時更新規則測試與部署順序。
- 維持 Firebase Spark，不以恢復功能為由連結計費帳戶、公開 users 集合或恢復全庫讀寫。
- 分開報告本機驗證、PR 狀態與正式部署狀態，不把本機成功描述成線上已修復。
- 每個可獨立驗證的修正完成後，及時建立小型 commit，避免累積大量未提交異動。
