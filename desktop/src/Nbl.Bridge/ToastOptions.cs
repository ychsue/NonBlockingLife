namespace Nbl.Bridge;

public class ToastOptions
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public bool IsAlarm { get; set; } = false;

    public bool ClickToClose { get; set; } = true;

    /// <summary>預計花多少時間（例如用於專案計時）。若為 null 則使用預設行為。</summary>
    public TimeSpan? Duration { get; set; }

    /// <summary>點擊 Toast 時觸發的行為（不會自動關閉視窗）</summary>
    public Action? OnClick { get; set; }

    /// <summary>Toast 關閉時觸發（例如停止對應的鈴聲）。</summary>
    public Action? OnClosed { get; set; }

    /// <summary>通知可提供的通用動作；Portal 與 Toast 實作各自行對應。</summary>
    public IReadOnlyList<ToastAction> Actions { get; set; } = Array.Empty<ToastAction>();
}

public sealed record ToastAction(string Id, string Label, Action OnInvoked);
