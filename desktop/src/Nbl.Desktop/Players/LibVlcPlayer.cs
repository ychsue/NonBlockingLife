using LibVLCSharp.Shared;
using Nbl.Bridge;
using System.Runtime.CompilerServices;

namespace Nbl.Desktop.Players;

internal static class LibVlcPlayerRegistration
{
    [ModuleInitializer]
    internal static void Register()
    {
        AudioPlayerFactory.RegisterFactory(() => new LibVlcPlayer());
    }
}
/// <summary>macOS：LibVLCSharp 循環播放。需要系統安裝 libvlc（例如 apt install libvlc-dev vlc）。</summary>
public sealed class LibVlcPlayer : IAudioPlayer
{
    private LibVLC? _vlc;
    private MediaPlayer? _player;

    public void PlayLoop(string? sound)
    {
        Stop();
        if (_vlc is null)
        {
            Core.Initialize(); // 找不到 libvlc 時會丟例外，由 AlarmAudioManager 記錄後略過
            _vlc = new LibVLC("--no-video");
        }
        var path = !string.IsNullOrEmpty(sound) && File.Exists(sound) ? sound : AudioPlayerFactory.ExtractDefaultSound();
        using var media = new Media(_vlc, path, FromType.FromPath);
        media.AddOption(":input-repeat=65535");
        _player = new MediaPlayer(media);
        _player.Play();
    }

    public void Stop()
    {
        var player = _player;
        _player = null;
        if (player is null) return;
        player.Stop();
        player.Dispose();
    }
}