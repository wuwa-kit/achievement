using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Threading;

namespace Wuwa.Desktop;

public partial class MissingWebView2Window : Window
{
    internal const string DownloadUrl = "https://go.microsoft.com/fwlink/?linkid=2124701";
    private readonly JsonElement text;
    private readonly DispatcherTimer copyFeedbackTimer = new() { Interval = TimeSpan.FromSeconds(2) };

    public MissingWebView2Window()
    {
        var language = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "zh" ? "zh-CN" : "en";
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream($"Locale.{language}.json")!;
        using var document = JsonDocument.Parse(stream);
        text = document.RootElement.GetProperty("native").Clone();
        InitializeComponent();
        Title = document.RootElement.GetProperty("common").GetProperty("desktopTitle").GetString()!;
        Heading.Text = Text("webView2Missing");
        Details.Text = Text("webView2InstallDetails");
        DownloadLink.Text = DownloadUrl;
        CopyButton.Content = Text("webView2CopyLink");
        OpenButton.Content = Text("webView2OpenLink");
        copyFeedbackTimer.Tick += (_, _) =>
        {
            copyFeedbackTimer.Stop();
            CopyButton.Content = Text("webView2CopyLink");
        };
        Closed += (_, _) => copyFeedbackTimer.Stop();
    }

    private string Text(string key) => text.GetProperty(key).GetString()!;

    private void CopyLink(object sender, RoutedEventArgs e)
    {
        try
        {
            Clipboard.SetText(DownloadUrl);
            CopyButton.Content = Text("webView2LinkCopied");
            copyFeedbackTimer.Stop();
            copyFeedbackTimer.Start();
        }
        catch (ExternalException)
        {
            MessageBox.Show(this, Text("webView2CopyFailed"), Title, MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void OpenLink(object sender, RoutedEventArgs e)
    {
        try { Process.Start(new ProcessStartInfo(DownloadUrl) { UseShellExecute = true }); }
        catch (Win32Exception)
        {
            MessageBox.Show(this, Text("webView2OpenFailed"), Title, MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }
}
