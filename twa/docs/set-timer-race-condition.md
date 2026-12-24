# [2026-12-24] `setTimer` 同時開啟 YouTube 時發生競態（Race Condition）問題紀錄

## 問題現象

呼叫 `ClockActions.setTimer` 並帶入外部 URL（例如 YouTube）時，很高機率會**先開啟 YouTube App**，等到一段時間後**切換回本 App**，計時器才開始倒數。

## 原因分析

1. **`context.startActivity()` 是非同步的**

   - `startActivity(timerIntent)` 只是將啟動請求交給 Android 系統（`ActivityTaskManagerService`）排程後立刻 return，不會等待時鐘 App 完成進程啟動或執行 `onCreate()` / `onResume()`。
   - 緊接著下一行呼叫 `onOpenUrl?.invoke(url)`，會在極短時間內再送出開啟 YouTube 的跳轉，兩個 Activity 轉場互相搶前景。
2. **呼叫端 `skipUi` 預設皆為 `false`**

   - 雖然 `ClockActions.setTimer` 參數預設值寫 `true`，但 `AndroidBridge.kt` 與 `ClockTriggerActivity.kt` 解析參數時預設都落在 `false`，導致時鐘 App 需要把自己的 Activity 帶到前景才啟動計時。
3. **`ClockTriggerActivity` 立刻 `finish()`**

   - `ClockTriggerActivity` 在呼叫 `launchSetTimer(uri)` 後若立刻 `finish()`，會提早結束轉發用 Activity，干擾後續跳轉流程。
4. **Android 11+ Package Visibility**

   - `AndroidManifest.xml` 的 `<queries>` 原本沒有宣告 `android.intent.action.SET_TIMER`，在部分裝置或時鐘 App 組合下可能導致 `resolveActivity()` 回傳 `null`。

## 實機測試發現：`FLAG_ACTIVITY_NEW_TASK` 的副作用

初版修正曾將 `timerIntent` 一律加上 `Intent.FLAG_ACTIVITY_NEW_TASK`，結果實機測試時遇到新的現象：

- **第一次打開 App 時，有時會先跳出時鐘的 Timer UI，必須按 `<` 返回鍵後才會跳轉到 YouTube。**
- **原因**：
  1. 加上 `FLAG_ACTIVITY_NEW_TASK` 後，Android 會依時鐘 App 的 `taskAffinity` 執行完整的 Task 切換；若時鐘 App 已有既有 Task（或冷啟動時新建 Task），就算帶了 `EXTRA_SKIP_UI = true`，也很容易把 Timer UI 拉到前景。
  2. 一旦 Timer UI 蓋住畫面，`WebViewActivity` 退到背景（`onPause`）；`500ms` 後執行的 `webView.evaluateJavascript("window.location.href=...")` 會在背景暫停／受 Android 10+ 背景啟動限制（BAL）影響，直到按 `<` 返回讓 `WebViewActivity` 回到前景（`onResume`）才繼續觸發 YouTube 跳轉。
- **修正**：恢復 `if (context !is Activity) { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }` 判斷。
  - 當 `context` 是 `Activity` 時，時鐘 App 的無畫面中繼 Activity（trampoline）會直接在目前 Task 內靜默建立計時器、顯示左上角 badge 後結束，不觸發切換至時鐘 Task。
  - 當 `context` 不是 `Activity`（如 `Application`、`BroadcastReceiver`）時，仍保留 `FLAG_ACTIVITY_NEW_TASK` 避免拋出 `AndroidRuntimeException`。
- **結果**：實機驗證流暢，左上角先出現 timer badge，接著順利跳轉到 YouTube，未再跳出 Timer UI。

## 最終修改內容

1. **`app/src/main/java/ClockActionHelper.kt`**

   - 保留 `if (context !is Activity) { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }`（不再無條件加 `NEW_TASK`）。
   - 新增 `parseSkipUi(rawSkipUi: String?, defaultValue: Boolean = true)`，統一處理 `"true"` / `"false"` / 缺省或空白值，預設回傳 `true`。
   - 新增 `openUrlDelayMs: Long = 500L` 與 `onComplete: (() -> Unit)? = null`：
     - 當 `timerLaunched && skipUi` 為 `true` 時，透過主執行緒 `Handler.postDelayed` 緩衝 `500ms` 再執行 `onOpenUrl` 與 `onComplete`，讓時鐘 App 有時間先完成背景處理。
     - 若未成功啟動時鐘 App 或明確指定 `skipUi = false`，則不延遲（避免 `skipUi = false` 時時鐘 UI 搶到前景後，延遲的 `startActivity` 遭 BAL 阻擋）。
2. **`app/src/main/java/com/yescirculation/nonblockinglife/bridge/AndroidBridge.kt`**

   - `nbl:set-timer` 與 `openUrlByHost` 的 `set-timer` 分支皆改用 `parseSkipUi(...)`，預設為 `true`。
   - 移除不再使用的 `java.lang.Boolean.parseBoolean` import。
3. **`app/src/main/java/com/yescirculation/nonblockinglife/ClockTriggerActivity.kt`**

   - `skipUi` 改用 `parseSkipUi(...)`，預設為 `true`。
   - 在 `set-timer` 分支改透過 `onComplete` 延後呼叫 `finish()`，並於 `onOpenUrl` / `onComplete` 加上 `!isFinishing && !isDestroyed` 檢查，避免在 Activity 結束後才開啟 `WebViewActivity`。
4. **`app/src/main/AndroidManifest.xml`**

   - 在 `<queries>` 新增 `<action android:name="android.intent.action.SET_TIMER" />`。

## 學習與日後檢查重點

- **多個 Intent 連續跳轉**：`startActivity()` 不保證前一個 App 已經處理完成。若前一個動作支援無 UI 模式（如 `EXTRA_SKIP_UI = true`），優先開啟並搭配短暫緩衝；若需從背景延遲啟動 Activity，務必留意 Android 10+ 的 BAL（Background Activity Launch）限制。
- **慎用 `FLAG_ACTIVITY_NEW_TASK`**：對支援 `EXTRA_SKIP_UI = true` 的外部 Intent（如 `ACTION_SET_TIMER`），在 `Activity` context 下**不要**無條件加 `NEW_TASK`，否則容易觸發 `taskAffinity` 切換而意外把對方 App 的既有 UI 拉到前景；只需在 `context !is Activity` 時加上即可。
- **WebView 背景導航行為**：透過 `window.location.href` 觸發 `shouldOverrideUrlLoading` 跳轉外部 App 時，若畫面被其他 Activity 覆蓋而進入背景，跳轉可能會延後到返回前景（`onResume`）才執行。
- **Trampoline Activity 生命週期**：像 `ClockTriggerActivity` 這種只負責轉發的 Activity，若內部有非同步延遲操作，必須等 callback 執行後再呼叫 `finish()`。
- **調整延遲時間的時機**：若在效能較弱的裝置或冷啟動特定時鐘 App 時仍有搶前景現象，可調整 `ClockActions.setTimer` 的 `openUrlDelayMs`（例如 `500L` → `800L`）。
- **外部參數預設值一致性**：輔助函式的預設參數（`skipUi = true`）若呼叫端每次都明確傳值（如 `parseBoolean(null)` → `false`），實際上會覆蓋掉預設值，統一抽出 `parseSkipUi` 可避免此類不一致。

> 備註：`app/src/main/java/ClockActionHelper.kt` 中 `if (context !is Activity)` 上方的舊註解（`// 一律加上 NEW_TASK...`）已與最終程式碼不符，日後整理時可一併更新。
