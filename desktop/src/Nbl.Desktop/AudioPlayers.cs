using Avalonia.Platform;
using Nbl.Desktop.Players;
using Nbl.Bridge;

namespace Nbl.Desktop;

public static class AudioPlayerFactory
{
    private static Func<IAudioPlayer>? _factory;

    public static void RegisterFactory(Func<IAudioPlayer> factory)
    {
        _factory = factory;
    }
    // 以執行期的 OS 判斷平台，不需要在 csproj 做條件編譯
    public static IAudioPlayer Create() => _factory?.Invoke() ?? new NullAudioPlayer();

    /// <summary>把內建的 DEFAULT.mp3 落地成暫存檔（播放器多半只認檔案路徑，不認 avares://）。</summary>
    internal static string ExtractDefaultSound()
    {
        var path = Path.Combine(Path.GetTempPath(), "NonBlockingLife", "DEFAULT.mp3");
        if (File.Exists(path)) return path;
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        using var asset = AssetLoader.Open(new Uri("avares://Nbl.Desktop/Assets/DEFAULT.mp3"));
        var tmp = path + "." + Environment.ProcessId + ".tmp";
        using (var fs = File.Create(tmp)) asset.CopyTo(fs);
        File.Move(tmp, path, overwrite: true);
        return path;
    }
}


