using System.Text.Json;
using Nbl.Bridge;

namespace Nbl.Desktop;

public static class NotificationSettings
{
    private static readonly string Path = System.IO.Path.Combine(DataPaths.Root, "notification.json");

    public static NotificationMode Load()
    {
        try
        {
            if (!File.Exists(Path)) return NotificationMode.Auto;
            using var stream = File.OpenRead(Path);
            var value = JsonSerializer.Deserialize<NotificationSettingsFile>(stream);
            return value?.Mode switch
            {
                "system" => NotificationMode.System,
                "custom" => NotificationMode.Custom,
                _ => NotificationMode.Auto
            };
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[nbl] notification settings load failed: {ex.Message}");
            return NotificationMode.Auto;
        }
    }

    public static void Save(NotificationMode mode)
    {
        try
        {
            Directory.CreateDirectory(DataPaths.Root);
            var value = mode switch
            {
                NotificationMode.System => "system",
                NotificationMode.Custom => "custom",
                _ => "auto"
            };
            var json = JsonSerializer.Serialize(new NotificationSettingsFile { Mode = value });
            File.WriteAllText(Path, json);
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[nbl] notification settings save failed: {ex.Message}");
        }
    }

    private sealed class NotificationSettingsFile
    {
        public string? Mode { get; set; }
    }
}
