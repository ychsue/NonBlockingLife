# 當警告⛔使用時間超過預期，如何警告使用者？

## [2026-12-17] ychsue
在 [SelectionCacheTable.tsx](/pwa\src\components\tables\SelectionCacheTable.tsx) 當中，您會看到，當 TaskPool 裡有項目的 `score < 10` 時，且有⛔標記，會有 `line-through` 的樣式。提醒使用者避免繼續這個action。
比方說發脾氣、玩電玩等，多了就非好事，這類行為或任務，使用者就可以用⛔來提醒自己注意。
然而，我自己在使用時，我時間久了會有點近乎無視他，還是照樣執行。

所以，這裡我自問自己一個問題，為何我自己會想要將某些行為標記為⛔，應該是有個目標或者夢想在驅使我，希望自己不要偏離這個方向。
所以，我想說，若能在 `score < 10` (我可能改為 < 5 吧) 且有⛔標記時，我就先有一個類似 [GlobalDialog.tsx](/pwa\src\GlobalDialog.tsx) 或 [BaseDialog.tsx](/pwa\src\components\tables\BaseDialog.tsx) 的彈窗，緩緩逐字顯示 **夢想** 或者外加該項目的 **note**，提醒自己不要偏離目標。
然後，在那裏可以選擇編輯**夢想**或該項目的**note**，大部分是取消要做的，只有一個按鈕可以繼續跳到正常的準備開始流程。

您覺得這個構想如何？先討論即可。

## [2026-12-17] 預計設計方向

### MVP

1. 當 `SelectionCacheItem` 的標題包含 `⛔`，且 `score < 10` 時，使用者點擊後先開啟警告對話框，不直接進入原本的開始任務流程。
2. 警告內容由兩層資料組成：
   - `TaskPoolItem.note`：該項目專用的具體提醒。
   - `global_settings` 的 `life_goal`：跨平台同步的人生目標或夢想。
3. 使用者可以在警告對話框編輯這兩段文字，並選擇：
   - 取消，不開始任務。
   - 只儲存提醒。
   - 繼續，儲存提醒後進入原本的開始任務流程。
4. 第一版不加入逐字動畫或等待時間，避免警告出現後又變成習慣性關閉的障礙。

### 資料與擴充方式

- `global_settings` 使用穩定 key，例如 `life_goal`。
- value 採含版本的 JSON，初版可為 `{ "version": 1, "text": "..." }`；未來可加入提醒語氣、顯示頻率、圖示等欄位，而不需要重建資料表。
- 讀寫 `global_settings` 集中在獨立 helper，將本地 `value`、遠端同步格式與 `change_log` 細節隱藏在 UI 之外。
- 觸發規則集中成獨立函式。MVP 使用固定門檻 `score < 10`，未來再擴充為全域門檻、單項門檻、冷卻時間或使用次數限制。
- 第一階段支援 `task_pool` 的 `note`，並沿用相同介面支援 `scheduled.note` 與 ICS 的 `description`；沒有備註欄位的來源只顯示禁用的提醒欄位。

這一版先驗證「提醒內容是否真的有幫助」，之後再根據實際使用情況調整介入頻率與表現方式。
