# 讓原本的 url 變成可以輸入 markdown 形式的 multi urls

## [2026-12-21] ychsue
由於原本 [schema.ts](/pwa\src\db\schema.ts) 裡面的 tables 的 items(InboxItem, TaskPoolItem, ScheduledItem, SelectionCacheItem, MicroTaskItem, ResourceItem) 裡面的 url 欄位都是單一的字串。
原本的想法也很合理，每個任務通常只會對應到一個 URL，但是，實際使用了一段時間後，比方說在不同平台，我使用 `vscode://file/...` 打開本地檔案，在 Linux 與在 Windows 上的路徑格式不同，導致我需要給兩個路徑(還要加上對應的文字說明)，又或者比如我希望使用 Notion 來當作喚醒使用者記起來上次做到哪，但是， Notion 不接受 `vscode://file/...` 這種 URL，所以，以上兩種情況我都需要讓這個 url 不僅可以只有一個，還可以是 urls 的形式，也就是多個 URL。
1. 如果以使用上來講，首先是使用者輸入一個task 的資料時，原本就已經有 url 欄位，再多一個 urls 的欄位好怪，但是改 schema 的欄位名會影響到已經使用的使用者，因為 Supabase 上面是使用 `url` 這個欄位名的。
2. 所以，假設繼續使用 `url` 這個欄位名，除非讀到 `[...](...)` 這種多個 URL 的格式，否則就當作單一 URL 來處理。
3. 對於 PWA 而言，當有多個 url 時，原本的打開，可能改成跳出一個 Dialog 或者 dropdown 或甚麼的，讓使用者選一個開啟即可。
    - 如果是在 [SelectionCacheTable](/pwa\src\components\tables\SelectionCacheTable.tsx) 的`結束任務對話框`裡面，則條列出這些 url 的 ExternalA，就算是一個也顯示一個，名字太長就...截斷。
    - 這樣，使用者就算是在 PWA，執行了後，就可以手動自己手動一個個執行想要的 url 了
4. 單個 url 當然就繼續盡量使用舊的方式，但是當判讀出是 urls 時，就需要改變方式了。
   - 我查了一下，主要應該是 [openExternalHref 在 /pwa\src\utils\shortcutUtils.ts](/pwa\src\utils\shortcutUtils.ts) 被影響到。
5. 所以，我想到現在有兩種走法，如果您有更好的，歡迎提出：
    1. openExternalHref 這個函式改成可以接受多個 URL，然後傳給host (有 Windows, Android, Linux 等平台) 來處理，壞處是得更新後才能使用。
    2. 在 PWA 端自己處理多個 URL 的情況，像是跳出 Dialog 或 dropdown ，或者就是修改比如那個結束任務對話框讓使用者選擇，openExternalHref 只處理單個 URL，就不傳多個給他，若PWA那裏有多個 url ，就只傳第一個給他，好兼容舊的。

您覺得呢？請先討論即可。謝謝。

## [2026-12-22] Copilot (MAI Code 2)實作摘要

已採用「PWA 解析與選擇，host 永遠只收到單一 URL」的方案：

- 保持所有資料表的 `url` 欄位與 Supabase 欄位名不變。
- `url` 仍可輸入單一 URL；也可輸入 Markdown links，例如：

  ```markdown
  [Windows](vscode://file/C:/repo/task.md)
  [Linux](vscode://file/home/user/repo/task.md)
  [Notion](https://www.notion.so/...)
  ```

- 原本的 `ExternalA`、各表格 URL 按鈕與 Selection Cache 連結會自動共用解析邏輯；單一 URL 維持直接開啟，多個 URL 會顯示選擇 Dialog。
- 任務開始時，多 URL 會先由使用者選擇；最後只把選定的一個 URL 傳入計時器或 host。
- 結束任務對話框會列出目前任務的 URL；多個 URL 會各自顯示一個可截斷標題的 ExternalA。
- 合法的自訂 scheme（如 `vscode://`、`googletranslate://`、`obsidian://`）不受白名單限制；只拒絕 `javascript:`、`data:`、`vbscript:`、`blob:`、`about:` 等明確危險 scheme，以及不合法格式。
- Dashboard 增加選填的 `url`，讓 running task 資訊可保留來源 URL；不需要進行 Dexie schema migration。
- Desktop 的 `ExternalUriPolicy` 改成「只擋危險／內部 scheme」，並另擋 `file:` 與 `nonblockinglife:`。

驗證：

- PWA 的 URL parser 共 9 個測試通過。
- PWA production build 通過。
- Desktop policy 測試共 13 個通過。

## [2026-12-23] Copilot 使用說明補強

- Inbox、Task Pool、Scheduled、Micro Tasks、Resource 的桌面表格 URL 欄位改為可多行編輯。
- URL 欄位保留 `URL` 名稱，placeholder 改成 `URL 或 [名稱](URL)`，避免誤導為僅能輸入 HTTP 網址。
- EditDialog 在 URL 欄位下方加入三語提示，說明單一 URL 與每行一個 Markdown 連結的格式。
- Inbox、Task Pool、Scheduled、Micro Tasks、Resource 與 Selection Cache 的中／英／日說明文件都加入格式範例及多連結行為。
- Selection Cache 的說明另外補充：含有 👉 的任務在啟動多 URL 時會先選擇，結束任務對話框則可逐一開啟全部連結。

---