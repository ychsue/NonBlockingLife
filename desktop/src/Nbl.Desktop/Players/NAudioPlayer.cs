using Nbl.Bridge;
using NAudio.Wave;
using System.Runtime.CompilerServices;

namespace Nbl.Desktop.Players;

internal static class NAudioPlayerRegistration
{
    [ModuleInitializer]
    internal static void Register()
    {
        AudioPlayerFactory.RegisterFactory(() => new NAudioPlayer());
    }
}

/// <summary>Windows：NAudio 循環播放。sound 為 null 時播放內建 DEFAULT.mp3，否則為檔案路徑。</summary>
public sealed class NAudioPlayer : IAudioPlayer
{
    private WaveOutEvent? _output;
    private WaveStream? _reader;

    public void PlayLoop(string? sound)
    {
        Stop();
        var path = !string.IsNullOrEmpty(sound) && File.Exists(sound) ? sound : AudioPlayerFactory.ExtractDefaultSound();
        var reader = new MediaFoundationReader(path);
        var output = new WaveOutEvent();
        try
        {
            output.Init(new LoopStream(reader));
            output.Play();
        }
        catch
        {
            output.Dispose();
            reader.Dispose();
            throw;
        }
        (_reader, _output) = (reader, output);
    }

    public void Stop()
    {
        var (output, reader) = (_output, _reader);
        (_output, _reader) = (null, null);
        output?.Stop();
        output?.Dispose();
        reader?.Dispose();
    }

    private sealed class LoopStream : WaveStream
    {
        private readonly WaveStream _source;
        public LoopStream(WaveStream source) => _source = source;
        public override WaveFormat WaveFormat => _source.WaveFormat;
        public override long Length => _source.Length;
        public override long Position
        {
            get => _source.Position;
            set => _source.Position = value;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            var total = 0;
            while (total < count)
            {
                var n = _source.Read(buffer, offset + total, count - total);
                if (n == 0)
                {
                    if (_source.Position == 0) break; // 空檔案，避免無窮迴圈
                    _source.Position = 0;
                    continue;
                }
                total += n;
            }
            return total;
        }
    }
}