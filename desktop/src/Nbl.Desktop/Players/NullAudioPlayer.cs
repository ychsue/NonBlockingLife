using Nbl.Bridge;

namespace Nbl.Desktop.Players;

/// <summary>沒有可用音訊後端的平台：不出聲。</summary>
public sealed class NullAudioPlayer : IAudioPlayer
{
    public void PlayLoop(string? sound) { }
    public void Stop() { }
}