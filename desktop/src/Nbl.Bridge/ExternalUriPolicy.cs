namespace Nbl.Bridge;

/// <summary>殼內 WebView 導向非 PWA origin 時，允許交給作業系統開啟的 URI（其餘一律丟棄）。</summary>
public static class ExternalUriPolicy
{
    private static readonly HashSet<string> BlockedSchemes = new(StringComparer.OrdinalIgnoreCase)
    {
        "javascript", "vbscript", "data", "blob", "about",
        "file", "nonblockinglife",
    };

    public static bool IsSafe(Uri uri) =>
        uri.IsAbsoluteUri
        && !string.IsNullOrWhiteSpace(uri.Scheme)
        && !BlockedSchemes.Contains(uri.Scheme);
}
