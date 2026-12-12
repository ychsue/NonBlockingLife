using Avalonia.Threading;
using Tmds.DBus.Protocol;

namespace Nbl.Desktop;

public sealed class FreedesktopApplicationService : IAsyncDisposable, IPathMethodHandler
{
    public const string BusName = "io.github.ychsue.nonblockinglife";
    public const string ObjectPath = "/io/github/ychsue/nonblockinglife";
    public const string ApplicationInterface = "org.freedesktop.Application";

    private readonly DBusConnection _connection;
    private readonly Func<string, bool> _activateAction;
    private readonly Action _activate;
    private readonly Action<IReadOnlyList<string>> _open;
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private bool _initialized;

    public string Path => ObjectPath;
    public bool HandlesChildPaths => false;

    public FreedesktopApplicationService(
        Func<string, bool> activateAction,
        Action activate,
        Action<IReadOnlyList<string>> open)
    {
        _activateAction = activateAction;
        _activate = activate;
        _open = open;

        var address = DBusAddress.Session
            ?? Environment.GetEnvironmentVariable("DBUS_SESSION_BUS_ADDRESS")
            ?? throw new InvalidOperationException("D-Bus session address is not available.");
        _connection = new DBusConnection(address);
    }

    public async Task EnsureInitializedAsync(CancellationToken cancellationToken = default)
    {
        if (!OperatingSystem.IsLinux()) return;
        if (_initialized) return;

        await _initLock.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            if (_initialized) return;
            await _connection.ConnectAsync().ConfigureAwait(false);
            _connection.AddMethodHandler(this);

            var acquired = await _connection.TryRequestNameAsync(
                BusName,
                RequestNameOptions.AllowReplacement).ConfigureAwait(false);
            if (!acquired)
                throw new InvalidOperationException($"D-Bus name is already owned: {BusName}");

            _initialized = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_initialized)
        {
            await _connection.ReleaseNameAsync(BusName).ConfigureAwait(false);
        }
        _connection.RemoveMethodHandler(ObjectPath);
        _connection.Dispose();
        _initLock.Dispose();
    }

    public ValueTask HandleMethodAsync(MethodContext context)
    {
        try
        {
            var message = context.Request;
            if (!string.Equals(message.InterfaceAsString, ApplicationInterface, StringComparison.Ordinal))
            {
                context.ReplyUnknownMethodError();
                return ValueTask.CompletedTask;
            }

            switch (message.MemberAsString)
            {
                case "Activate":
                    message.GetBodyReader().ReadDictionaryOfStringToVariantValue();
                    Dispatcher.UIThread.Post(_activate);
                    ReplyEmpty(context);
                    break;
                case "Open":
                    {
                        var reader = message.GetBodyReader();
                        var uris = reader.ReadArrayOfString();
                        reader.ReadDictionaryOfStringToVariantValue();
                        ReplyEmpty(context);
                        Dispatcher.UIThread.Post(() => _open(uris));
                        break;
                    }
                case "ActivateAction":
                    {
                        var reader = message.GetBodyReader();
                        var action = reader.ReadString();
                        var parameter = reader.ReadArrayOfVariantValue();
                        reader.ReadDictionaryOfStringToVariantValue();
                        var handled = _activateAction(action);
                        if (!handled)
                            context.ReplyUnknownMethodError();
                        else
                            ReplyEmpty(context);
                        break;
                    }
                default:
                    context.ReplyUnknownMethodError();
                    break;
            }
        }
        catch (Exception ex)
        {
            context.HandleException(ex, shouldDisconnect: false);
        }
        return ValueTask.CompletedTask;
    }

    private static void ReplyEmpty(MethodContext context)
    {
        var writer = context.CreateReplyWriter(null);
        context.Reply(writer.CreateMessage());
    }
}
