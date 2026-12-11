$testRoot = [IO.Path]::GetFullPath((Join-Path (Get-Location) ('artifacts/uninstall-check-' + [guid]::NewGuid().ToString('N'))))
$artifactRoot = [IO.Path]::GetFullPath((Join-Path (Get-Location) 'artifacts')) + [IO.Path]::DirectorySeparatorChar
if (-not $testRoot.StartsWith($artifactRoot, [StringComparison]::OrdinalIgnoreCase)) { throw 'Test directory is outside artifacts' }
New-Item -ItemType Directory -Path $testRoot | Out-Null
$testData = Join-Path $testRoot 'WwBoxData'
$outside = Join-Path $testRoot 'game-resources'
$devData = Join-Path $testRoot 'WwBoxData-dev'
New-Item -ItemType Directory -Path $testData,$outside,$devData | Out-Null
Set-Content -LiteralPath (Join-Path $testData 'settings.json') -Value '{}'
Set-Content -LiteralPath (Join-Path $outside 'keep.txt') -Value 'game resource'
Set-Content -LiteralPath (Join-Path $devData 'keep.txt') -Value 'developer data'
New-Item -ItemType Junction -Path (Join-Path $testData 'game-link') -Target $outside | Out-Null
$hook = (Resolve-Path -LiteralPath 'src-tauri/windows/installer-hooks.nsh').Path
$hookSource = Get-Content -LiteralPath $hook -Raw
if (-not $hookSource.Contains('!define WWBOX_USER_DATA_PATH "$LOCALAPPDATA\WwBoxData"')) {
    throw 'Uninstaller must target the current LocalAppData data directory'
}
$template = @'
Unicode true
RequestExecutionLevel user
SilentInstall silent
SilentUnInstall silent
Name "WwBox cleanup test"
OutFile "fixture.exe"
!include MUI2.nsh
!include FileFunc.nsh
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "TradChinese"
!insertmacro MUI_LANGUAGE "Japanese"
!insertmacro MUI_LANGUAGE "Korean"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Portuguese"
!insertmacro MUI_LANGUAGE "Thai"
Var DeleteAppDataCheckboxState
Var UpdateMode
!define WWBOX_USER_DATA_PATH "@DATA@"
!define WWBOX_CLEANUP_TEST
!include "@HOOK@"
Section
WriteUninstaller "$EXEDIR\uninstall-test.exe"
SectionEnd
Function un.onInit
StrCpy $DeleteAppDataCheckboxState 0
StrCpy $UpdateMode 0
${GetParameters} $0
ClearErrors
${GetOptions} $0 "/DELETEAPPDATA" $1
${IfNot} ${Errors}
StrCpy $DeleteAppDataCheckboxState 1
${EndIf}
ClearErrors
${GetOptions} $0 "/UPDATE" $1
${IfNot} ${Errors}
StrCpy $UpdateMode 1
${EndIf}
FunctionEnd
Section Uninstall
!insertmacro NSIS_HOOK_POSTUNINSTALL
SectionEnd
'@
$template.Replace('@DATA@',$testData).Replace('@HOOK@',$hook) | Set-Content -LiteralPath (Join-Path $testRoot 'fixture.nsi') -Encoding utf8
& (Join-Path $env:LOCALAPPDATA 'tauri/NSIS-3.13/makensis.exe') /V2 (Join-Path $testRoot 'fixture.nsi')
if ($LASTEXITCODE -ne 0) { throw 'NSIS fixture compilation failed' }
$process = Start-Process -FilePath (Join-Path $testRoot 'fixture.exe') -WindowStyle Hidden -PassThru -Wait
if ($process.ExitCode -ne 0) { throw 'Fixture preparation failed' }
function Run-CleanupCheck([string]$flags) {
    $process = Start-Process -FilePath (Join-Path $testRoot 'uninstall-test.exe') -ArgumentList ($flags + ' _?=' + $testRoot) -WindowStyle Hidden -PassThru -Wait
    if ($process.ExitCode -ne 0) { throw "Uninstall fixture failed: $($process.ExitCode)" }
}
Run-CleanupCheck '/S'
if (-not (Test-Path -LiteralPath (Join-Path $testData 'settings.json'))) { throw 'Unchecked uninstall deleted data' }
Run-CleanupCheck '/S /DELETEAPPDATA /UPDATE'
if (-not (Test-Path -LiteralPath (Join-Path $testData 'settings.json'))) { throw 'Update deleted data' }
Run-CleanupCheck '/S /DELETEAPPDATA'
if (Test-Path -LiteralPath $testData) { throw 'Checked uninstall left data behind' }
if (-not (Test-Path -LiteralPath (Join-Path $outside 'keep.txt'))) { throw 'Junction target was deleted' }
if (-not (Test-Path -LiteralPath (Join-Path $devData 'keep.txt'))) { throw 'Debug data was deleted' }
New-Item -ItemType Directory -Path $testData | Out-Null
$lockedPath = Join-Path $testData 'locked.bin'
$lock = [IO.File]::Open($lockedPath, [IO.FileMode]::Create, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
try {
    $process = Start-Process -FilePath (Join-Path $testRoot 'uninstall-test.exe') -ArgumentList ('/S /DELETEAPPDATA _?=' + $testRoot) -WindowStyle Hidden -PassThru -Wait
    if ($process.ExitCode -ne 1) { throw 'Locked data deletion did not report failure' }
} finally {
    $lock.Dispose()
}
Run-CleanupCheck '/S /DELETEAPPDATA'
if (Test-Path -LiteralPath $testData) { throw 'Unlocked data was not removed' }
Write-Output 'PASS: unchecked and upgrades preserve data; checked removes data; junction targets and Debug data survive; locked files report failure and clean up after unlock.'
