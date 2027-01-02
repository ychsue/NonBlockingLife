# Journal

## [2027-01-02] PWA v4.1.2 發布，加入刪除的功能，以下整個 health 模組謝謝 MAI Code 2, MS 365 Copilot 與 Gemini 的協助

## [2026-12-31] 初步phase 1 能動，但還要經過使用，來決定怎樣才好用
[17:07] 完成多國語系支援
[20:37] 準備發布 PWA v4.1.1
[22:46] 做點微調 PWA v4.1.1

## [2026-12-30] 準備開始實作 health 模組 MVP
[11:15] 先 commit phase0
[15:03] 初步顯示整個 health 的運作
[17:17] [x] bug 修正 ProjectTreeView 的拖放邏輯，修正 touch drag 的判斷條件。
[17:44] [x] ProjectTree 在選取後儲存變更，雖然選取的都有出現，但是，有時，再進去看那個 tree 還是舊的

## [2026-12-26] 開始設計 health 模組
[2026-12-29] [第一輪討論](Discussion/project/loop1/discussion_20261228_health_mvp_loop1_synthesis.md)

## [2026-12-24] 設定好 Multi-urls ，(謝謝 MAI Code 2) 與 Android 計時器有時不出現的問題 (謝謝 Antigravity)
1. 說明加上去了 (PWA v3.3.3)
2. 在 Antigravity 的幫助下，修改了 Android 計時器有時不出現的問題

## [2026-12-20] 終於可以在 Flathub 上讓人下載了，所以更新一下到 PWA v3.3.2

## [2026-12-17] 討論警告⛔的設計與實作
1. 由於會想要禁止在某個活動或任務狀態太久，應該都有其原因，想說能提醒回想起，可能有助於慣性地進入該狀態。
[討論警告⛔的設計與實作](Discussion/discussion_20261216_warning⛔.md)
2. 討論了 StopWarningDialog 的動畫延遲與顯示順序，決定加入動畫與編輯功能，以提升使用者體驗。

## [2026-12-15] desktop v3.2.2 已經在 Windows 和 Linux 簡單測試，也將.yml 配置檔同步更新。

## [2026-12-14] 暫時設定desktop版本至 3.3.2，Windows 11 端對齊完畢
1. 這裡在Windows 11 上測試，在加上一些修改後，看來 Windows 11 系統沒受到影響，準備再回去 Linux 搞定剩下的

## [2026-12-12] 這個 commit 可能未來可以忽略，看情況，因為多了個 FreeDesktopApplicationService.cs 來處理 Freedesktop 的應用程式服務。
雖然DBus 通，但是按 Action center Notification 的按鈕 還是 busy cursor

## [2026-12-11] 加上 XdgNotificationService 
需要測試一下使用體會一陣子
[16:32] 目前都很好，只差按了 SystemNotification 的按鈕後，游標會變成迴圈樣一段將近一分鐘的時間。

## [2026-12-11] 修正 Wayland WebKit 問題
1. 在升級到 Ubuntu 26.04 後，發現 WebKit 在 Wayland 下的 viewport 計算有問題，需要透過多次 resize 事件來修正。
   * 原本使用 X11 好像正常，但後來發現也不正常，只好由 C# 來解決，透過在 `LayoutUpdated` 事件中多次觸發 resize 事件來修正，原因也大致寫在裡面，也許未來人們會修正這個問題，然後就不再需要這個補強了。
      - 如果沒有 PWA 進去， Ratio =1, 但是，有PWA之後，Ratio 常常是 2 開始，只好每隔一秒 resize，直到 Ratio 接近、甚至等於 1 為止。
   * [MainWindow.axaml.cs](desktop/src/Nbl.Desktop/MainWindow.axaml.cs) 修正了 Wayland WebKit 問題，透過觸發多次 resize 事件來確保 WebKit 正確計算 viewport。原本是透過 `Opened` 事件處理，但後來發現，隨便手動拉動視窗都有可能出問題，因此改為在 `LayoutUpdated` 事件中處理。
   * 然後，隔 1s 才改變 Width，確保 WebKit 有足夠時間重新計算 viewport，不然會一直閃。
2. 原來，除了 `#if WINDOWS` 有效，若需要 `#if LINUX` 或 `#if MACOS`，則需要在 `.csproj` 中加入對應的條件編譯符號，例如：
   ```xml
   <PropertyGroup Condition="$([MSBuild]::IsOSPlatform('Linux'))">
       <DefineConstants>LINUX</DefineConstants>
   </PropertyGroup>
   <PropertyGroup Condition="$([MSBuild]::IsOSPlatform('OSX'))">
       <DefineConstants>MACOS</DefineConstants>
   </PropertyGroup>
   ```
   * [AudioPlayers.cs](desktop/src/Nbl.Desktop/AudioPlayers.cs) 試著不使用 `#if ...` 來分，而改用 Registration 的方式來註冊不同平台的音效服務。
   * [Nbl.Desktop.csproj](desktop/src/Nbl.Desktop/Nbl.Desktop.csproj) 中則使用 `<Compile Remove>` 的方式，將沒有要引入的 AudioPlayer 實作排除，避免在不需要的平台上編譯。
   * [GStreamerPlayer.cs](desktop/src/Nbl.Desktop/Players/GStreamerPlayer.cs) 為 Linux 平台的音效實作，使用 GStreamer 來播放音效。像這個，當這個 C# 有被 include 時，自動就會將 AudioPlayerFactory 註冊對應的實作，也因此 `AudioPlayers.cs` 不需要再額外判斷平台。

## [2026-12-05] 初步測試 Mac 上的安裝與初步修正
在多安裝 `VideoLAN.LibVLC.Mac` 後就有聲音了。
使用
``` bash
dotnet publish src/Nbl.Desktop/Nbl.Desktop.csproj -c Release -r osx-arm64
```
即可安裝。

## [2026-11-29] 完成aarch64 flatpak 新的測試與修正一些錯誤

## [2026-11-28] 準備在 Azure 上測aarch64 flatpak 的部分

## [2026-11-26] 更新版本至 NBL-3.3.1
1. [index.ts](pwa\src\i18n\index.ts) 多了 `useTWithKeyLocaleMaps`，這個是以 key 為索引，對應不同語系的翻譯映射。這樣比較不會漏掉語言。
2. [BridgeDispatcher.cs](desktop\src\Nbl.Bridge\BridgeDispatcher.cs) 當傳進來的 url 剛好是 baseUrl開頭，若該url沒有 query時，應該改用外部瀏覽器，不然會導致WebView無法退回主頁的窘境。
3. [WebViewActivity.kt](twa\app\src\main\java\com\yescirculation\nonblockinglife\WebViewActivity.kt) 與 [AndroidBridge.kt](twa\app\src\main\java\com\yescirculation\nonblockinglife\bridge\AndroidBridge.kt) 謝謝 MAI Code 2 的協助，總算能同時解決如果此App尚未打開就 share 會失敗與一旦翻轉手機就會一直執行share的action的問題，請看 [discussion_multi_share_problem.md](Discussion\cross_platform\discussion_multi_share_problem.md) MAI Code 2 的分析與解決法，謝謝。
4. 在 Android 上，發現 `window.open` 不打開， `com.android.chrome` 則會讓 YouTube, Line 等都會先在 Chrome 開啟，所以，最後還是改成使用 `window.location.href` 來開啟連結。

## [2026-11-24] 加上顯示現在所在Runtime與建議安裝 Native 的頁面
1. [RuntimeBadge.tsx](pwa\src\components\Runtime\RuntimeBadge.tsx) 用來顯示目前所在的 Runtime 與建議安裝 Native 的頁面。

## [2026-11-24] 能在 RPi 3B 上跑與 bug fix
1. [BridgeDispatcher.cs](desktop/src/Nbl.Bridge/BridgeDispatcher.cs) 的 `GetAbsoluteUri` 有錯，已經修正。
2. 順便改進 iPhone Shortcut `NBL_Timer`，讓它也能連動。
3. 準備把測試 aarch64 的程式碼放在 `feature/flatpak` 分支上，方便 petershh 幫忙測試。

## [2026-11-23] 為了 flatpak 做了一些調整看看有沒有效
將 test-flatpak-arm64.yml 在 branch feature/flatpak 上測試，確認 flatpak 在 aarch64 架構下能正常建置與執行

## [2026-11-23] linux 上修改 OpenExternal 後測試正常
- [DesktopHost.cs](desktop/src/Nbl.Desktop/DesktopHost.cs) 裡面修改了 OpenExternal 的實作，讓它在 Linux 上也能正常使用。（flatpak 測過也正常）

## [2026-11-22] 重構 BridgeDispatcher 與相關模組
1. 根據 MS Copilot 的建議，重構 BridgeDispatcher，將解析來源格式與執行業務邏輯分離，並引入 Parser、Request 與 Executor 模組。
2. BridgeDispatcher 現在只負責將請求分派給對應的 Executor，解析請求的工作則交給各個 Parser 模組處理。[與MS Copilot討論後結論](Discussion\cross_platform\discussion_refine_cs_dispatcher.md)
3. 多了 `ExecuteJS` 的功能，用來透過 `_host` 在 BridgeDispatcher 中執行 JavaScript 代碼。
4. 讓 [vite.config.ts](pwa\vite.config.ts) 在問安裝PWA時，會變成連到 Play 商店或 MS Store。
5. Kotlin 的部分，得等這批上線才能測


## [2026-11-18] 讓url 也可以是此 APP 的 API 參數，多 `?open_external=true` 就能強迫他一定使用外部瀏覽器
1. [DesktopHost.cs](desktop\src\Nbl.Desktop\DesktopHost.cs) 多加了 `ExecuteJS` 的宣告，由 [MainWindow.axaml.cs](desktop\src\Nbl.Desktop\MainWindow.axaml.cs) 實作。
   * 測試結果是，[BridgeDispatcher.cs](desktop\src\Nbl.Bridge\BridgeDispatcher.cs) 加了 `NavigateTo` ，然後利用 ExecuteJS 來送出 `postMessage`。
2. [GuidePage.tsx](pwa\src\components\GuidePage.tsx) 中，將所有指向外部網頁的連結都加上 `?open_external=true`，以確保在 PWA 中一定使用外部瀏覽器開啟。
3. [ExternalA.tsx](pwa\src\components\ExternalA.tsx) 中，對於加了 `?open_external=true` 的連結，會強制使用外部瀏覽器開啟。
4. [useTwaRpc.ts](pwa\src\hooks\useTwaRpc.ts) 中，新增了接收來自host 的訊息的功能，目前只有 `nbl:url-action`。
5. [useUrlAction.ts](pwa\src\hooks\useUrlAction.ts) 中，修改了 `handleInterruptAction`，讓它可以接收 `onSuccess` 與 `onError` 回呼，並在適當的時候呼叫。並且在 `executeUrlActionFromUrl` 中傳入這些回呼。
6. [NativeBridge.ts](pwa\src\native\NativeBridge.ts) 中，將 `negotiateHello` 的預設時間拉長成15000，因為測試 1500在測試時會壞掉。

## [2026-11-17] 已經測了 Windows，要再測 Linux 與 Android
1. [shortcutUtils.ts](pwa\src\utils\shortcutUtils.ts) 中，讓他所送的參數中，含有 url 可以在計時器開始後，原生端可以接著打開相關的網頁。
2. 在 Avalonia 端，[BridgeDispatcher.cs](desktop\src\Nbl.Bridge\BridgeDispatcher.cs) 讓他能讀入 url 這個 parameter ，然後再打開預設瀏覽器

[17:50] 以下的修改是因為url 會被記憶而出問題與 Android 可能出現重複呼叫的窘境。
3. [shortcutUtils.ts](pwa\src\utils\shortcutUtils.ts) 修改了預設的 shortcutConfig 取得方式，改為使用 _.cloneDeep，避免參數被記憶在全域變數裡面。
4. [ClockTriggerActivity.java](twa\app\src\main\java\com\yescirculation\nonblockinglife\ClockTriggerActivity.java) 在跳去開啟相關行動 App 時，加入了延遲，避免重複呼叫的問題，因為若該 intent 或 url 失效，可能會導致重複嘗試開啟，然後就瘋狂的加計時器。
5. [taskFlow.ts](pwa\src\utils\taskFlow.ts) 修改了判斷是否要開啟 URL 的邏輯，避免在 URL 為空白時誤判，並且強制使用 `!!` 使他變成布林值。

## [2026-11-16] (3.2.5a) 支援在任務中使用 👉 和 URL 同時開啟相關行動 App
[17:45] 做了順序的改變，免得還沒按是否開啟計時器，就跳了開啟相關行動 App 的動作。
[18:27] 採用 GitHub Copilot 的建議看看，讓他們 openExternalHref 有時間差，看看能否治療目前的問題 (不開啟 href)
[20:17] 看來得配合原生端的配合才行。

## [2026-11-14] (3.2.2) move io.github.ychsue.nonblockinglife.metainfo.xml from repo flathub back to this repo. 

## [2026-11-13] (3.2.2) 讓 Avalonia 上的 TimerRow 顯示 Running 狀態為黃色，並且讓Toast Window 可拖曳

## [2026-11-13] bug fix: 新的 Flatpickr 忘了給 data-tour
2. 使用了 `useScrollendThenResize` 來在滾動結束時觸發 resize 事件，這樣，JoyRide 才能正確的抓到scrolled 的元件的位置，才會框對對象。

## [2026-11-12] 試著升級 Android Gradle 等，順便將Splash Screen 變成動畫
1. [nbl_logo_animated.xml](twa\app\src\main\res\drawable\nbl_logo_animated.xml) 這個在 [styles.xml](twa\app\src\main\res\values\styles.xml) 裡面被定義成 theme，好被拿來做 splash screen
   * 搭配 [dot_scale.xml](twa\app\src\main\res\animator\dot_scale.xml) 來做動畫
2. [styles.xml](twa\app\src\main\res\values\styles.xml) 定義了 splash screen 的 theme，並引用了 nbl_logo_animated.xml
3. [nbl_logo.xml](twa\app\src\main\res\drawable\nbl_logo.xml) 是使用 Android Studio 使用 New -> Vector Asset 由 svg 檔產生，文字得使用 inkscape 轉換成路徑才行。

## [2026-11-10] 加了 Avalonia.Wayland 的支援，但 flatpak 還是會自己 fallback x11
沒辦法同時呼叫
``` yaml
--socket=fallback-x11
--socket=wayland
```
然而，呼叫
``` yaml
--socket=x11
--socket=wayland
```
則 flatpak linter 會說
``` json
flatpak run --command=flatpak-builder-lint org.flatpak.Builder repo repo
{
    "warnings": [
        "finish-args-contains-both-x11-and-wayland"
    ],
    "message": "See https://docs.flathub.org/linter for details and exceptions"
}
```

## [2026-11-09] 改用 gst-launch-1.0 來播放 flatpak 音效，他是內建的，完全無須編譯，太棒了，但要試看看

## [2026-11-07] 為了 flatpak 能順利跑過，所作的努力（外加一個bug fix），謝謝 GPT Terra與 Copilot & Gemini：
1. 關於顯示名稱:
   * 在 [desktop/io.github.ychsue.nonblockinglife.yml](desktop/io.github.ychsue.nonblockinglife.yml) 中command 與 ln 要由 NonBlockingLife 改為 io.github.ychsue.nonblockinglife。
   * 名稱要由 [.desktop](desktop/io.github.ychsue.nonblockinglife.desktop) 來定，不然他有可能不曉得執行誰
2. [BassAudioPlayer.cs](desktop/src/Nbl.Desktop/BassAudioPlayer.cs) 由 VLC 改用 ManagedBass，有好處也有壞處
   * 記得先執行 [add_libbass.sh](desktop/add_libbass.sh)，這樣才能Debug
   * 好處是，省下很多 App Size，編譯變快 （因為呼叫 un4seen 的 libbass 與 libbassflac，而無須重編vlc）
   * 壞處是，少支援一些音效格式，還有，我好像變得比較難編譯成功了。
3. [App.axaml.cs](desktop/src/Nbl.Desktop/App.axaml.cs) 當使用 nonblockinglife://show-clock，現在讓它乾脆直接只顯示 ClockWindow，而等 desktop.StartUp 才將mainWindow 派給它，不然會出現透明 MainWindow
4. 該轉去 [GitHub](https://github.com/ychsue/flathub) 測試看看了。

## [2026-11-04] (3.2.2) Bugs 修正: flatpickr 與 InboxTable 移動改良
1. [InboxTable.tsx](pwa/src/components/tables/InboxTable.tsx) 修正了在編輯對話框中移動任務時的邏輯錯誤。
2. [EditDialog.tsx](pwa/src/components/EditDialog.tsx) 多加了 Flatpickr 給 Android 系統。另外，多了 onChangeAll 因為有時需要監聽他的值的變化。
3. [styles.css](pwa/src/styles.css) 調整了 Flatpickr 時間選擇器的箭頭大小與對齊方式，使其在 Android 系統上顯示更為正確。
4. [EditDialog.tsx](pwa/src/components/EditDialog.tsx) Android App 的 WebView 得靠 nbl:hello 判斷。
5. [iOS_cmd_sync.sql](pwa\src\db\supabase\iOS_cmd_sync.sql) 新增了對 iOS 的 supabase 同步命令處理。因為 iOS 上呼叫 PWA 無法帶參數，似乎只能透過這個方式來處理同步。

## [2026-11-01] 準備上傳到 flathup

## [2026-10-31] 能夠使用 c# 模擬，現在發現 ClockWindow 的 TextBox 在 Linux (不只flatpak) 新酷音輸入都會亂掉
[17:51] 準備試看看能否放到 flathub

## [2026-11-01] 優化 OnExitApp，免得因為 window collection 改變而丟出 exception
2. 順便在[Toast.tsx](pwa\src\components\Toast.tsx) 右上角加個x 關閉他。

## [2026-10-31] 為了讓 flatpak 的 supabase push 正常運作，所以，讓他的 push 搬到 c# 來做處理看看
1. [BridgeDispatcher.cs](desktop\src\Nbl.Bridge\BridgeDispatcher.cs) 多了 `nbl:supabase-rpc` 的處理。
2. [SupabaseRpcProxy.cs](desktop\src\Nbl.Bridge\SupabaseRpcProxy.cs) 新增了對 supabase rpc 的代理處理。
3. [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 修改了當 flatpak 時， supabase push 的實作，改為使用 c# 代理處理。

## [2026-10-29] 因為查不出為何 flatpak 裡面 supabase push 會出問題，因此，多加 log 機制到PWA，希望抓出原因
請在實驗區打開顯示`除錯資訊`，並且勾選`除錯模式`。
1. [11:59] 修改 [sw.ts](pwa/src/sw.ts) 讓它直接放行 supabase.io 的 `fetch`看看能否解救。
2. [14:24] 由於 sw.ts 的修改無效，所以，改讓 supabase 的 push多嘗試幾次看看有沒有效。
3. x[15:06] 改善一點點，看看在 pull -> push 間讓它睡一秒看看是否有幫助。
   - 這個更遭
4. [15:47] 改走customFetch看看能否繞過 flatpak 的限制

## [2026-10-28] 終於可以 flatpak 離線編輯了 
- [discussion_flatpak.md](Discussion/cross_platform/discussion_flatpak.md) 在講遇到的困難與解決法。
- [nuget-sources.json](desktop/nuget-sources.json) 少了最後兩個pkg，所以需要自己加入

## [2026-10-27] 試著使用 flatpak，但全沙箱失敗，Supabase的push常常失靈，第一次失靈，要等個幾分鐘才能，然而，這一切在deb的卻是正常的
雖然已經 
1. [yml](desktop/com.yescirculation.nonblockinglife.yml) 先關掉 --share=network
2. [desktop](desktop/com.yescirculation.nonblockinglife.desktop)
3. [build-flatpak.sh](desktop/build-flatpak.sh) 可以編譯自己使用的，但是，supabase 常常無法 push
4. [WindowsPowerManager.cs](desktop/src/Nbl.Desktop/WindowsPowerManager.cs) 讓他在 linux 虛位化，好像還好
5. [MainWindow.axaml.cs](desktop/src/Nbl.Desktop/MainWindow.axaml.cs) 將原本 tray 移到 這上面
6. [App.axaml.cs](desktop/src/Nbl.Desktop/App.axaml.cs) 加入 `IsFlatpak` 來判斷是否使用 flatpak 打包
7. [SyncStatus.tsx](pwa/src/components/SyncStatus.tsx) 因此Linux 的改為10次後才推到 Supabase
8. [build-deb.sh](desktop/build-deb.sh) 可以生成 deb 檔案，倚賴 `desktop/nbl-desktop` 目錄，請自行生成。
9. 使用 `sudo apt remove nbl-desktop` 來解除安裝

a. 使用 `build-flatpak.sh` 雖然能build 成可以跑的，但是
```bash
flatpak run --command=flathub-build org.flatpak.Builder --install com.yescirculation.nonblockinglife.yml >& flatpak.log
```
卻得到錯誤訊息，感覺上 dotnet 抓取有誤，明明有看到他在編譯啊？
b. supabase 常常無法 push


## [2026-10-25] 修正些小錯誤：
1. 注意，出現 JoyRide 的小圓點，也會算 isRunning
2. [SetupSupabaseWizard.tsx](pwa/src/components/SetupSupabaseWizard.tsx) 與 [SetupGASWizard.tsx](pwa/src/components/SetupGASWizard.tsx) 的 modal 視窗擴展到 100vh, 100vw，避免它的大小由他的父元件大小所限制。
3. privacy policy 補強了 Supabase 與 Google Sheets 的同步管理的說明。

## [2026-10-25] 讓專注時避免睡眠
- power ：[WindowsPowerManager.cs](desktop\src\Nbl.Desktop\WindowsPowerManager.cs)

## [2026-10-24] 讓 Startup 與 Protocol 改由 Package.appxmanifest 管理，先用 x64 來發布
所以，需要先判斷是否是 msix，若是的話，就由 Package.appxmanifest 來管理 Startup 與 Protocol。

## [2026-10-23] 更新 TWA 版本號至 NBL-3.2.1，準備發布前測試
[17:32] 已經關聯到 MS Store 了，但是，還有 Registry 的設定方式等需要修改。

## [2026-10-22] 改用新的 Supabase 同步管理方式， 謝謝 Github Copilot (GPT-6 Luna)，他的方法比較好。

## [2026-10-20] 總算解決在Linux裡面垂直滾動的問題了
原來不是scrolling 的命令沒傳過去，而是，GtkWebView 對於 css的解讀與一般瀏覽器不同，導致scrolling的訊號雖然有傳到前端，卻是被css當作該忽略的。謝謝 Copilot Claud。
請見 [explain](Discussion/cross_platform/discussion_20261008.md#copilot-回覆除錯路徑與解法)

## [2026-10-19] 大致讓 Linux 也能像是 Windows 那樣跑
1. [ProtocolRegistration.cs](desktop/src/Nbl.Bridge/ProtocolRegistration.cs) 裡面Linux的部份需要 update-desktop-database 才能使用
2. [App.axaml.cs](desktop/src/Nbl.Desktop/App.axaml.cs) 則是修改在 TrayIcon 那裡 SetRegistered(!isChecked)，原本沒有 !, 也不更新 isChecked, 可能 AI 漏想了吧？
3. [MainWindow.axaml.cs](desktop/src/Nbl.Desktop/MainWindow.axaml.cs) 加入 Linux 專屬防護，並且，那個 Shim 裡面使用了 timeInterval 強制它直到連上前端的 port
4. [shortcutUtils.ts](pwa/src/utils/shortcutUtils.ts) 讓它改用 `nbl:open-external` 來開啟，而非使用 `location.href=`，這種寫法 Linux 下頁面會直接跳轉。
5. 使用 `ExternalA` 結果, 也要考慮 `/NonBlockingLife/.....` 。

## [2026-10-18] 讓 app.manifest 也被 git 到

## [2026-10-17] 讓 dashboard 也加入 supabase 的管理裡面
1. 這樣，就算在不同主機上，也可以接續任務的狀態變化。
2. 做些 NuGet 套件的更新與管理。
3. [16:58] 會播放預設聲音了
4. [18:51] 可以放自己想要播放的鈴聲了，而且，每個鬧鐘與計時器隨時可以調整對應的音效

## [2026-10-15] 改良 ToastWindow、Notification 與 多國語 Localization.cs
1. 改良 ToastWindow，使他可以顯示還剩多少時間，超過會 blink
2. Notification 前端則為了能將 focusTime 傳下來，做了 schema 的修改，不曉得有沒有不小心引進甚麼問題。
3. Notification 後端則
   * [BridgeDispatcher.cs](desktop\src\Nbl.Bridge\BridgeDispatcher.cs) 的 `nbl:notify` 需要多讀取一些欄位
   * 由於前端送來的 id 為 number，因此，多了 [JsonExtensions.cs](desktop\src\Nbl.Bridge\JsonExtensions.cs) 的對應轉換為String的處理。
   * 改造 [ToastWindow.cs](desktop\src\Nbl.Desktop\ToastWindow.cs) 以支援新的通知 schema，並且改吃 ToastOptions，方便日後擴充。
4. 加入多國語 [Localization.cs](desktop\src\Nbl.Desktop\Localization.cs) 提供 `L10n` 支援。

## [2026-10-15] 做出 protocol 與顯示小型時鐘視窗的功能
1. 讓 `nonblockinglife://....` 可以 ShowClockWindow、 SetTimer，而且也能代替本App的URL。
   1. 首先是 protocol 的部分，得讓 [App.axaml.cs](desktop\src\Nbl.Desktop\App.axaml.cs) 處理來自瀏覽器的 `nonblockinglife://` 的連結。
   2. 在 [MainWindow.axaml.cs](desktop\src\Nbl.Desktop\MainWindow.axaml.cs) 處理來自WebView 內部PWA送出的 protocol 的 ShowClock 與 SetTimer 動作與轉譯。這裡利用 `ProtocolUri.Resolve` 來解析 `nonblockinglife://` 的連結。使他只能是 nonblockinglife 或 baseUri 的連結。
   3. 在 [BridgeDispatcher.cs](desktop\src\Nbl.Bridge\BridgeDispatcher.cs) 的 `nbl:open-external` 處理來自 PWA 的 protocol 請求，解析 `nonblockinglife://` 的連結，並根據不同的 action 進行相應的處理，例如 ShowClock 與 SetTimer。若都不是，就開啟外部瀏覽器來連結。
3. 為了能自由選定顯示MainWindow 或 ClockWindow，所以在 [IDesktopHost.cs](desktop\src\Nbl.Bridge\IDesktopHost.cs) 中宣告了對應的方法來顯示不同的視窗。
4. [ProtocolUri.cs](desktop\src\Nbl.Bridge\ProtocolUri.cs) 的 Resolve 負責解析 `nonblockinglife://` 的連結，並將其轉譯為對應的 action，例如 ShowClock 與 SetTimer。
5. 前端 [shortcutUtils.ts](pwa\src\utils\shortcutUtils.ts) 也支援解析 `nonblockinglife://` 的連結，並根據不同的 action 進行相應的處理，例如 ShowClock 與 SetTimer。


## [2026-10-14] 修正一些小問題與優化使用者體驗。還有，思考缺乏的功能。
[12:02] 1. [MainWindow.axaml.cs](desktop\src\Nbl.Desktop\MainWindow.axaml.cs) 讓他由 [Nbl.Desktop.csproj](desktop\src\Nbl.Desktop\Nbl.Desktop.csproj) 來取得 Version。
2. 讓 windows 與 linux 能夠由網頁URL 取得 ics。
3. [ScheduledTable.tsx](pwa\src\components\tables\ScheduledTable.tsx) 讓他 alarms 只使用 exact alarm 那一部份。
4. [useNativeBridge.ts](pwa\src\native\useNativeBridge.ts) 讓他在取得 nbl:hello 就存到 AppStore 裡面。
5. [ExternalA.tsx](pwa\src\components\ExternalA.tsx) 讓在桌面與 PWA 環境下都能正確處理外部連結。

## [2026-10-12] 關閉不必要的 import.meta.env.DEV 判斷 與 起始Avalonia 專案
[08:12] 修正:MainWindow.axaml.cs 現在在 Web.EnvironmentRequested 事件裡,把 UserDataFolder 設成 %LocalAppData%\NonBlockingLife\WebView2 ，這樣， `dotnet ....` 才會使用這個資料夾作為 WebView2 的使用者資料夾。
[16:26] 加入 Alarm 與 Notification，但還有些問題，比如計時器功能還沒有。
[20:30] 有完成小型時鐘視窗的初步實作，鬧鐘與計時器功能已經可以使用。

## [2026-10-11] 試著做成多平台
[16:27] [NativeBridge.ts](pwa\src\native\NativeBridge.ts) 新增了 `NativeBridge` 介面，用於統一 PWA 與原生橋接的呼叫方式。
[18:00] 多增加 `nbl:hello` / `nbl:hello-response` 訊息，用於能力協商。
[18:28] 開始實作 `fetchIcsWithFallback`，依序嘗試 native → 直連 → Supabase Edge Function。變乾淨了。
[18:49] 初始化 Avalonia

## [2026-10-11] (3.1.7) 修正一些bug，提升穩定性。
1. [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 當網路連線失敗，error.message 會被正確捕捉並處理。
2. [SyncStatus.tsx](pwa\src\components\SyncStatus.tsx) 修正了當 pendingChangeLogs.length=0 時的顯示邏輯。
3. 其餘則是補強一些說明與使用者體驗上的細節。

## [2026-10-09] (3.1.6) 透過監聽 pendingChangeLogs 的變化，自動更新 ResourceTable 與 InboxTable 的資料。
1. ResourceTable 與 InboxTable 現在會自動監聽 pendingChangeLogs 的變化，並在資料變更時自動更新。
2. [fetch-ics.ts](pwa\src\db\supabase\fetch-ics.ts) 透過 Supabase 端的 Edge Function，當作proxy來取得 ICS 文件，以避免 CORS的問題。
3. [IcsSourceManagementDialog.tsx](pwa\src\components\ics\IcsSourceManagementDialog.tsx) 透過supabase的 fetch-ics，PWA也可以取得其他日曆系統的 ics 了。
4. [SetupSupabaseWizard.tsx](pwa\src\components\SetupSupabaseWizard.tsx) 增加了 `fetch-ics` 的支援說明。
5. [SyncStatus.tsx](pwa\src\components\SyncStatus.tsx) 只有在按了`設置`按鈕後，才會去測試能否連到 supabase。
6. [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 增加了fetchIcs 函數好藉由 `fetch-ics` 取得 ICS 文件。

## [2026-10-07] 順便把兩個 Sync 的 Wizard 也多國語化

## [2026-10-07] (3.1.5) 多國語化大致完成與修正 Sync 的 bug
1. **bug** 修正了 [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 中的同步邏輯問題，他的 taskId 可能不存在，需要將supabase 上的 task_id 映射到本地的 taskId。
2. 多國語化 *.md 文件與串接到Tables 頁面中。
   * [useMarkdown.ts](pwa\src\hooks\useMarkdown.ts) 多國語化的自訂 hook，用於lazy 取得 Markdown 文件。
3. [SyncStatus.tsx](pwa\src\components\SyncStatus.tsx) 調整了 pendingChangeLogs 的顯示邏輯，改為只顯示需要同步的部分，因為並非所有的修改都要上到雲端。
4. 

## [2026-10-07] 進行多國語化中
1. [styles.css](pwa\src\styles.css) 定義了 safe-min 的全域間距變數，用於避免底部導覽列遮擋內容。他的出現是因為，`.safe-padding-bottom` 修改了整個 padding 的行為，導致需要一個最小安全間距來確保整個 Toast 不會變得太壅擠。

## [2026-10-06] (3.1.4) 增強Supabase 的教學
1. [productTours.ts](pwa\src\components\tour\productTours.ts) 增強了 Supabase 的教學內容。
2. [useProductTour.ts](pwa\src\components\tour\useProductTour.ts) 增加了對自訂 beacon 元素顯示的支援，透過 `useStepTargetReady` 來檢查目標元素是否準備好。
   * 目前尚未使用，未來可能會自訂 beacon 元素的顯示邏輯，透過 `useStepTargetReady` 來確保目標元素已經準備好，一旦準備好，就將beacon 位置定位到目標元素的相對位置。
3. [SyncStatus.tsx](pwa\src\components\SyncStatus.tsx) 多國語化。
4. [Toast.tsx](pwa\src\components\Toast.tsx) 修正可能被底部導覽列遮擋的問題。
5. [ ] [useAlarmQueueWatcher.ts](pwa\src\hooks\useAlarmQueueWatcher.ts) 在 bulkPut 中設法去除重複的(我看不出為何在多國語切換後會出現重複，傷腦筋)。
6. [syncUtils.ts](pwa\src\utils\syncUtils.ts) 多國語化。

## [2026-10-02] (3.1.2) 修正 Supabase 同步邏輯
1. [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 在推送刪除操作時，將 `deleted` 設為 `true` 並更新 `synced_at`，而不是直接刪除資料。
2. [taskFlow.ts](pwa\src\utils\taskFlow.ts) 加入多國語處理，免得都看到中文，使用 `{n}` 作為佔位符，並在顯示時替換為實際的最大值。
3. [cronTask.sql](pwa\src\db\supabase\cronTask.sql) 逗號逗錯地方，已修正。
4. [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 修正了有可能一次送出太多個相同id的 upsert。修正法是自己把相同id的部分，自己先組合好後再送出。

## [2026-10-01] (3.1.1) 加入 supabase 同步選項
1. [icsParser.ts](pwa\src\utils\icsParser.ts) 增加了 `after` 參數給 `getPreviewRuns` 函數，用於過濾指定日期之後的事件。
2. [SyncStatus.tsx](pwa\src\components\SyncStatus.tsx) 增加了對 Supabase 同步選項的支援，包括設定 GAS URL 或 Supabase URL & Key 的界面與邏輯。
   * 讓使用者可以選 gas, supabase 還有 none (不使用任何同步方式) 這三種。
3. 要在 Supabase 上面執行的：
   * [initialize.sql](pwa\src\db\supabase\initialize.sql) 初始化 Supabase 的資料表結構。
   * [icsExportCode.ts](pwa\src\db\supabase\icsExportCode.ts) Supabase 端的 ICS 匯出設定表的 Edge Function。得配合 Supabase 的 Storage 的設定，取名為 `ics-exports`。
   * [cronTask.sql](pwa\src\db\supabase\cronTask.sql) 新增了 Supabase 端的定時任務表結構，用於管理與同步 GAS 的定時任務。
   * [clearAllTablesData.sql](pwa\src\db\supabase\clearAllTablesData.sql) 用於清空 Supabase 上所有相關資料表的資料。
4. [changeLog.ts](pwa\src\db\changeLog.ts) 將 pendingChangeLogs 變成全域狀態，這樣，只要 changeLogs 有更動，就會自動更新全域的 pendingChangeLogs，確保各個模組都能即時獲取最新的變更日誌。
5. [appStore.ts](pwa\src\store\appStore.ts) 增加了對 Supabase 同步選項的支援，將 Supabase 的相關設定存放到全域的 store 中，方便各個模組使用。
6. [SupabaseSyncManager.ts](pwa\src\utils\SupabaseSyncManager.ts) 新增了 Supabase 同步管理器，用於處理與 Supabase 的資料同步邏輯。而原本的 SyncManager 則改名為 `GASSyncManager`，繼續負責 GAS 的同步邏輯。
   * 他們都繼承 [syncUtils.ts](pwa\src\utils\syncUtils.ts) 中的基礎同步管理器類別 `SyncManagerBase`。
7. [GlobalDialog.tsx](pwa\src\GlobalDialog.tsx) 增加了 spinner 的能力。修正了在顯示 spinner 類型的對話框時，背景溢出的問題，增加了 `overflow-hidden` 樣式，避免內容超出對話框邊界。

## [2026-09-29] bug fix 與準備 supabase
1. 修正 [taskFlow.ts](pwa\src\utils\taskFlow.ts) 中對 callback 任務的 nextRun 更新邏輯，確保status 的正確性。

## [2026-09-29] (2.5.4) 新增 exportICS.js ，讓使用者可以在GAS上面直接匯出 ICS 文件
- [exportICS.js](pwa\src\gas\exportICS.js) 新增了用於匯出 ICS 文件的 GAS 腳本，並提供了 `exportICSFiles` 函數來生成 ICS 文件。

## [2026-09-28] (2.5.3) 修正 SelectionCacheTable 的 onTouchEnd 行為
- [SelectionCacheTable.tsx](pwa\src\components\tables\SelectionCacheTable.tsx) 修正 onTouchEnd 行為，避免觸控事件阻塞點擊事件。造成 URL 與 Source 無法正確打開。

## [2026-09-27] (2.5.2) 先只手動產生 ICS 文件
1. [DayView.tsx](pwa\src\components\calendar\DayView.tsx) 修正 `insideDate` 的處理邏輯(因為nextRun可能還在很早之前的時間)，確保在日視圖中正確顯示事件的時間。
2. [BaseDialog.tsx](pwa\src\components\tables\BaseDialog.tsx) `<dialog>` 與 React 的概念是以 UIElement 為主，由他主動操作，但是React 則是以狀態來思考，所以，後來乾脆改用 BaseDialog 來管理對話框的顯示與隱藏。
3. [IcsExportConfigTable.tsx](pwa\src\components\tables\IcsExportConfigTable.tsx) 這個表格用來管理 ICS 的匯出設定，包括名稱、檔案名稱、是否啟用與描述等欄位。
4. [EditDialog.tsx](pwa\src\components\EditDialog.tsx) 增加了 checkbox 欄位的支援。
5. [isCronExprDuringInterval.ts](pwa\src\utils\isCronExprDuringInterval.ts) 改成回傳 `Date | false`，用來判斷事件是否在指定區間內，並取得對應的時間。
6. [taskFlow.ts](pwa\src\utils\taskFlow.ts) 當 ScheduledItem 如果end之後沒有 nextRun 時，就將它的 status 設為 `DONE`。

## [2026-09-25] 開始設計 ics_export_configs 的設計
1. 設計 ics_export_configs 的 schema，包括 id、name、fileName、enabled 與 description 欄位。

## [2026-09-25] (2.5.1) 加入 projects 的概念
1. 這個概念是為了讓使用者可以只輸出某些特定的專案的任務為 ics，避免輸出不相關的任務。
2. [appStore.ts](pwa\src\store\appStore.ts) 由於projects 的概念可以用在許多地方，所以，我讓她在App 一進來時就更新他放到全域的 store 中，這樣其他地方也可以直接使用。
3. 讓 ics_event 也有 projectIds 的欄位，未來使用者可以根據所屬的專案來篩選事件。

## [2026-09-21] (2.4.4) 加入日曆顯示
1. [isCronExprDuringInterval.ts](pwa\src\utils\isCronExprDuringInterval.ts) 同時考慮了 cronExpr 與 RRule 的處理。看看是否有落在想要的區間的事件。
2. [DayView.tsx](pwa\src\components\calendar\DayView.tsx) 加入了日曆的日期切換與今天按鈕，並且優化了樣式與交互。
3. [MonthView.tsx](pwa\src\components\calendar\MonthView.tsx) 加入了月視圖的顯示，並且可以點擊日期跳轉到日視圖。

## [2026-09-17] (2.4.1) 準備將 ics 的部分外加Android穩定性發布
[ ] 目前還沒有生成 ics 的能力
[x] 2.4.3 [19:57] 有Joyride 的 ics 說明了
[x] 有日曆形式的顯示
* 2.4.2 (2026-09-17)
   - 修正 useUrlAction 的歷史紀錄處理邏輯，利用 `window.history.replaceState` 來更新 URL，避免重複執行加入查詢參數。
   - 修正 分享到 InboxTable 的一些 bug，比如有可能無法立即看到加入的條目。

## [2026-09-16] (2.3.20-beta.7) 設法 sync to remote successfully
1. [程式碼.js](pwa\src\gas\程式碼.js) 補上對 ics_sources 與 ics_events 的處理，確保在 writeRowByTable 與 readExistingData 中正確處理 sourceId 與 eventId。
2. [syncUtils.ts](pwa\src\utils\syncUtils.ts) 補上對 ics_sources 與 ics_events 的處理，確保在 applyChange 中正確處理 sourceId 與 eventId。

## [2026-09-16] (2.3.20-beta.6) 設法安裝上 update，還需要回去精進 add
1. [ScheduledTable.tsx](pwa\src\components\tables\ScheduledTable.tsx) 讓他能正確處理 update 與 delete 的UI顯示與操作。
2. [IcsSourceManagementDialog.tsx](pwa\src\components\ics\IcsSourceManagementDialog.tsx) 改用 applyChange 來更新 ics_sources 與 ics_events 兩個table。為了以後與遠端sync做準備。
3. [SelectionCacheTable.tsx](pwa\src\components\tables\SelectionCacheTable.tsx) 
   * 針對初始載入與當遠端sync後refresh的邏輯進行優化。
   * refresh 後可以連 ics_events 也考慮進來
4. [changeLog.ts](pwa\src\db\changeLog.ts) 
   * applyChange 多了 bulkdelete 的功能。
5. [appStore.ts](pwa\src\store\appStore.ts) 紀錄遠端sync 的時間
6. [icsAdapter.ts](pwa\src\utils\icsAdapter.ts) 多了 mapUnifiedPatchToIcsEventPatch 的功能(有點硬做，可優化)。
7. [taskFlow.ts](pwa\src\utils\taskFlow.ts) 針對任務流程的處理邏輯進行了優化。 **重要** 這裡很容易出錯，小心檢查每個步驟。

## [2026-09-15] (2.3.20-beta.5) 精進 EditDialog
1. 多加了 `readOnly` 屬性到 EditDialog 的欄位設定。
2. 多了 rrule 的欄位設定。也因此，需要 [getPreviewRuns](pwa\src\utils\icsParser.ts) 的能力，所以，可以自訂開始時間了。 **重要** 記得拿掉 `RRULE:` 前綴。

## [2026-09-14] (2.3.20-beta.3) 設法完成 ScheduledTable 的 CRUD 的 create 與 read 的部分。
1. create 只有 create scheduledItem ，所以，沿用原本的。
2. read 主要應該是 table 與 TableCard，大致完成。
3. [x] update 與 delete 尚未完成，預計下一步處理。
   * (2.3.20-beta.4) delete 的部分的話，如果是IcsEventItem的話，就不顯示 delete 按鈕，還有若真的執行了 delete，應該只針對 scheduledItem 生效。

## [2026-09-12] (2.3.20-beta.2) 先給 icsParser.ts 補上調整 nextRun, status 與 reminderOffsets 的能力，先求有，再求精

## [2026-09-10] (2.3.20-beta.1) 開始 ics 整合 [2026-09-11 15:09] 準備 commit
1. [IcsSourceManagementDialog.tsx](pwa\src\components\ics\IcsSourceManagementDialog.tsx) 由這個 dialog 來設定 ics_sources table
2. [ScheduledTable.tsx](pwa\src\components\tables\ScheduledTable.tsx) 修改 more 的顯示方式(改用 droplist 的方式)，然後裡面叫出 IcsSourceManagementDialog。
3. [TableCard.tsx](pwa\src\components\TableCard.tsx) 讓他更彈性一點
4. [schema.ts](pwa\src\db\schema.ts) 更新 ics_sources 與 ics_events tables 的 schema。
5. [icsAdapter.ts](pwa\src\utils\icsAdapter.ts) 這是為了 ics_events 與 scheduled 要整合在一起在 ScheduledTable 顯示。
6. [icsParser.ts](pwa\src\utils\icsParser.ts) 解析 ICS 文件的工具函式。
7. [styles.css](pwa\src\styles.css) 補上 dropdown list 的樣式。
8. 使用 `ical.js` 來解析 ICS 文件。

## [2026-09-09] (2.3.18) & (NBL-1.2.1) 上傳
1. [GuidePage.tsx](pwa\src\components\GuidePage.tsx) 通知權限更新後，不會更新的bug，修正看看。
2. [App.tsx](pwa\src\App.tsx) 讓他當使用者回來時 (visibility change) 觸發相應的 queueItem更新，好觸發鬧鐘。
3. [styles.css](pwa\src\styles.css) 調整了一些樣式，確保safe area 的內容不會被遮擋。
4. [WebViewActivity.kt](twa\app\src\main\java\com\yescirculation\nonblockinglife\WebViewActivity.kt) 自己給底部 navigation bar 加上白色遮罩，還得跟著手機轉動而跑。
5. 準備上傳到 play 商店封閉測試
6. [x] (2.3.19) 針對 SelectionCacheTable 的初始載入與重新渲染邏輯進行優化，確保在初始資料尚未加載完成前，不會觸發不必要的 UI 更新。
   * [SelectionCacheTable.tsx](pwa\src\components\tables\SelectionCacheTable.tsx) 不監聽 focus，因為在 WebView 中，頁面可能有存在但沒有獲得 focus，點了才會觸發相應的更新。這會造成不必要的重新 loading。

## [2026-09-08] (2.3.17)
1. Notification 要讓前端可以調出來顯示
2. 一些Dialog 太低，需要設定 `safe-padding-bottom`
3. 需要 `sleep(10)` 再開始使用 `useTwaRpc()`，因為立即使用可能會導致 Bridge 尚未準備好，造成錯誤。
4. 去除與 TWA 和 AndroidBrowserHelper 相關的冗餘程式碼
5. 給予 Widget Provider 不同的 requestCode，避免不同 Widget 點擊時互相覆蓋。
   * 目前是使用 `(int) System.currentTimeMillis()` 作為 requestCode。不曉得會不會有風險。
6. 有 splashScreen了。
7. 補上一個錯誤修正，修正了 AlarmReceiver 在 WebView 中無法正確觸發通知的問題。要多 `.alarm` 才行，因為我放在 `alarm` 子目錄下。
```xml
    <receiver android:name=".alarm.AlarmReceiver" android:exported="false" />
```

## [2026-09-07] (2.3.16)
``` bash
adb kill-server
adb start-server
adb devices
```
這樣就可能解決 Chrome://inspect#devices 找不到的問題

## [2026-09-05] (2.3.15)
1. [x] Bottom Safe Area Adjustment for Android
   * 已在 App.tsx 的 main 元素上加上 safe-padding-bottom 類別
2. [x] 跳去的YouTube頁面仍在這個APP，沒有使用 Chrome，也沒有超連結可以跳去，可能要安插一個改用Chrome 打開的方法嗎？
   * 已經改用 YouTube，而其他網頁則使用 Chrome 打開。
3. [x] 沒有 bridge， `no port to postMessage`
   * 用 inject 的方式即可，然後，不能 `postMessage = AndroidBridge.postMessage`，必須使用 `postMessage = (msg) => AndroidBridge.postMessage(msg)` 不然他會說不是呼叫 AndroidBridge 的方法。
4. [x] 在自己的APP跳自己，沒影響
5. [x] 外部跳裡面(含 Widget) 會先開 chrome，再跳轉的樣子
6. [ ] 因此，我可能要多個 intent， `nonblockinglife://pwa` 來對應 `https://ychsue.github.io/NonBlockingLife/` 的動作
7. [x] 計時器不出現？ A: 因為 `document.referrer=''`，所以，不能以此來判斷，這個值就算我直接設也沒用，所以，必須宣告另一種類型。

## [2026-09-03] (2.3.14) 發現如果跳轉到系統鬧鐘，下一個鬧鐘會是假性配置
* 先將alert改成 confirm，反正又被play商店要求14天了
* (2.3.15) 發現 confirm 取消後就回不來，應該是 `AQ2TWA.current` 不該早於 confirm 被確定，因為根本就還沒改。
- 結果：
  * [ ] 備註：在獨立運作時，跳轉至系統鬧鐘返回後，Android WebView 會自動阻擋原生 confirm() 並回傳 false
  * 這會剛好觸發 (!userConfirmed) return，達成「自動中斷佇列」的效果，屬預期內的系統防禦行為。
* (2.3.16) 
   * 針對 iPhone 的瀏海加防護，加入了 safe-padding-top 與 safe-area-all 的 CSS 設定，確保在瀏海區域的內容不會被遮擋。
   * 而 Android App 突然變白頭，根據AI 的建議， 
``` html
``` bash
adb shell am force-stop com.android.chrome
adb shell pm clear-user-data-cache com.android.chrome
adb shell pm clear com.yescirculation.nonblockinglife
```
這樣看看能否救回來
<meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)" />
<meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: light)" />
```
## [2026-09-02] (2.3.12) 設法修正有的Joyride Tooltip 顯示問題
1. 修正有的Joyride Tooltip 顯示問題
2. 調整了 iPhone 捷徑安裝流程的 Joyride 步驟顯示。
3. 調整iPhone 上面 SET_TIMERS 與 SHOW_TIMER 的 Shortcuts。
4. 再做一些調整 (2.3.13)

## [2026-09-02] (2.3.11) 主要是加了 fontsize 與 alarm_queue 的相關功能的 Joyride
1. [AlarmQueuePanel.tsx](pwa\src\components\more\AlarmQueuePanel.tsx) 原本 `slice(0,8)` 我把它改到 `slice(0,20)`，以便一次顯示更多的鬧鐘項目。也有 joyride說明。
2. [ScheduledTable.tsx](pwa\src\components\tables\ScheduledTable.tsx) 補上Joyride的提示。為了這點，將其中一個 dialog 改為 <div>，因為 dialog 上面放 Joyride 太難搞了。
3. [MorePageContent.tsx](pwa\src\components\more\MorePageContent.tsx) 新增了調整fontsize的能力。
4. [productTours.ts](pwa\src\components\tour\productTours.ts) 新增了fontsize 與 alarm_queue的設定與說明。
5. [productTourTypes.ts](pwa\src\components\tour\productTourTypes.ts) 每個 tour 可以設定是用哪種 appType，例如 PWA 或 TWA。

## [2026-08-31] (2.3.10) 加了一些修正
1. [notification.ts](pwa\src\utils\notification.ts) 在 TWA 發生跑到一般的 Notification 去了，所以，需要做個說明，好讓使用者知道需要重啟這個APP
2. 設法讓 carosel 在跑的時候， Joyride 就不會跑，方法是在 [App.tsx](pwa\src\App.tsx) 加入
``` ts
  useEffect(() => {
    if (showTutorial) {
      stopTour();
      return; // 因為正在跑 tutorial，所以不需要再跑 product tour，會互相干擾
    }
   // ... 其他原本的程式碼
}, [activeTour, currentSheet, startTour, tours, showTutorial]);
```
3. 設法消除 iPhone 上按鈕常常無效的問題：主要在 [styles.css](pwa\src\styles.css) 裡面加上
``` css
button, a, [role="button"] {
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

@media (hover:hover) and (pointer:fine) {
  button:hover, a:hover, [role="button"]:hover {
    opacity: 0.8;
  }
}

```
還有在 [index.html](pwa\public\index.html) 裡面加上
``` html
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
```

**此外，tailwind.config.js** 在新版裡面被刪除，都用import 到比如 styles.css 的方式存在了。
所以，刪掉這個檔案，免得誤解。

然後，尚未測試
[ ] 方案三：防止 React Re-render 導致 DOM 節點丟失 (key / memo Optimization)
1. 如果您的按鈕元件會頻繁因為 State 改變而重新渲染，請檢查：

2. 確保列表中的按鈕使用穩定且唯一的 key，不要用 array index。

避免在 render 函式內部動態宣告按鈕組件（這會導致每一次渲染都銷毀並重新建立新的 DOM 節點，讓 iOS 的點擊事件斷鏈）。


[參考連結](https://share.gemini.google/07LqfcsYnRjB)


## [2026-08-31] (2.3.9) 準備再次上傳 Play console
讓 [candidateUtils.ts#parseToMinutes](pwa\src\utils\candidateUtils.ts) 有能力處理 `-` 號，也讓 `minutesToTimeString` 能正確顯示 `-` 號

## [2026-08-30] (2.3.8) 準備實作 alarm 的批次處理(十七)
1. 做了 useTWithMaps 來取代 textToLocale，這樣就可以在各個網頁 i18n 裡面使用 maps 了。
2. 使用 needToCheckTwaChannel 來避免在 TWA 不可用時，還去 ping TWA，造成不必要的錯誤訊息。
3. 加入了文字縮放的功能，所以，得改成使用 rem 才行

## [2026-08-30] (2.3.7-beta.14) 準備實作 alarm 的批次處理(十六) -> 測試發現與改良
App.tsx 裡面檢查 `isTwaAvailable`的部分有寫錯，已經在 setTimeout 裡面去設定 setIsTwaAvailable(true)，應該正常了

## [2026-08-29] (2.3.7-beta.13) 準備實作 alarm 的批次處理(十五) -> 測試發現與改良
1. **發現clock鬧鐘設置會打開鬧鐘，以至於不確定會有幾個鬧鐘設定完成**
   - [App.tsx](pwa\src\App.tsx) 因此，改成一次只要求設置一個 clock，並且跳出 alert免得使用者嚇到
2. **發現會出現亂觸發postMessage的情況** (謝謝Gemini的辦法)
   - [useTwaRpc.ts](pwa\src\hooks\useTwaRpc.ts) 因此，改成在PWA收到訊息(onmessage)時，先檢查是否有 requestId，若沒有，就不處理，若有，就拿出他的 resolve，把它完成。
   - 好處是，這樣就變得有點像 `fetch`，透過 `await twaRpc(...)` 來等待回傳，這樣就不會有亂觸發的情況了。
   - TWA端也就要修改，多加 `reply.put("requestId", requestId)`，這樣就可以讓PWA端知道這個訊息是回覆哪一個請求的。
3. **Exact Alarm 重開機後會消失**
   - [ ] 下一個再處理，使用 Gemini 教的 Room + 重開機放回的機制，完全TWA端，可以後測
4. **更新db.alarm_queue 的時機**
   - 想一想還是主要先就只在App.tsx 與按鈕做，因為常常會有關閉再打開的機會。

## [2026-08-28] (2.3.7-beta.12) 準備實作 alarm 的批次處理(十四) -> 準備先PWA測一天看看
1. [ScheduledTable.tsx](pwa\src\components\tables\ScheduledTable.tsx) 裡面顯示 alarmQueueItem 的狀態，並且可以點擊 `查看排程` 來查看該 alarmQueueItem 對應的 scheduledItem
2. [App.tsx](pwa\src\App.tsx) 裡面，將 [AlarmQueueWatcherProvider](pwa\src\components\tour\AlarmQueueWatcher.tsx) 掛上，然後將 [useAlarmQueueWatcher(true)](pwa\src\hooks\useAlarmQueueWatcher.ts) 傳入，這樣，在 App.tsx 來做全域的 AlarmQueueWatcher，與其他子元件共用同一個 hook。


## [2026-08-25] 準備實作 alarm 的批次處理(十三)
- [21:35] 
   * 原本想要使用 `npm run dev -- --inspect` ，然後TWA則改 [strings.xml](twa\app\src\debug\res\values\strings.xml) 與 [build.gradle](twa\app\build.gradle) 好使用這個 local PWA，這樣，就比較好 debug
      - 然而，試了半天，沒辦法讓 build 起來的使用這個 dev PWA，因為他會去抓 `https://ychsue.github.io/NonBlockingLife/` 
      - 要改的地方感覺很多，所以後來作罷
   * 所以，改成在 [useTwaBridge.ts#mimicTwaMessageChannel](pwa\src\hooks\useTwaBridge.ts) 來模擬 TWA 那一端的 postMessage 與 onMessage，這樣就可以在 PWA 端測試 TWA 的 postMessage 與 onMessage 了。
   * [App.tsx](pwa\src\App.tsx) 裡面，加入 `mimicTwaMessageChannel()`，然後用 `if (import.meta.env.DEV) { mimicTwaMessageChannel() }`，這樣就可以在 PWA 端測試 TWA 的 postMessage 與 onMessage 了。
   * [App.tsx](pwa\src\App.tsx) 已經將測試連通 port、取得必要Clock & Exact Alarm Permission，下一步就是整理 db.alarm_queue 的狀態與透過 postMessage 來同步到 TWA 端的 alarm 設定與再次更新 db.alarm_queue 的狀態了。

## [2026-08-24] 準備實作 alarm 的批次處理(十二)
- [12:01] 學習
``` js
// 1. 建 channel 並測試基本通訊
const ch = new MessageChannel();
ch.port1.onmessage = (e) => console.log('port1 got:', e.data);
if (typeof ch.port1.start === 'function') ch.port1.start();
ch.port2.postMessage('hello from port2');
// 以下在測試
window.__NBL_TWA_BRIDGE__.setPort(ch.port1);
window.__NBL_TWA_BRIDGE__.sendDelegate = ch.port2;
window.__NBL_TWA_BRIDGE__.subscribe((msg) => console.log('got msg:', msg));
window.__NBL_TWA_BRIDGE__.postMessage({ hello: 'from bridge' });
```

## [2026-08-23] 準備實作 alarm 的批次處理(十一) 
- [12:18] 
   * 在 [style.css](pwa\src\styles.css) 裡面，加入 `#joyride-tooltip-container { z-index: 9999; }`，這樣就可以讓 Joyride 的 tooltip 在最上層了。
   * 同個檔案，加個 `overscroll-behavior-y: contain;`，這樣可以避免TWA上因為reload而導致Chrome 因此開出新的 Chrome tab 的問題，這個問題在 Android 14 上面會發生，Android 13 似乎不會。
- [13:18] JAVA端大更改，現在有 AlarmMessageHandler 來處理 alarm 的訊息，然後可以走 `ClockAlarmScheduler` 或 `ExactAlarmScheduler` 來處理 alarm 的設定。
- [16:07] 簡單講透過postMessage在 `AlarmSetupMessageHandler.java` 裡面
   * `queryAlarmSetup()` 會回傳目前的 alarm 設定，包含是否有 exact alarm permission 與目前選擇的 clock app
   * `queryClockApps()` 會回傳目前手機上所有可以設定 alarm 的 app，並且會標示出目前選擇的 app
   * `selectClockApp()` 會讓使用者選擇要使用哪個 clock app 來設定 alarm
   * `requestExactAlarmPermission()` 會請使用者授權 exact alarm permission
- [17:05] 在 EndDialog 的 ⌛ 按鈕上，加入 onClick={showTimer}，這樣就可以讓使用者如果想延長時間，可以直接開啟 timer 了。
- [19:27] 在 EditDialog 的 cronExpr，加入兩個按鈕，一個是 `清除`，一個是 `九點`，這樣就可以讓使用者快速設定 cronExpr 了。

## [2026-08-22] 準備實作 alarm 的批次處理(十)
- [17:06] beta.11 的修正如下
   1. 最後決定讓使用者可以退到 `activity_main.xml`，接下來可能在上面放按鈕嗎？
   2. 將實驗放回 LauncherActivity.java 裡面，沒有繼承 androidBrowserHelper的 LauncherActivity，而是繼承 `androidx.appcompat.app.AppCompatActivity`，這樣就可以避免 androidBrowserHelper 的一些限制了。
   3. 修正 `Joyride` 的一些 bug，添加了 stopTour()，然後，到每個 nextStep()，最好也確認是否現在的step就是現在在按的鈕，不然有可能亂跳。
   4. 修改開始與結束的 Notification的方式，改由按鈕時來決定。
   5. 將 `window.__NBL_TWA_BRIDGE__` 的 script 移到 `index.html` 的 body 的外面，希望他因此能先被loading。
   6. 多加了 layout-land 目錄，好顯示橫放時的樣子。

## [2026-08-21] 準備實作 alarm 的批次處理(九)
- [10:34] beta.10 的修正如下
   1. Android 的 Notification 改走原生的，透過 schema `notification-settings` 來叫出設定，不能走 postMessage，因為沒有使用者互動，會被阻擋
   2. 查詢 notification permission 的狀態，則走 postMessage，因為這個是由使用者互動的，所以不會被阻擋
   3. JAVA 端還是有問題，先commit 再說

## [2026-08-20] 準備實作 alarm 的批次處理(八)
- [09:40] 先不要使用 androidBrowserHelper 看看，
- [12:08] 以下為要跟AI 討論的，先解以下兩個
   1. [AndroidManifest.xml](twa/app/src/main/AndroidManifest.xml)
      * 使用 `android:theme="@android:style/Theme.Translucent.NoTitleBar"` 會閃退，得改 `android:theme="@style/Theme.AppCompat.NoActionBar"`，但是，這樣就會有黑色背景了
      * 有打開幾個 androidBrowserHelper 的 activity，有 ManageDataLauncherActivity， FocusActivity 與 WebViewFallbackActivity，這些 activity 都是由 androidBrowserHelper 提供的，不曉得影響如何
      * `NotificationPermissionRequestActivity` 與 `DelegationService` 被我關掉，因為若提供，連 Notification 都會出不來 
         - 但我需要，因為目前的 Notification 顯示的是 Chrome 的圖案，而非這個PWA原本設定的。
   2. `Notification` 希望能像先前 AndroidBrowserHelper 那樣可以像是 Native 的 Notification，而非像是被阻擋的 sw 送出的 Notification (因為title 相同時還會被他當垃圾資訊，icon也是 chrome)
   3. 我把 [MacroWidgetProvider.java](twa/app/src/main/java/com/yescirculation/nonblockinglife/MacroWidgetProvider.java) 的 intent 改成給 `TwaPostMessageTesterActivity.class`，這樣就能打開 TWA 了，但是他卻會有網址列或者打開首頁而已。
      * 打開時，如果按手機右下的 `<`，會跳到這APP的先前動作(我希望是跳別的APP)，或者就直接顯示 `activity_main.xml` 而不bind chrome。
      * 如果移掉這個 instance (透過三條線，然後把它滑掉)，再按這個 widget，會重新打開 TWA，但不會跳到該頁面
      * 如果按這個 widget 時有 TWA 已經在跑了，會打開該頁面，但是會有個網址列 
   4. `share-to-inbox` 也是有跟上面一樣的問題
   
- [14:18] 設法解決沒有instance，按widget 不會跳到要的與出現網址列的問題

## [2026-08-19] 準備實作 alarm 的批次處理(七)
終於能build release 了，用
```cmd
gradlew.bat :app:signingReport
```
可以看到 sha256 release 的值，竟然沒在 assetlinks.json 裡面？

## [2026-08-18] 準備實作 alarm 的批次處理(六)
- [20:40] beta.9 修改 Notification Allow/Deny 的流程，然後改singleTask，然後在 onNavigationEvent 請他睡個 0.1s 再 requestPostMessageChannel，這樣就可以避免在某些情況下，前端已經預熱。

## [2026-08-16] 準備實作 alarm 的批次處理(五)
- [09:17] 試著打通 PostMessage
- [12:17] 藉由[範例的幫忙](https://github.com/GoogleChrome/android-browser-helper/tree/main/demos/twa-post-message)，後端似乎能動了，但是丟出去的前端收不到 
   * [x] [TwaPostMessageBridge.java](twa/app/src/main/java/com/yescirculation/nonblockinglife/TwaPostMessageBridge.java)裡面有用 `DEBUG` 來標示測試用的每兩秒丟前端，事後要移除，不過，前端收不到
      - 已經打通
- [13:16] 加 listen at App.tsx ，然後頁面起始於 MorePageContent.tsx，偶而可以取得 port 的樣子，但還是不能傳輸。 -_-
- [13:46] beta.3 加些 debug 看看
- [14:08] beta.5 改由 index.html 來初始化 port看看
- [16:26] beta.6 避免有多個 session，還是不能拿掉 index.html
- [21:36] beta.7 懷疑 postMessage 的 port 只存活一下下，所以，拿到後立刻回傳看看。
- [22:06] 發現原來 ts 端不可以傳 `{...}` 物件給 `port.postMessage(...)`，這樣是接不到的，一定要 `JSON.stringify({....})`
- [08/18 07:38] beta.8 改餵 String 給 `port.postMessage(...)`，這樣才能被 JAVA postMessage 接到，然後再由 JAVA 端 `new JSONObject(...)` 解析成物件，這樣就可以了。

## [2026-08-16] 準備實作 alarm 的批次處理(四)
- [16:11] 準備測試 postMessage
強制重新驗證 assetlinks，指令如下：
``` ps1
# 1. 重設驗證狀態
adb shell pm set-app-links --package com.yescirculation.nonblockinglife 0 all

# 2. 強制立即重新驗證
adb shell pm verify-app-links --re-verify com.yescirculation.nonblockinglife

# 3. 檢查驗證結果
adb shell pm get-app-links com.yescirculation.nonblockinglife
```

## [2026-08-15] 準備實作 alarm 的批次處理(三)
- [12:59] 在 [討論](Discussion/twa/alarm/discussion_20260813.md#2026-08-15-最終設計結論結論型整理) 裡面，將 `syncAlarmQueueFromScheduled()` 改成純 planner，並且將 `applySyncPlan(plan)` 移到 watcher 裡面，這樣就可以避免在 sync 的時候直接修改 DB，造成狀態混亂的問題了。

## [2026-08-14] 準備實作 alarm 的批次處理(二)
- [12:07] 補上 alarmNotifications
- [13:40] [AlarmQueuePanel](pwa/src/components/more/AlarmQueuePanel.tsx) 與 [useAlarmQueueWatcher](pwa/src/hooks/useAlarmQueueWatcher.ts) 加入
- [17:47] 可以由 scheduled -> alarm_queue，然而，mergedAlarmQueueItems 仍然有些問題，還需要再 debug

## [2026-08-13] 準備實作 alarm 的批次處理
請閱讀 [討論](Discussion/twa/alarm/discussion_20260813.md)
- [16:50] 設好 schema `AlarmQueueItem` 與 `parseAlarmOffsets`
- [17:03] `buildAlarmQueueEntries` 能將 scheduledItem 轉成多個 AlarmQueueItem，並且去重、排序與只取24小時內的
- [18:57] 處理 [alarmQueue.ts](pwa\src\utils\alarmQueue.ts) 準備開始寫 `processDueAlarmQueue`的對接
- [22:06] 在 [MorePageContent](pwa\src\components\more\MorePageContent.tsx) 加入 `測試Alarm` 按鈕

## [2026-08-11] !!嚴重的問題，share-to-inbox突然失效，改成 `https://ychsue.github.io/NonBlockingLife/?action=share-to-inbox` 看看
- [x] 先部署到 GitHub Pages，然後再測試 TWA 與 PWA 的 share-to-inbox 是否正常
- [x] 更新 Android aab 到 Play Store，看看是否正常，版本PWA 為 2.3.6，TWA 為 NBL-1.1.1 & 13

## [2026-08-11] 當 cronExpr 被修改後，會詢問使用者是否要將 nextRun 也改成預測的時間，這樣就可以避免使用者忘記修改 nextRun 的問題了。謝謝 MAI-Code1-Flash

## [2026-08-10] 改進 notification 的行為，讓他點了會跳到本APP，使用到了 service worker，還不確定效果如何
- [x] 尚未確定效果
- [12:24] 讓他在工作中，點了不會消失，但是，工作結束點了則會關閉。由於在 `App.tsx` 都使用同一個 tag，所以，點了之後，會關閉所有的 notification，這樣就不會有殘留的 notification 了。

## [2026-08-08] 2.3.4 加入 `useDebouncedState` 來避免 SelectionCacheTable 在頻繁更新時造成的效能問題
- [ ] 還不確定效果如何
   * 還是有抖的情況，但好像是來自有任務在跑的時候，也就是說
       * 1. 剛打開： runningTask = null
       * 2. 發現有跑任務： runningTask = task
      這塊的防抖動還要再想

## [2026-08-06] 還是Deploy 失敗，按照Gemini 講的試看看
- [23:09] 加上 timeout: 1200000

## [2026-08-06] 修正 Replay 間隔為 1 秒，然後再多加這個 Tour 的教學，所以現在有三個教學了
- 2.3.3 版，引進了 `tourReplay`，這個 tour 會在使用者第一次使用 `Replay` 時，給他一個簡單的教學，讓他知道如何使用這個功能。
- [19:49] 修正Joyride 在 EditDialog有可能會因為nextStep()被重複用相同的 item 內容和 fields 內容呼叫，所以會讓尚未儲存的資料丟失的錯誤

- [21:08] 無法 Deploy ，Rerun 也會出錯，可能GitHub 塞車，晚一點再試
```sh
git commit --allow-empty -m "trigger deploy"
git push
```

## [2026-08-05] 在 More Page 裡面Tours List 化
- [10:10] Android Timer 也可以了，但是scrolling 還有問題

## [2026-08-04] 實作Joyride的規劃與管理流程
- Joyride 能動了，但有問題
- [05:55] 還有問題在 editDialog
- [20:43] 能正常讓使用者在 Inbox 新增任務的教學流程了，還沒優化MorePage

## [2026-08-04] 修改 MorePage 與將 `Android Timer` 移到 `More/Settings/Local` 

## [2026-08-04] 加上當我們由 Candidates 跳去編輯某一項目時，順便將他的 SearchQuery 設定成該項目的title，方便使用者是否要進一步編輯或刪除。

## [2026-08-03] 讓使用者可以選擇timer啟用方式與改變timer的行為
- 2.3.2 修正 TimerLaunchMode == 'none' 時的問題，就是還會顯示dialog

## [2026-07-29] 修改 GAS 的程式碼，讓 `syncedAt` 由 GAS 端統一產生，好避免多個client 同步出問題

[程式碼.js](pwa\src\gas\程式碼.js)

## [2026-07-28] 讓 react-markdown 可以支援 GFM 的語法，這樣就可以在說明裡面使用表格了

## [2026-07-22] 因應Google 要求，將 JAVA targetversion 改為 36

## [2026-07-15] 2.2.1 當 Add 後在Edit裡面按 Cancel，就將它刪除

## [ ] [2026-07-11] 未解之謎，出現DOING，但是沒有顯示在Dashboard裡面，好奇怪，需要調查，應該是沒修改到，傷腦筋 TODO

**重要錯誤，待解決**

## [2026-07-11] 發布新版 NBL-1.0.8

1. [x]先增加版本號 [twa-manifest.json](twa\twa-manifest.json) 的 `appVersion....`
2. [x]也增加版本號 [build.gradle](twa\app\build.gradle) 的 `versionCode` 與 `versionName`
3. [x]重新 build AAB (Android Studio -> Build -> Generate Signed App Bundle or APK... -> Android App Bundle)
4. [x]回到 [Google Play Console](https://play.google.com/console) 的封閉測試頁面 → 選中目前版本按 右邊的 `升級版本`
5. [x]上傳新的 AAB
6. [x]填寫更新內容（Macro Widget、新外觀）
7. [x]按「送審」或「發布到封閉測試」
8. [x]等待 Google 審查（通常封閉測試很快）

## [2026-07-09] 改良 TWA widget 的顯示方式，而PWA的部分則增加 Alert 的 command type，讓使用者可以在 macro 裡面使用 alert 來顯示訊息，然後，多了 Date 的格式可以使用

- 補上 `alert` 的說明

## [2026-07-08] 增加 action=navigate&sheet= 的功能，讓使用者可以透過 url 來切換頁面

## [2026-07-04] 設法修正 SetupWizard 的靈異現象，就是在斷網時，竟然說 2.2.0 與 ~2.2.0 不匹配，但連上網就好了

- fetch 加上 cache: 'no-store'，避免 cache 的問題

## [2026-07-02] 讓Log 能夠有正確的欄寬

由於在 <td>, <tr> 裡面的元素 <span> 的 display 預設是 inline，這樣就會導致欄寬無法正確顯示，因此，給他的 meta多一個 className，然後在 LogTable 裡面，透過這個 className 來給 td 加上 min-w-50 的樣式，這樣就可以讓欄寬正確顯示了。

## [2026-07-02] 第一位使用者 AJL，謝謝他提供的一些發現，已修改

## [2026-07-01] 準備請親朋好友幫我測試

## [2026-07-01] 連拍兩個影片，也修改相應的頁面的說明

## [2026-06-30] 改用 GlobalDialog 來取代 confirm來打開 url，試看看iPhone 接不接受

## [2026-06-30] 嘗試引進 Experimental 的概念，讓使用者知道這個功能是尚未完全穩定的，並且可以在 MorePage 裡面開關這個功能，這樣就可以讓使用者知道這個功能是實驗性的，並且可以選擇是否要使用它。

## [ ] [2026-06-30] 試著修復在 TWA 由 instance 回來時，不會自動更新的問題 TODO 待測

## [2026-06-30] 謝謝 GitHub Copilot 的幫忙，多了 apiGetJson 與 setParam 的 command type，可惜，把他的額度用完了，得等下個月才能繼續使用。

## [2026-06-30] 讓中斷產生的新的任務以Micro Tasks 為預設，然後修正 cronExpr 的 bug，讓 r? 可以正確迴圈

## [2026-06-29] 能夠持續跑上次 pause 的地方，就算跳到別的頁面再回來，明天來將文字與 experiment 宣告，畢竟還不穩

[ ] 怪現象，有時會在編輯 macro 之後，會卡在第一個 running macro，明天來 debug

## [2026-06-29] 改成讓多個 inputDialog 參數只需要打開一個 dialog 即可。

## [2026-06-29] 將 Macro 改成一格格的方塊

## [2026-06-28] 加入讓使用者可以知道現在的版本與GAS上面的不符，得去更新GAS的

## [2026-06-27] 試著加入macro的功能，下一個commit 來做，有這個，就可以連動了

- 目前做到第五步

## [2026-06-26] 讓 GuidePage 裡面的影片可以依照語系來顯示，並且加上 Android 版的展示影片和 vocus

## [2026-06-26] 發現 Google Sheets 上面的 updatedDate 由於我傳上去的是 `Date.now()`，這並不能轉為日期格式，因此，若我們擅自將他的格式改為 Date，會導致 `同步` 抓不到

**所以，別亂改 Google Sheets 的儲存格格式**

## [2026-06-25] 變成使用 aab的，他變成會閃退，所以，把它改回 `android:launchMode="standard"`

## [2026-06-25] 終於能夠過assetlinks驗證

有兩個sha256要取得，第一個是play console 上的，得由盾牌那裏進去，找到這個值。
而第二個則是透過以下指令取得(這是因為我的本機上的是 debug 的公鑰，上play console 時會被他換掉)：

```cmd
adb devices #取得 device id
adb -s 10HF8FF3160008A shell pm verify-app-links --re-verify com.yescirculation.nonblockinglife
adb -s 10HF8FF3160008A shell pm get-app-links com.yescirculation.nonblockinglife
```

第一次會得到 state....1024，表示失敗，請複製他給的 sha256，然後加到 .well-known/assetlinks.json 裡面，與 play console 給的同在同一個陣列即可。
然後，要把App由手機移除，甚至重開機，好讓她忘掉 cache，然後再重新安裝，這樣就可以過驗證了。

## [2026-06-24] 避免被Argue，先把 `alarm` 的設定拿掉，然後，加上 xml_31 裡面 多 android:previewLayout

## [2026-06-23] 加入 `privacy-policy` 的網頁，好發布到 Google Play 商店了

## [2026-06-23] 修改 widgets 的顯示效果與2x1的widget的實作，外加修正多個 instance 的問題

1. 首先， `Intent.FLAG_ACTIVITY_CLEAR_TOP` 在 [CombinedWidgetProvider.java](twa\app\src\main\java\com\yescirculation\nonblockinglife\CombinedWidgetProvider.java) 裡面似乎影響不大，因此，我沒有將他放進另外兩個 Provider 裡面。
2. 在 [CombinedWidgetProvider.java](twa\app\src\main\java\com\yescirculation\nonblockinglife\CombinedWidgetProvider.java) 透過 `R.id.btn_add_inbox` 來指定由哪個2x1的按鈕來觸發 addInbox 的動作
3. 將 [AndroidManifest.xml](twa\app\src\main\AndroidManifest.xml) 裡面的 `android:alwaysRetainTaskState="true"` 改為 `android:launchMode="singleTask"`與`android:excludeFromRecents="true"`，這樣就可以避免多個 instance 的問題了。
4. [LanucherActivity.java](twa\app\src\main\java\com\yescirculation\nonblockinglife\LauncherActivity.java) 裡面，透過 `onNewIntent` 來處理新的 Intent，免得出現多個 instance 的問題。
5. 其他的就是透過 margin 來調整 widget 的顯示效果

## [2026-06-22] 讓 useUrlAction 的 add如果 !!title == false，就會在該sheet 開啟該條目的編輯頁面，所以，改了 InboxTable 與 useUrlAction，這樣，訊息就可以是由此APP來設定了。

## [2026-06-20] 試著加上 maskable與拿掉 manifest.icon 裡面的 svg 的部分，因為可能不 support

- 加上 id ，免得 TWA出問題
- 透過 [LauncherActivity.java](twa\app\src\main\java\com\yescirculation\nonblockinglife\LauncherActivity.java) 的 `getLaunchingUrl` 來實現`分享`

## [2026-06-19] 後來改用 Copilot 教的 scheme 的方式來叫出 Clock 來

- [ClockTriggerActivity.java](twa\app\src\main\java\com\yescirculation\nonblockinglife\ClockTriggerActivity.java)
- [AndroidManifest.xml](twa\app\src\main\AndroidManifest.xml)

## [2026-06-19] 試著利用 Intent Filter 來攔截一些呼叫，然後改由 JAVA處理，看看能否因此調用 alarm

## [2026-06-19] 修正 manifest.webmanifest 的一些錯誤看看

## [2026-06-18] TWA 有兩個 Widgets 可以使用了，但要再調，正在跟Gemini 學習中

## [2026-06-17] 修正 iPhone 上的 TWA 問題，並且加上 `useUrlAction` 來處理 share-to-inbox

## [2026-06-16] 移轉到新版的gradle + Android Studio，經過一番修改後，可以輸出到手機了

## [2026-06-15] 試驗 twa

1. 提供 [twa-manifest.json](twa/twa-manifest.json)
2. 執行

``` cmd
cd twa
"C:\Program Files\Android\Android Studio\jbr\bin\keytool" -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000
"C:\Program Files\Android\Android Studio\jbr\bin\keytool" -list -v -keystore android.keystore -alias android #取其 SHA256 加到 assetlinks.json 裡面
docker run -it --rm -v %cd%:/app -w /app ghcr.io/googlechromelabs/bubblewrap:latest build
```

3. versionName: NBL-1.0.6
4. [x] 需要多一個useUrlAction 來處理 share-to-inbox 然後需要判斷 title, text & url
5. 切換到 Android Studio 打開 twa 目錄
6. 換到 Android Studio 後，版本太舊，先commit 現在的狀態，然後再更新 Android Studio 到最新版本，最後，再打開 twa 目錄

## [2026-06-15] AI 幫忙寫了按中斷時，可搜尋 task 的功能

簡述於 [discussion_search_task_page.md](Discussion\discussion_search_task_page.md)，已經用掉 60% 的 GPT5.4 mini

剛剛改用 VSCode AI Agent 模式，還是不習慣，不曉得我要怎麼測試。

2026-06-14 補記：已抽出 iPhone 觸控修補 utility（dialogInteractionUtils），並套用到 EditDialog、SelectionCacheTable dialogs 與 InboxTable 的 textarea，降低全選/貼上後按鈕或操作偶發失效。

## [2026-06-14] 試著修正iPhone 上有時無法EditDialog Save

## [2026-06-12] 修正桌面形式輸入會很容易失去 focus 的問題，原因出在 useT() 每次回傳的函數都是新的

在 [i18n\index.ts](pwa\src\i18n\index.ts) 多給了依據 map 變動的 useCallback 的宣告就好了。

[discussion_20260612_bug_fix.md](Discussion\discussion_20260612_bug_fix.md) 裡面有詳細的解說，謝謝 GPT5.4 mini 的幫忙

## [2026-06-12] 修復 TaskPoolTable 與 ScheduledTable 在桌面形式時有些欄位太扁

多加 `min-w-40` 即可避免

## [2026-06-11] 在 SelectionCacheTable 加了一個避免誤觸Interrupt 的確認，但是偶而會選錯條目的部分還沒查清楚原因。

## [2026-06-09] 讓cronExpr 能夠設定 related 的方式來決定下一次的 NextRun 的時間了

[Utils.js](gas\src\Utils.js)的 `parseEveryIntervalExpr` 等函數在做這件事

## [2026-06-05] 讓使用者可以設定預設的頁面了

說明在 [discussion_20260605_default_page.md](Discussion\discussion_20260605_default_page.md#2026-06-05-預設開啟頁面討論紀錄) 裡面，總之，現在在 GuidePage 裡面有一個啟動偏好設定，讓使用者可以選擇啟動時要先開哪一頁了！選項有 `guide`、`selection_cache` 與 `last_visited` 三種，分別對應說明頁、建議頁與上次停留的頁面。這樣就可以讓使用者更快地進入他們想要的頁面了！

## [2026-06-02] 能由個別task中斷了

## [2026-06-02] 正在跑顯示方式的改良

## [2026-05-31] 加入可切換Notification 的Permission的功能了

## [2026-05-31] 試著加上 badge 與 document title 的提示了，還有，通知的部分

## [2026-05-31] 加入sync 的影片連結

## [2026-05-26] 加入 Android intent for Automate 的部分，現在要上去測試看看能不能順利啟動 Automate 的流程了！

原本的 [NBL_Timer.flo](android\NBL_Timer.flo) 不能用，得手動輸入，還有，新版的可能不吃JSON字串，所以，得改

## [2026-05-23] status 多一個 INTERRUPTED 的狀態，當被 interrupt 的 task 結束時，就把他的 status 設為 INTERRUPTED，然後在 SelectionCache 裡面抓候選任務的時候，若有 INTERRUPTED 的，就把他放在最上面，並且給他一個特別的樣式，這樣就可以讓使用者一眼就看到被中斷的任務了！這樣的改動其實不大，但會讓整個流程更順暢，也更符合使用者的期待了！

## [2026-05-23] 完成客戶基本資料的GAS程式

## [2026-05-22] 已經把英文的同步影片拍好了！也學會設定YouTube章節了

## [2026-05-20] 加了一個在結束任務時，可以選擇是否要結束後編輯他的功能，因為我們可能會想要做些修改，此外，英文的同步部分準備開拍

外加多國語

## [2026-05-12] 加入照lastRun 與 nextRun 來排序的功能了，這樣就可以更快地找到未來該處理的排程任務了！

## [2026-05-10] 準備開拍 sync_tutorial 的影片了，為此修改了 SyncStatus 的 UI 與文案，讓他更適合用來教學了！

## [2026-05-09] 加入 export 與 import 的功能，並且支援 JSON 與 Markdown table 兩種格式

## [2026-05-08] 加入影片連結與SelectionCache 的條目的的source 欄位按了會跳到該任務的編輯頁面

[x] 我已經在YouTube 拍了兩支影片，英文的為 NonBlockingLife: A Practical Way to Recover Focus After Interruptions，中文的為 NonBlockingLife｜別讓清單管理成為負擔：把大腦當單執行緒，我想在 GuidePage裡面加上超連結
[x] 希望SelectionCache 的條目的的source 欄位按了會跳到該任務的編輯頁面，這樣就可以更快地修改該任務了！可參考 [InboxTable.tsx](pwa\src\components\tables\InboxTable.tsx) 的

```tsx
      setPendingEditIntent({ sheet: target, taskId: payload.taskId });
      setCurrentSheet(target);
```

的作法，或者您有更好的做法呢？謝謝。

## [2026-05-02] 加入 CronExpr 的預覽功能，讓使用者在編輯 CronExpr 的時候，可以直接看到未來幾次的執行時間，這樣就可以更直觀地確認自己的 CronExpr 是否符合預期了！

## [2026-04-30] 第一波多國語修正(zh-TW / en / ja) 已完成，請測試看看

多 getT() 給非 component 取得多國語。

## [2026-04-22] 修正 usedTodayCount 沒有在 SelectionCache 裡面被更新的問題

## [2026-04-19] 加入 deadline 的功能，並且在 SelectionCache 裡面根據 deadline 與剩餘時間來顯示不同的顏色與排序

## [2026-04-18] 實驗在 DESKTOP 的狀態改善 Inbox 裡面的 title 的顯示，與加上超連結給candidates 裡面的項目

## [2026-04-17] 修正Delete 操作與自動同步的體驗

請見 [discussion_20260417.md](Discussion\discussion_20260417.md#2026-04-17-修正紀錄)

## [2026-04-15] 準備發布簡介影片，順便給桌機們多個 protocol: `web+nbl://`

記得，整個 %s 會被 `web+nbl://[您加的字串]`取代，

## [2026-04-08] 在 SelectionCachePage 選擇`只記錄` ，最後，應該refresh 才對，這樣才會有正確的列表

順便拍影片和聲音，明天再組成影片

## [2026-04-06] 教學輪播全部完成，接下來是影片拍攝與剪輯了！

## [2026-04-05] 教學輪播的第三頁完成，明天第四頁

## [2026-04-04] 教學輪播的第二頁完成

## [2026-04-03] 第一頁動畫化，內容還在調整中

## [2026-04-03] 加入 iPhone 上的 `NBL Last Log Time` 的功能與說明，這樣就可以在打開社交媒體時自動呼叫NBL，提醒自己先看看待辦清單再決定要不要打開了！

## [2026-04-02] 在首頁加入簡易教學的輪播，動畫尚未實作

## [2026-04-01] 修補 sync 沒有加resource入白名單的問題

[syncUtils.ts](pwa\src\utils\syncUtils.ts) 要加入白名單

## [2026-04-01] 現在有 Resource 了，還有搜尋功能，但還沒套用到其他頁面

修改細節，請見 [discussion_20260401.md](Discussion\discussion_20260401.md)

## [2026-03-31] Task Tables 都在addRow裡面加上 與 避免兩次 add New Row 的邏輯 還有Inbox 的移動功能

```tsx
setEditingItem(newRow)
```

## [2026-03-30] 做以下的修正

1. NBL使用者有可能Safari切到私密瀏覽，就會導致沒辦法使用D B紀錄
2. 開始應該要多一個紀錄的按鈕，因為有時候只想記錄事件，卻不想要記錄開始到結束的時間
3. 使用者第一次使用時，或者可以跳出那個多頁簡易教學。原本的叫做詳細教學。

## [2026-03-29] 多 URL 欄位與 如果該欄位有值，就在 [TableCard.tsx](/pwa\src\components\TableCard.tsx) 顯示連結按鈕，讓使用者按該按鈕就會開啟該連結

## [2026-03-29] 試著修正在iPhone XS手機上， #file:EditDialog.tsx 裡面的 input 的 type 為 datetime-local的 input，寬度硬是比其他的長了一點，似乎因為這樣，導致我在滑那頁面時，本該只有上下，卻會有點左右飄移

## [2026-03-27] 允許使用者在 iPhone 上設定任務的 focus_time 以決定是否啟動計時器

原則上，在 [schema.ts](pwa\src\db\schema.ts) 多設 `focusTime?: number`，然後在 [ScheduledTable.tsx](pwa\src\components\tables\ScheduledTable.tsx) 裡面加入這個欄位的顯示與編輯，最後，在 START 的流程裡面，根據這個欄位來決定要不要啟動計時器。
這樣，就可以舊手機上的data也相容(要上iPhone 再測看看)

## [2026-03-25] 當有任務在跑時，讓Header閃爍，並且顯示一個按鈕可跳到Selection_Cache的頁面

## [2026-03-19] AI 的幫助下，給頁面們加上了說明，並且改良手機時的卡片行為

1. [TableCard.tsx](pwa\src\components\TableCard.tsx) 讓手機可以用滑動的來編輯與刪除
2. [TableHelpDialog.tsx](pwa\src\components\TableHelpDialog.tsx) 引進 react-markdown，這樣就可以直接寫 Markdown 來說明了，還有一些樣式上的改良

## [2026-03-18] 試著使用別人的影片與新增想減少使用時間的任務

1. 使用 [ed br 的](https://www.pexels.com/zh-tw/@ed-br-1727831108/) 的素材
2. 新增 如果 Task Pool 含有 ⛔，他就會變成希望戒除的習慣

## [2026-03-14] 影片中應該強調一下 Inbox 的用處。

## [2026-03-13] 想使用 ms-clock://timer 來啟動計時器，但是失敗，因為她不接受 `duration` 與 `title` 的設定

### Copilot 建議：

#### ✅ 方案 B：使用第三方 Timer App（支援 URI）

例如：

* Hourglass
* SnapTimer
* MultiTimer

這些 App 支援：

```web
hourglass://2m
```

並且會自動開始倒數。

#### ✅ 方案 C：你自己在 NonBlockingLife PWA 裡做倒數計時器（最可控）

你可以直接在 PWA 裡做一個給沒有 Shortcuts 的平台：

* 可視化倒數
* 可背景運作（使用 Web Worker）
* 可通知（Web Notifications）
* 可跨平台（iOS / Android / Windows / macOS）

這反而比依賴 Windows Clock 更可靠。

## [2026-03-12] 請 VSCode Copilot AI 幫忙想YouTube 設計，他好強啊

### 學到

所謂「上片文案包」，就是影片發布時要用到的整套文字素材包。它通常包含標題、縮圖文字、說明欄、章節時間碼、置頂留言、hashtags，還有 Shorts 用的短文案。重點不是寫得多華麗，而是讓你剪完片之後，不會卡在「現在標題要怎麼下、說明欄怎麼寫、留言要留什麼」這些地方。

### 明天來玩看看

我先讀目前的上片文案包，再直接替你做「最終推薦版」與「中英雙語發片策略」，順便回答你是否真的該拍六支。

我再往前一步，直接幫你做「簡化英文逐字稿」，讓你不是只看策略，而是真的能拿來念。

我幫你直接把這件事落地了，而且先講結論：

數學上是 6 支沒錯，但我不建議你第一輪就拍滿 6 支。對你現在最好的做法，是先用中文版把主線講順，再做英文精簡版。這樣比較穩，也比較不會被英文拖住。

我已經新增兩份文件：

- 中英雙語發布最終建議：14th_bilingual_release_plan.md
- 簡化英文逐字稿：15th_english_simple_script.md

我目前最推薦你的發布順序是：

1. 中文 5 到 6 分鐘主影片
2. 中文 Shorts 1：痛點版
3. 中文 Shorts 2：主流程版
4. 英文 3 到 4 分鐘精簡主影片
5. 英文 Shorts 1：核心概念版
6. 中文 12 分鐘完整教學放到後面再做
7. 英文 12 分鐘教學先不要急著做

所以不是「不行拍 6 支」，而是「現在不值得一口氣拍 6 支」。

至於你問英文不大好，適不適合拍英文版，我的答案是：適合，但要換打法。你不需要追求很漂亮的英文，也不需要像母語者。你真正需要的是短句、慢速、清楚。這也是我幫你做 15th_english_simple_script.md 的原因。那份稿子是專門為非母語者設計的，句子短、字簡單、停頓清楚，拿來念會比硬翻中文稿安全很多。

如果你要我現在直接替你拍板，我會這樣選：

中文主影片最適合的標題：
我做了一個不怕被打岔的待辦系統：NonBlockingLife

中文縮圖文字：
被打斷也回得去
Event Loop 任務系統

英文主影片最適合的標題：
I Built a Task System That Handles Interruptions

英文縮圖文字：
Handles Interruptions
Not a Todo App

如果你願意，我下一步可以直接幫你做「最終定稿版」，也就是直接產出：

1. 中文正式上片版：唯一標題、唯一縮圖字、唯一說明欄、唯一置頂留言
2. 英文正式上片版：唯一標題、唯一縮圖字、唯一說明欄、唯一置頂留言

你到時幾乎可以直接複製貼上。

Made changes.

---

好，這樣的節奏是對的。你現在手上其實已經有一整套可執行素材了，從企劃、口播、拍攝、上片到中英分流都能直接開始試。

目前 Promotion 目錄裡你可直接用的文件有：

- 企劃總稿：10th_discussion.md
- 中文口播稿：11th_voiceover_script.md
- 拍攝清單：12th_shooting_checklist.md
- 上片文案包：13th_upload_copy_pack.md
- 中英雙語策略：14th_bilingual_release_plan.md
- 英文簡化稿：15th_english_simple_script.md

你先試行非常合理。等你真的開始拍、剪、上片之後，問題通常會變得很具體，那時候我能幫得更準。像是：

1. 中文稿哪一段唸起來卡
2. 英文稿哪一句不自然
3. 哪個標題或縮圖比較適合
4. 影片節奏哪裡太慢
5. 上片後留言怎麼回比較好

有任何卡點，直接回這串接著問就可以。我會沿用現在這套脈絡幫你往下修，不用重來。

## [2026-03-11] 增強 SyncStatus 的體驗，順便更新文檔們。明天來準備拍影片

## [2026-03-10] 修正 Log 的錯誤，順便讓他可以搜尋

## [2026-03-09] 能夠顯示怎麼安裝到 GAS 上了

使用

```js
import gasCode from "../gas/程式碼.js?raw";
```

就可以使用該程式碼了。

## [2026-03-08] 能夠sync 了，明天想一下怎麼讓使用者容易安裝 GAS

## [2026-03-07] 同步了，但有問題

## [2026-03-06] 準備同步，目前在步驟 1

順便給正在跑的 task 加上計時

## [2026-03-05] 讓 scheduled callback 與 remindAfter 有作用

## [2026-03-04] 想說簡單的在 useEffect [] 裡面呼叫 handleRefreshCandidates 即可

錯誤訊息如下：

``` js
selection_cache.bulkAdd(): 7 of 7 operations failed. Errors: ConstraintError: Key already exists in the object store.
```

Gemini 有回答

1. `bulkAdd`改為使用 `bulkPut` 比較簡單，反正就複寫
2. 使用 `db.transaction('rw',TABLE,async()=>{...})` 這個就會強制clear 與 bulkAdd 是依序的

## [2026-03-02] 修改 Shortcuts 與一些datetime UI 顯示的問題

1. Shortcuts:
   1. [x] Scheduled: 因為打錯字
   2. [x] NBL_Timer: 做點修正

## [2026-02-28] 規劃一下 iOS 那端想要甚麼

1. [x] 開始`start` 後，就 **iPhone** 變單色，設30分鐘計時器
2. [x] `end`後，就 **iPhone** 變回原來顏色，設定10分鐘計時器
   1. [x] 如果是 Scheduled，若有 `Callback` ，表示 **iPhone** 要 `Remind_After` 分鐘後需要提醒使用者要切換另一個任務
3. [x] `inbox` 就直接加一個 inbox
4. [x] `interrupt` 按下去就開始 start interrupt，讓 **iPhone** 走 `start`
5. [x] `scheduled` 按下去會先開啟 **iPhone** calendar，然後，才寫入 `scheduled`

## [2026-02-27] 總算能正常關閉 EndDialog，且使用 Zustand 來管理頁面與 ShowEndDialog了

簡單講，就是 ref.current 有可能在渲染後被改了，所以，原本的open就沒用了

## [2026-02-25] 讓螢幕太小的改用 Dialog 來修改參數

## [2026-02-25] 修正視覺

## [2026-02-24] Tailwind 啟動，所以變得好漂亮

## [2026-02-24] 加入Interrupt action

## [2026-02-24] 自動添五個我常用的專案

## [2026-02-24] 加入精簡 change_log 的條目，因為有可能出現 add->update->delete 的情形，這種無需處理

## [2026-02-23] 加入 Log, handleStart, handleEnd 與 handleInterrupt

## [2026-02-22] 完成Selection_Cache 的雛型

## [2026-02-18] 修正自動更新table，現在要回iPhone 看看

## [2026-02-16] 提交到 Github 看看，這PWA能否運作

正在處理 iPhone 的部分，需要多180x180 的 icon

## [2026-02-16] 能用 iPhone add inbox 了

## [2026-02-16] 準備上 Github Page 請看 [discussion](Discussion\8th_disucssion.md#方案-agithub-actions-自動部署推薦)

## [2026-02-15] 已經完成第一個 inbox 編輯 (update/delete/new)

1. Github Copilot 將他寫到 [App.tsx](pwa\src\App.tsx) 裡面，先實驗，已經通過
2. 執行的話，得先 `cd pwa; npm run dev`

## [2026-02-15] 先安上串到 Google Sheets API adapter 的函數，但尚未實作

寫在 [sheetsAdapter.ts](pwa\src\db\sheetsAdapter.ts)

## [2026-02-12] Dexie 已經進來，尚未確認

1. 在 [sync.ts](pwa\src\db\sync.ts), [schema.ts](pwa\src\db\schema.ts) 與 [changeLog.ts](pwa\src\db\changeLog.ts)
2. Dexie 要使用 `import { Dexie, type Table } from 'dexie'` 而非 `import Dexie, {type Table } from 'dexie'`
3. 若某個檔案同時有 .ts 與 .js，他會記得 js 那個，就算刪除該.js檔案。所以，後來我就使用改檔名，等都改完後，就把VSCode關閉，再打開。再改回原來檔名，問題似乎就解決了。

## [2026-02-12] 準備處理 Dexie

## [2026-02-12] 對 Micro_Tasks 加點修正

[ ] 應該還有身心健康的log 與 Dashboard 才對，邏輯有一些些不同

## [2026-01-28] 加入可以加入 scheduled task 的API，若可以，順便把 iOS 的部分做出來

1. [handleAddScheduledTask](gas\src\Logic.js)
2. [addToScheduledTasks](gas/src/SheetsService.js)
3. [Cron得使用legacyMode:false](gas\src\Utils.js)

## [2026-01-27] 做些更新

1. [Logic.js](gas\src\Logic.js) 的 handleInterrupt 改為直接呼叫 handleEnd 來設定
2. [Utils.js](gas\src\Utils.js) 的 calculateCandidates 的 title 給他多告知 task 已經花的時間。

## [2026-01-25] 準備上到 GitHub

## [2026-01-25] 修正 Scheduled 裡面若沒有 cron_expr 在 END 時，要把 NextRun 給清掉，並且改為 WAITING

[Logic.js](gas\src\Logic.js) 的 `handleEnd` 宣告此要求。

[x] [加強提醒功能建議](./Discussion/6th_discussion.md#2026-01-25-ychsue-我目前是使用-start-時他會設定一個30分鐘的鬧鐘提醒我該起來了還是您有更好的建議)

   - 值得做，現在先不要。

## [2026-01-24] 修正 handleEnd gas 讀入日期字串可能會自動轉換為日期，導致比對錯誤的問題

目前只在 [SheetsService.js](gas\src\SheetsService.js) 的 `updateTaskInPool` 有看到，可能還有。

## [2026-01-24] 修改 handleEnd 好使他可以設定對的 NextRun (應該吧，再試用看看)

1. [Logic.js](gas\src\Logic.js) 因為由 crontab string 所得的日期有可能小於等於原本的 NextRun，照理講，我們提前執行他，應該要把NextRun 設到oldNextRun的後面才對。

## [2026-01-24] 修正 Query_Option 使之運作正常

1. [checkTimers.js](gas\src\checkTimers.js) 在GAS，放到時間驅動裡面呼叫， input arguments 似乎並非 `Null`，所以，只好以檢查是否有使用到的函數來辦理。
2. [Logic.js](gas\src\Logic.js) 提供 `handleQueryOptions` API，原理乃是由 `Selection_Cache` 抽取PENDING中的Task。
3. [SheetsService.js](gas\src\SheetsService.js) 在 `updateSelectionCache` 裡，將有用的資訊放入 `Selection_Cache` 裡面。
4. [Utils.js](gas\src\Utils.js) `calculateCandidates` 裡面多加入抽取出哪些 Task 當日所花時數要歸零，還有 Tasks 當日總花費時數
5. iOS 學到的教訓：
   1. 列表 (list) 吃 `string[]`，點選後，會傳回被點的 `string`，所以，得把 `options:{key:{....}}`，然後 `keys:[...]` 這兩個這樣子餵給 `iOS捷徑(Shortcuts)` 才行。
   2. 可以多次設定相同變數，這在 `Query_Options` 被點 list 後，執行 `開始新的 Task` 很重要，因為我們希望無論獨立執行或被列表調用 `開始新的Task` ，都能夠設定 `taskId`
   3. 傳出參數後，被執行的捷徑怎麼接收這參數呢？要使用 `設定變數`，然後它的來源要選 `捷徑輸入`，這樣就可以了。

## [2026-01-23] 準備 Query_Option 的前置作業，即 Selection_Cache 的填入

1. [checkTimers.js](gas\src\checkTimers.js) 放到 GAS 的每15分鐘 trigger
2. [Config.js](gas\src\Config.js) 統一 `TASK_STATUS`，這樣，才有辦法做決定順序用
3. [Logic.js](gas\src\Logic.js) 修正 `handleEnd` 的 `TASK_STATUS` 的輸出。
4. [SheetsService.js](gas\src\SheetsService.js) 填入 `Selection_Cache`
5. [Utils.js](gas\src\Utils.js) 考慮了 score 的計算，而 `Task_Pool` 的部分，根據Google AI 的建議，給予
   1. **基礎權重 (Priority)**：任務本身的重要性。
   2. **配額加權 (Quota Factor)**：根據剩餘可用時間調整。
   3. **飢餓加權 (Starvation/Recency)**：根據多久沒跑了來加分（避免某些任務被無限期擱置）。

## [2026-01-22] 在 iPhone 捷徑 上的 `結束Task` 加入自動加入行事曆與計時的功能

也將 [iPhone 捷徑](ios\Shortcuts_Setup.md) 也加進來，下一個看看用 Jelly 或者還是直接在 iPhone 上寫吧。

## [2026-01-21] 修正 Scheduled 的一些bug

這部份透過在 GAS 上寫 [test.js](gas\src\test.js)，然後使用 `偵錯` 就可以找出哪裡寫錯。

## [2026-01-21] 改良 Scheduled 的 NextRun 的邏輯

1. NextRun 由 `End` 的時候根據 `cron_expr` 或者 `callback`+`after_task`設定，
2. 直接下載 [croner.min.js](./gas/src/croner.min.js) 來使用，此專案為 [Croner](https://github.com/Hexagon/croner/tree/master)
3. 修改 [Logic.js](./gas/src/Logic.js) 的 handleEnd 好讓他可以 handle NextRun
4. [SheetsService.js](gas\src\SheetsService.js) 多了 `_sheetCache` ，這樣，就不會重複抓同一個 sheets 了
5. [utils.js](./gas/src/Utils.js) 有
   1. `parseToMinutes(takesTime)` 來將 `30m`, `1h`....變成分鐘數
   2. `getNextOccurrence(cronExpr, baseDate = new Date())` 則會將 crontab 字串變成一個 NextRun

## [2026-01-20] 加入 Scheduled Task 的邏輯

## [2026-01-20] 加入 Interrupt 的邏輯，修正小錯誤

## [2026-01-18] 準備加入 Inbox 的部分

## [2026-01-17] 先完成 Start 與 End 的部分

## [2026-01-16] Grok的幫助下，可以使用 `export` 而不會上傳到GAS 與 Copilot 幫忙寫的GAS 程式

可以做 Jest 測試

## [2026-01-15] 加入 Google Sheets 與簡易 GAS程式

[將Gemini的輸出轉為Markdown](https://safemarkdown.com/)

### Sheets Structure

1. **Dashboard**: Current system state & metrics. (看)
2. **Event_Log**: Raw telemetry (Timestamp, Action, Task). (分析用)
3. **Task_Pool**: Active projects & MacroTasks.
4. **Micro_Tasks**: Fast execution items (< 2 mins).
5. **Periodic_Config**: Rules for recurring events.
6. **Async_Await**: Callbacks & external dependency tracking. (如洗衣服)
