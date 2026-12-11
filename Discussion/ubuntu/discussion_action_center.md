# 試著在 Linux 上加上使用 org.freedesktop.portal.Notification

## [2026-12-11] ychsue補充
因為 flathub reviewer 說我的 Notifications 在 Linux desktop 上沒有正常顯示，建議使用 Notification portal 來取代原本的方式。
我和 Gemini 討論了之後，決定在 Linux 上讓使用者預設使用 org.freedesktop.portal.Notification 來顯示通知。
[14:10] 準備Linux 提供 org.freedesktop.portal.Notification 的支援

### 目前 （目標先能看到、能動，但顯然還有得改進）
1. 可以跳出 Notification portal 的通知。也有按鈕可以互動。然而點 Notification 本身只是讓通知消失，得按按鈕才可以。
2. 目前只給兩個 action，而這兩個 action 是傳文字，而我原本的因為有使用到如
```csharp
    await host.ShowNotification(new ToastOptions { Title = "⏰ NonBlockingLife", Body = due.Label, IsAlarm = true, OnClosed = () => _audio.Stop(key) });
```
    來停止音效，因此，這裡不曉得怎麼掛給該 button。
3. 在 Action Center 裡面沒辦法一直保持出現狀態，而且也沒有進度條可以顯示。
    - 所以，是使用 priority low ，然後有 duration 的通知，就每分鐘更新一次嗎？
4. 我原本的 `host.ShowNotification` 不是 async 的，現在變成 async，因此，許多地方都得改成 `await host.ShowNotification(...)`。
    - 我怕這改動會影響使用原本方式的平台，如 Windows 11。
    - 在 [App.axaml.cs](/desktop/src/Nbl.Desktop/App.axaml.cs) 裡面的 `OnFrameworkInitializationCompleted` 沒辦法直接使用 `async host.ShowNotification`，因為該方法本身不是 async，因此透過 `Dispatcher.UIThread.Post(async () => await host.ShowNotification(...))` 來呼叫。
5. 由於改走 action center，而現在暫時沒辦法點該Notification直接關閉音效，因此，發現有個問題，那就是我的 [ClockWindow](/desktop/src/Nbl.Desktop/ClockWindow.cs) 在畫面上只能知道排隊中的有哪幾個，卻無法知道誰正在播放，也沒推頂，有好的建議嗎？

### 討論
所以，確認可以使用 org.freedesktop.portal.Notification 來顯示通知，並且能夠透過按鈕互動來開啟相應的視窗。
1. 您覺得根據 reviewer 的意見，朝這個方向好嗎？還是您有更好的想法？
2. 若照現在的作法，在這個 branch `feature/ubuntu-action-center` 裡 commit 的部份，有沒有bug 或需要注意的地方？
3. 所以，若要在 Linux 上才引進 XdgNotificationService，顯然這個檔案要被其他平台排除 `<Compile Remove` 嗎？
4. 所以，我需要在 MainWindow 多加一個 MenuItem 可能叫做 `設定`，其中一個元素就是 toggle 是要用 action center 還是自製的 Notification 嗎？
    * 所以，顯然，我也得像 ClockWindow 那樣，需要存 Avalonia 的設定，來記錄使用者切換是否選擇使用 action center。對嗎？
    * action center 就當作Linux下的預設，是比較文靜的通知方式，使用者打開action center 才會看到通知，使用者可以透過設定切換回自製的 Notification。
    * 會有Linux平台沒有 action center 嗎？
5. 現在少了停止音效（不過，音效只有一個，也許就直接 _audio.stopAll() 就好），那麼，若很難改造 string action，那就設參數，然後呼叫 _audio.stopAll()，如何處理比較好？
6. 能否盡量對齊 [ToastWindow](/desktop/src/Nbl.Desktop/ToastWindow.cs) 與 [ToastOptions](/desktop/src/Nbl.Desktop/ToastOptions.cs) 的設計，讓兩者在使用上盡量有一致性？如果很難，可以取捨，畢竟， action center 或 portal notification 本來就屬於系統的，無法完全控制其行為。
7. 以上並非定案，請先討論，謝謝。

## MAI Code 2 的建議（2026-12-11）

建議先保留 `ToastWindow`，把 Linux 的 `org.freedesktop.portal.Notification` 當成通知後端之一，而不是直接取代所有平台或移除現有通知方式。

設計方向：

1. Linux 優先嘗試 Portal Notification；如果服務不存在、DBus 初始化失敗或呼叫失敗，就自動回退到現有 `ToastWindow`。
2. Windows 與 macOS 維持原本的 `ToastWindow`；不要因為介面改成 async 影響兩個平台原本的行為。
3. 不要把 Portal action 字串直接綁成平台實作細節。通知應保留通用的 action ID 與 callback，由 `DesktopHost` 將 action 轉成對應視窗或音效動作。
4. 鬧鐘與計時器至少提供兩種明確動作：開啟 ClockWindow，以及停止對應鈴聲；鈴聲停止不能只依賴 `OnClosed`，因為桌面可能不會回報點擊或關閉。
5. 進度條仍以 `ToastWindow` 為主。Portal/Action Center 的常駐時間與進度條由桌面殼控制，程式不應每分鐘更新通知或假設通知一定長期保留。
6. 短期不需要新增通知模式設定頁；未來若要讓使用者切換，才將 Portal、自製 Toast 與自動回退等選項存入 `DataPaths.Root` 的設定 JSON。
7. ClockWindow 應直接向 `AlarmAudioManager` 取得正在播放的 key，並顯示「正在播放」與對應停止鈴聲按鈕，不需要由 Portal notification reverse 推回來源。

## [2026-12-11] ychsue補充
1. 我剛剛測了，效果極好。那麼，您覺得現在讓使用者可以選擇是否使用 Custom Notification 會是一個合理的設計嗎？現在差別就在於使用者沒辦法一直看到通知進度與進程。點了就會消失(無論是通知本身還是按鈕）。只好讓使用者習慣別沒事把他點掉？（好像也可以）
2. 有一個困擾我的點是，在Linux（Windows 不會）我點 Open，如果此App已經打開，而他前面被像是 VSCode 擋住，視窗不會自動跳到最前面，使用者可能會以為沒有反應。這個問題該如何解決呢？若很難就再想想沒關係。

## [2026-12-11] MAI Code 2 實作簡述

- 已在 MainWindow 的選單加入 Linux「通知」設定，提供 `自動 / 系統通知 / 自製通知` 三種模式。
- `自動`：Linux 一般通知優先使用 Portal，有 Duration 或進度需求時使用 Custom Toast；Portal 失敗會回退 Custom Toast。Windows/macOS 維持原本 Toast。
- `系統通知`：Linux 優先使用 Portal；服務不可用時仍回退 Custom Toast，避免通知消失。
- `自製通知`：全部走原有 `ToastWindow`。
- 使用者選擇會存入 `DataPaths.Root/notification.json`。
- 已將 Portal action callback 改為以 notification ID 管理；執行 action 或重複通知同一 ID 時會清理 callback。
- 鬧鐘與計時器的 Open、Stop 按鈕文字已改走 `L10n`。
- ClockWindow 的正在播放文字已改用既有 `L10n.CW_IsPlaying`。
- 打開 MainWindow／ClockWindow 時會嘗試解除最小化、短暫置頂並呼叫 `Activate()`；Wayland 無法保證取得前景焦點，因此不強制反覆搶焦點。

## [2026-12-11] ychsue補充
對了，有個怪現象，那就是當我按 SystemNotification 的按鈕，比方停止音效，他的滑鼠游標會變成一直在轉圈圈的樣子，恐怕有持續1分鐘，這期間無論我做什麼，他都是那個樣子，請問您知道原因嗎？