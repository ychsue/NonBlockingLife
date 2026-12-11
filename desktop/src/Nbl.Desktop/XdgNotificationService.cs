using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Avalonia.Threading;
using Tmds.DBus.Protocol;

namespace Nbl.Desktop;

public sealed record NotificationButtonSpec(string Label, string Action);

public sealed record PortalNotificationRequest(
    string Id,
    string Title,
    string Body,
    string Priority = "high",
    IReadOnlyList<NotificationButtonSpec>? Buttons = null
);

public sealed class XdgNotificationService : IAsyncDisposable
{
    private const string PortalService = "org.freedesktop.portal.Desktop";
    private const string PortalPath = "/org/freedesktop/portal/desktop";
    private const string NotificationInterface = "org.freedesktop.portal.Notification";

    private readonly DBusConnection _connection;
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private IDisposable? _actionSubscription;
    private bool _initialized;

    public event Action<string, string>? ActionInvoked;

    public XdgNotificationService()
    {
        var address = DBusAddress.Session
            ?? Environment.GetEnvironmentVariable("DBUS_SESSION_BUS_ADDRESS")
            ?? throw new InvalidOperationException("D-Bus session address is not available.");

        _connection = new DBusConnection(address);
    }

    public async Task EnsureInitializedAsync(CancellationToken cancellationToken = default)
    {
        if (_initialized) return;

        await _initLock.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            if (_initialized) return;

            await _connection.ConnectAsync().ConfigureAwait(false);

            // 對齊 0.94.1 簽章：
            _actionSubscription = await _connection.WatchSignalAsync(
                sender: PortalService,
                path: PortalPath,
                @interface: NotificationInterface,
                signal: "ActionInvoked",
                reader: static (Message message, object? _) =>
                {
                    var bodyReader = message.GetBodyReader();
                    var id = bodyReader.ReadString();
                    var action = bodyReader.ReadString();
                    return (Id: id, Action: action);
                },
                handler: static (Notification<(string Id, string Action)> notification) =>
                {
                    if (notification.IsCompletion)
                        return;

                    if (notification.State is XdgNotificationService service)
                    {
                        service.ActionInvoked?.Invoke(notification.Value.Id, notification.Value.Action);
                    }
                },
                emitOnCapturedContext: false,
                flags: ObserverFlags.None,
                state: this
            ).ConfigureAwait(false);
            _initialized = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    public async Task ShowAsync(PortalNotificationRequest request, CancellationToken cancellationToken = default)
    {
        if (!OperatingSystem.IsLinux())
            return;

        await EnsureInitializedAsync(cancellationToken).ConfigureAwait(false);

        var writer = _connection.GetMessageWriter();
        writer.WriteMethodCallHeader(
            destination: PortalService,
            path: PortalPath,
            @interface: NotificationInterface,
            member: "AddNotification",
            signature: "sa{sv}"
        );

        var notification = new Dict<string, VariantValue>
        {
            { "title", VariantValue.String(request.Title) },
            { "body", VariantValue.String(request.Body) },
            { "priority", VariantValue.String(request.Priority) }
        };

        if (request.Buttons is { Count: > 0 })
        {
            var buttonsArray = new Array<Dict<string, VariantValue>>();
            foreach (var btn in request.Buttons)
            {
                buttonsArray.Add(new Dict<string, VariantValue>
                {
                    { "label", VariantValue.String(btn.Label) },
                    { "action", VariantValue.String(btn.Action) }
                });
            }
            notification.Add("buttons", buttonsArray.AsVariantValue());
        }

        writer.WriteString(request.Id);
        writer.WriteDictionary(notification);

        await _connection.CallMethodAsync(writer.CreateMessage()).ConfigureAwait(false);
    }

    public async Task RemoveAsync(string id, CancellationToken cancellationToken = default)
    {
        if (!OperatingSystem.IsLinux())
            return;

        await EnsureInitializedAsync(cancellationToken).ConfigureAwait(false);

        var writer = _connection.GetMessageWriter();
        writer.WriteMethodCallHeader(
            destination: PortalService,
            path: PortalPath,
            @interface: NotificationInterface,
            member: "RemoveNotification",
            signature: "s"
        );

        writer.WriteString(id);

        await _connection.CallMethodAsync(writer.CreateMessage()).ConfigureAwait(false);
    }

    private static void WriteDictEntryString(MessageWriter writer, string key, string value)
    {
        writer.WriteDictionaryEntryStart();
        writer.WriteString(key);
        writer.WriteSignature("s");
        writer.WriteString(value);
    }

    public async ValueTask DisposeAsync()
    {
        _actionSubscription?.Dispose();
        _connection.Dispose();
        _initLock.Dispose();
        await Task.CompletedTask;
    }
}