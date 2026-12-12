using System.Diagnostics;
using Avalonia.Controls;
using Avalonia.Input.Platform;
using Avalonia.Threading;
using Nbl.Bridge;

namespace Nbl.Desktop;

public sealed class DesktopHost : IDesktopHost
{
    private MainWindow? _main;
    private ClockWindow? _clock;

    private XdgNotificationService? _notificationService;
    private readonly Dictionary<string, Action> _notificationActions = [];
    private readonly Dictionary<string, HashSet<string>> _notificationActionIds = [];
    private readonly Dictionary<string, Action> _exportedNotificationActions = [];
    private readonly object _notificationActionsGate = new();
    private FreedesktopApplicationService? _applicationService;

    public NotificationMode NotificationMode { get; private set; } = NotificationMode.Auto;

    public Uri? BaseUri { get; set; }

    public void Attach(MainWindow main, ClockWindow clock)
    {
        _main = main;
        _clock = clock;
        NotificationMode = NotificationSettings.Load();

        if (!OperatingSystem.IsLinux() || NotificationMode == NotificationMode.Custom) return;

        try
        {
            _notificationService = new XdgNotificationService();
            _notificationService.ActionInvoked += HandlePortalAction;

            _applicationService = new FreedesktopApplicationService(
                ActivateExportedAction,
                ShowMainWindow,
                uris =>
                {
                    if (uris.Count > 0 && Uri.TryCreate(uris[0], UriKind.Absolute, out var uri))
                        OpenExternal(uri);
                    else
                        ShowMainWindow();
                });
            _ = InitializeApplicationServiceAsync(_applicationService);
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[nbl] XDG notification portal unavailable: {ex.Message}");
            _notificationService = null;
        }
    }

    private static async Task InitializeApplicationServiceAsync(FreedesktopApplicationService service)
    {
        try
        {
            await service.EnsureInitializedAsync().ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[nbl] D-Bus application service unavailable: {ex.Message}");
        }
    }

    public async Task DisposeAsync()
    {
        if (_applicationService is not null)
            await _applicationService.DisposeAsync().ConfigureAwait(false);
        if (_notificationService is IAsyncDisposable disposable)
            await disposable.DisposeAsync().ConfigureAwait(false);
    }

    private bool ActivateExportedAction(string action)
    {
        Action? callback;
        lock (_notificationActionsGate)
        {
            _exportedNotificationActions.TryGetValue(action, out callback);
        }
        if (callback is null) return false;
        Dispatcher.UIThread.Post(callback);
        return true;
    }

    public void SetNotificationMode(NotificationMode mode)
    {
        NotificationMode = mode;
        NotificationSettings.Save(mode);

        if (mode == NotificationMode.Custom)
        {
            _notificationService = null;
            return;
        }

        if (OperatingSystem.IsLinux() && _notificationService is null)
        {
            try
            {
                _notificationService = new XdgNotificationService();
                _notificationService.ActionInvoked += HandlePortalAction;
            }
            catch (Exception ex)
            {
                System.Diagnostics.Trace.WriteLine($"[nbl] XDG notification portal unavailable: {ex.Message}");
            }
        }
    }

    private void HandlePortalAction(string notificationId, string actionId)
    {
        Dispatcher.UIThread.Post(() =>
        {
            Action? callback;
            lock (_notificationActionsGate)
            {
                _notificationActions.TryGetValue(actionId, out callback);
            }
            ClearNotificationActions(notificationId);
            callback?.Invoke();
        });
    }



    public void ShowMainWindow()
    {
        Dispatcher.UIThread.Post(() =>
        {
            if (_main is null) return;
            _main.Show();
            if (_main.WindowState == WindowState.Minimized) _main.WindowState = WindowState.Normal;
            _main.Topmost = true;
            _main.Activate();
            Dispatcher.UIThread.Post(() => _main.Topmost = false);
        });
    }

    public void ShowClockWindow(int tabIndex = 0)
    {
        Dispatcher.UIThread.Post(() =>
        {
            if (_clock is null) return;
            _clock.ShowAndActivate(tabIndex);
        });
    }

    public async Task ShowNotification(ToastOptions options)
    {
        var notificationService = _notificationService;
        var usePortal = OperatingSystem.IsLinux()
            && NotificationMode != NotificationMode.Custom
            && notificationService is not null
            && (NotificationMode == NotificationMode.System || !options.Duration.HasValue);

        if (usePortal)
        {
            var actions = new List<NotificationButtonSpec>();
            ClearNotificationActions(options.Id);
            var actionIds = new HashSet<string>();
            foreach (var action in options.Actions)
            {
                var actionId = $"{options.Id}:{action.Id}";
                lock (_notificationActionsGate)
                {
                    _notificationActions[actionId] = action.OnInvoked;
                    if (action.Id.StartsWith("app.", StringComparison.Ordinal))
                        _exportedNotificationActions[action.Id] = action.OnInvoked;
                }
                actionIds.Add(actionId);
                actions.Add(new NotificationButtonSpec(action.Label, actionId));
            }

            if (options.Actions.Count == 0)
            {
                var openActionId = $"{options.Id}:open";
                lock (_notificationActionsGate)
                {
                    _notificationActions[openActionId] = options.IsAlarm ? () => ShowClockWindow(1) : ShowMainWindow;
                }
                actionIds.Add(openActionId);
                actions.Add(new NotificationButtonSpec(options.IsAlarm ? L10n.OpenClockMenuItem : L10n.Tray1Title, openActionId));
            }
            lock (_notificationActionsGate)
            {
                _notificationActionIds[options.Id] = actionIds;
            }

            try
            {
                await notificationService!.ShowAsync(new PortalNotificationRequest(
                    Id: options.Id,
                    Title: options.Title,
                    Body: options.Body,
                    Priority: options.IsAlarm ? "urgent" : "normal",
                    Buttons: actions
                ));
                return;
            }
            catch (Exception ex)
            {
                System.Diagnostics.Trace.WriteLine($"[nbl] Portal notification failed; using ToastWindow: {ex.Message}");
                ClearNotificationActions(options.Id);
                _notificationService = null;
            }
        }
        if (options.OnClick == null)
        {
            if (options.IsAlarm)
                options.OnClick = () => ShowClockWindow(1);
            else
                options.OnClick = ShowMainWindow;
        }
        ToastWindow.Show(options);
    }

    private void ClearNotificationActions(string notificationId)
    {
        lock (_notificationActionsGate)
        {
            if (_notificationActionIds.TryGetValue(notificationId, out var actionIds))
            {
                foreach (var actionId in actionIds)
                    _notificationActions.Remove(actionId);
                _notificationActionIds.Remove(notificationId);
            }
        }
        if (_notificationService is not null)
        {
            _ = _notificationService.RemoveAsync(notificationId);
        }
    }

    public void OpenExternal(Uri uri)
    {
        var url = uri.ToString();
        // 分成 windows, linux & OSX
        if (OperatingSystem.IsWindows())
        {
            Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
        }
        else if (OperatingSystem.IsLinux())
        {
            var psi = new ProcessStartInfo("xdg-open")
            {
                UseShellExecute = false,
                CreateNoWindow = true
            };
            psi.ArgumentList.Add(url);
            Process.Start(psi);
        }
        else if (OperatingSystem.IsMacOS())
        {
            Process.Start("open", url);
        }
    }
        
        

    public void Share(string title, string text) =>
        Dispatcher.UIThread.Post(async () =>
        {
            var clipboard = _main is null ? null : TopLevel.GetTopLevel(_main)?.Clipboard;
            if (clipboard is null) return;
            await clipboard.SetTextAsync(string.IsNullOrEmpty(title) ? text : $"{title}\n{text}");
            await ShowNotification(new ToastOptions { Title = "NonBlockingLife", Body = L10n.CopiedToClipboard, IsAlarm = false, OnClick = ShowMainWindow });
        });

    public void OpenSoundsFolder()
    {
        Dispatcher.UIThread.Post(() =>
        {
            if (_main is null) return;
            var folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "NonBlockingLife", "Sounds");
            if (!Directory.Exists(folder)) Directory.CreateDirectory(folder);
            Process.Start(new ProcessStartInfo(folder) { UseShellExecute = true });
        });
    }

    public async Task<string?> ExecuteJS(string script)
    {
        if (_main is null) return null;
        return await _main.ExecuteJS(script);
    }

}
