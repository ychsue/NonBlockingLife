# 當警告⛔使用時間超過預期，如何警告使用者？

## [2026-12-17] ychsue

在 [SelectionCacheTable.tsx](/pwa\src\components\tables\SelectionCacheTable.tsx) 當中，您會看到，當 TaskPool 裡有項目的 `score < 10` 時，且有⛔標記，會有 `line-through` 的樣式。提醒使用者避免繼續這個action。
比方說發脾氣、玩電玩等，多了就非好事，這類行為或任務，使用者就可以用⛔來提醒自己注意。
然而，我自己在使用時，我時間久了會有點近乎無視他，還是照樣執行。

所以，這裡我自問自己一個問題，為何我自己會想要將某些行為標記為⛔，應該是有個目標或者夢想在驅使我，希望自己不要偏離這個方向。
所以，我想說，若能在 `score < 10` (我可能改為 < 5 吧) 且有⛔標記時，我就先有一個類似 [GlobalDialog.tsx](/pwa\src\GlobalDialog.tsx) 或 [BaseDialog.tsx](/pwa\src\components\tables\BaseDialog.tsx) 的彈窗，緩緩逐字顯示 **夢想** 或者外加該項目的 **note**，提醒自己不要偏離目標。
然後，在那裏可以選擇編輯**夢想**或該項目的**note**，大部分是取消要做的，只有一個按鈕可以繼續跳到正常的準備開始流程。

您覺得這個構想如何？先討論即可。

## [2026-12-17] MAI Code 2 預計設計方向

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

## [2026-12-17] ychsue 補充

謝謝您，功能都有到，Supabase 也看到更新。現在，我們來優化使用者體驗看看，首先，這個 Dialog 我建議變成一個 .tsx ，這樣，我們也好維護他，其他的 [SelectionCacheTable.tsx](pwa\src\components\tables\SelectionCacheTable.tsx) 的 Dialogs 不一定現在要移，但是，因為這個 StopWarning 的Dialog 想要對他做一些手段，若全寫在 SelectionCacheTable.tsx 裡面，會比較難維護與擴充。
由於⛔是使用者自己設的，他應該就是希望少花更多的時間在上面，提醒自己不要偏離目標。
現在的並沒有甚麼不對，但是，人們一眼看到這麼多的訊息，其實很容易全都忽略掉，而直接按 `我仍要繼續`。
因此，我想說有沒有可能做得像 PowerPoint 的動畫？比方逐個出現，夢想和該項目的提醒，可能縮放出現(雷電？開玩笑的😅)，比方按🖋️，就改顯示 `textarea` 讓使用者編輯？若沒有值，則顯示預設的提示文字，提醒使用者填寫或者給予夢想的參考？
您覺得呢？

## [2026-12-17] MAI Code 2 警告 Dialog UX 優化

- 將 Stop Warning 獨立為 `StopWarningDialog.tsx`，`SelectionCacheTable` 只保留觸發、載入與儲存職責，方便未來擴充動畫或確認規則。
- 對話框依序呈現：標題與說明、人生方向、項目提醒、操作按鈕；每段使用短時間淡入與輕微縮放，避免一次出現大量資訊。
- 「我仍要繼續」延後約 0.7 秒才啟用，降低第一眼直接略過提醒的機率，但不加入過長強制等待。
- 預設為閱讀模式；點擊 🖋️ 才切換成 `textarea`，減少表單感，也讓提醒內容更容易閱讀。
- 尚未填寫時，顯示引導問題，而不是單純空白；內容仍由使用者自行填寫，避免系統代替使用者決定人生方向。
- 遵守 `prefers-reduced-motion`，開啟減少動畫時直接顯示內容，並立即啟用操作。
- 動畫參數、空值文案與未來冷卻／門檻規則分層管理；Supabase 同步格式與既有 `global_settings.life_goal` 不變。
