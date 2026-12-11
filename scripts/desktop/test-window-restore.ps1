$ErrorActionPreference = 'Stop'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class WwBoxWindowProbe {
    public delegate bool EnumProc(IntPtr h, IntPtr p);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr p);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int cmd);
    [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int height, bool repaint);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
    [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int size);
    public static IntPtr Find(uint pid) {
        IntPtr found = IntPtr.Zero;
        EnumWindows((h,p) => { uint id; GetWindowThreadProcessId(h,out id); var title = new System.Text.StringBuilder(256); GetWindowText(h,title,256); if(id == pid && IsWindowVisible(h) && (title.ToString().Contains("呜呜") || title.ToString().Contains("WwBox"))) { found=h; return false; } return true; }, IntPtr.Zero);
        return found;
    }
}
"@
$root = Join-Path (Get-Location) ('artifacts/window-restore-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path "$root/data" | Out-Null
$binary = (Resolve-Path -LiteralPath 'src-tauri/target/debug/wwbox.exe').Path
function Start-TestApp {
    $info = [Diagnostics.ProcessStartInfo]::new($binary)
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.Environment['WUWA_TAURI_DATA_DIR'] = "$root/data"
    return [Diagnostics.Process]::Start($info)
}
function Read-Window($handle) {
    $rect = [WwBoxWindowProbe+Rect]::new()
    [void][WwBoxWindowProbe]::GetWindowRect($handle, [ref]$rect)
    return @{ maximized = [WwBoxWindowProbe]::IsZoomed($handle); left = $rect.Left; top = $rect.Top; width = $rect.Right-$rect.Left; height = $rect.Bottom-$rect.Top }
}
function Wait-Window($process) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while ($timer.Elapsed.TotalSeconds -lt 20) {
        if ($process.HasExited) { throw 'Application exited before showing its window' }
        $handle = [WwBoxWindowProbe]::Find($process.Id)
        if ($handle -ne [IntPtr]::Zero) { return $handle }
        Start-Sleep -Milliseconds 1
    }
    throw 'Window did not become visible'
}
function Close-TestApp($process, $handle) {
    Write-Host "Closing process $($process.Id), window $handle"
    [void][WwBoxWindowProbe]::PostMessage($handle, 0x10, [IntPtr]::Zero, [IntPtr]::Zero)
    if (-not $process.WaitForExit(10000)) { throw 'Application did not close' }
    if ($process.ExitCode -ne 0) { throw 'Application failed' }
}
$results = @()
foreach ($theme in @('dark','light')) {
    @{theme=$theme; language='zh-CN'; zoom=1} | ConvertTo-Json | Set-Content -LiteralPath "$root/data/settings.json"
    $process = Start-TestApp
    try {
        $handle = Wait-Window $process
        $instanceMutex = [Threading.Mutex]::OpenExisting('li.songe.wwbox.debug-sim')
        $instanceMutex.Dispose()
        [void][WwBoxWindowProbe]::ShowWindowAsync($handle,9)
        Start-Sleep -Milliseconds 150
        [void][WwBoxWindowProbe]::MoveWindow($handle,180,140,1000,700,$true)
        Start-Sleep -Milliseconds 150
        $normal = Read-Window $handle
        [void][WwBoxWindowProbe]::ShowWindowAsync($handle,3)
        Start-Sleep -Milliseconds 250
        if (-not [WwBoxWindowProbe]::IsZoomed($handle)) { throw 'Failed to maximize test window' }
        Close-TestApp $process $handle
    } finally { if (-not $process.HasExited) { $process.Kill() } }
    $statePath = "$root/data/.window-state.json"
    $saved = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    if (-not $saved.main.maximized) { throw 'Maximized state was not persisted' }
    $process = Start-TestApp
    try {
        $handle = Wait-Window $process
        $first = Read-Window $handle
        if (-not $first.maximized) { throw 'First visible window was not maximized' }
        $timer = [Diagnostics.Stopwatch]::StartNew()
        $samples = 0
        while ($timer.Elapsed.TotalSeconds -lt 1) {
            $current = Read-Window $handle
            foreach ($key in @('maximized','left','top','width','height')) {
                if ($current[$key] -ne $first[$key]) { throw "Visible startup geometry changed: $key" }
            }
            $samples++
            Start-Sleep -Milliseconds 1
        }
        [void][WwBoxWindowProbe]::ShowWindowAsync($handle,9)
        Start-Sleep -Milliseconds 250
        $restored = Read-Window $handle
        foreach ($key in @('left','top','width','height')) {
            if ($restored[$key] -ne $normal[$key]) { throw "Normal geometry was not restored: $key" }
        }
        $results += @{theme=$theme; firstVisible=$first; samples=$samples; restored=$restored; passed=$true}
        Close-TestApp $process $handle
    } finally { if (-not $process.HasExited) { $process.Kill() } }
}
$results | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$root/result.json"
$results | ConvertTo-Json -Depth 5
Write-Output "PASS: maximized restart and normal geometry restoration; results: $root/result.json"
