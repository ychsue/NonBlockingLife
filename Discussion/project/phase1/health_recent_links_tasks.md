# Health Phase 1：最近紀錄、連結與待辦

## 本次作業

- 新增狀況時，以 Episode 建立時間由近到遠顯示最多五個不重複名稱，
  不足時依序補上頭痛、肚子痛、喉嚨痛、疲倦；既有同名 Active 檢查不變。
- Episode 與各筆 Observation 可分別儲存、編輯多個連結，支援純網址或
  `ExternalA` 相容的 Markdown（包括相對連結）。圖片預覽須由使用者主動開啟。
- 結束與重新開啟的 Observation 可修改連結，但不修改狀態轉換歷史。
- Markdown 匯出預設不含連結欄位，可自行勾選；備註內的文字仍會匯出。
- Episode Detail 預設將想法記入 Inbox，可再由 Inbox 移至其他分類；
  也可直接建立 Task Pool 或 Micro Tasks 待辦，並選擇是否立即中斷並開始。
  URL 包含回到該 Episode 的 Markdown deep-link；點擊時不會自動結束待辦。

## 隱私與限制

- Episode、Observation 及其連結仍只儲存在本機；Task 名稱與 URL 則依既有
  Task 同步設定處理。連結只能在具有該 Episode 的裝置上開啟。
- 一般 JSON／Markdown 備份不包含健康紀錄；單筆 Markdown 匯出不是可還原備份。
- 連結或圖片可能需要外部網站權限；點擊或預覽會向該網站發出請求。
  圖片預覽不是上傳或備份功能。
