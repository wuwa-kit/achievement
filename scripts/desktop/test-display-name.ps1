$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path (Get-Location) ('artifacts/display-name-check-' + [guid]::NewGuid().ToString('N'))))
$base = [IO.Path]::GetFullPath((Join-Path (Get-Location) 'artifacts')) + [IO.Path]::DirectorySeparatorChar
if (-not $root.StartsWith($base, [StringComparison]::OrdinalIgnoreCase)) { throw 'Test directory outside artifacts' }
New-Item -ItemType Directory -Path $root,(Join-Path $root 'install'),(Join-Path $root 'menu'),(Join-Path $root 'desktop') | Out-Null
$target = Join-Path $root 'install/wwbox.exe'
Set-Content -LiteralPath $target -Value 'Test shortcut target, never executed'
$shell = New-Object -ComObject WScript.Shell
function New-TestShortcut([string]$folder, [string]$name) {
    $link = $shell.CreateShortcut((Join-Path $root "$folder/$name.lnk"))
    $link.TargetPath = $target
    $link.Save()
}
New-TestShortcut 'menu' 'WwBox'
New-TestShortcut 'desktop' 'WwBox'
$template = @'
Unicode true
RequestExecutionLevel user
SilentInstall silent
SilentUnInstall silent
Name "WwBox display-name test"
OutFile "fixture.exe"
!include MUI2.nsh
!include FileFunc.nsh
!include "Win\COM.nsh"
!include "Win\Propkey.nsh"
!include "@SHELL@"
!define PRODUCTNAME "WwBox"
!define MAINBINARYNAME "wwbox"
!define UNINSTKEY "Software\WwBoxTests\@ID@"
!define WWBOX_START_MENU "@ROOT@\menu"
!define WWBOX_DESKTOP "@ROOT@\desktop"
Var AppStartMenuFolder
Var ShortcutTargetMatches
Var UpdateMode
!include "@HOOK@"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION CreateOrUpdateDesktopShortcut
!insertmacro NSIS_HOOK_PREFINISHPAGE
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
Function CreateOrUpdateDesktopShortcut
CreateShortcut "${WWBOX_DESKTOP}\WwBox.lnk" "$INSTDIR\wwbox.exe"
FunctionEnd
Function .onInit
${GetParameters} $0
${GetOptions} $0 "/LANG=" $LANGUAGE
FunctionEnd
Section
StrCpy $INSTDIR "$EXEDIR\install"
StrCpy $AppStartMenuFolder ""
SetShellVarContext current
!insertmacro NSIS_HOOK_POSTINSTALL
ReadRegStr $0 SHCTX "${UNINSTKEY}" "DisplayName"
FileOpen $1 "$EXEDIR\display-name.txt" w
FileWriteUTF16LE $1 "$0"
FileClose $1
FileOpen $1 "$EXEDIR\wizard-name.txt" w
FileWriteUTF16LE $1 "$(^Name)"
FileClose $1
DeleteRegKey SHCTX "${UNINSTKEY}"
${GetParameters} $0
ClearErrors
${GetOptions} $0 "/DESKTOP" $1
${IfNot} ${Errors}
Call WwBoxCreateDesktopShortcut
${EndIf}
WriteUninstaller "$EXEDIR\uninstall-test.exe"
SectionEnd
Function un.onInit
${GetParameters} $0
${GetOptions} $0 "/LANG=" $LANGUAGE
FunctionEnd
Section Uninstall
FileOpen $1 "$EXEDIR\uninstall-name.txt" w
FileWriteUTF16LE $1 "$(^Name)"
FileClose $1
StrCpy $INSTDIR "$EXEDIR\install"
StrCpy $AppStartMenuFolder ""
StrCpy $UpdateMode 0
!insertmacro WwBoxRemoveLocalizedShortcuts
SectionEnd
'@
$hook = (Resolve-Path -LiteralPath 'src-tauri/windows/display-name.nsh').Path
$shellInclude = (Resolve-Path -LiteralPath 'src-tauri/target/release/nsis/x64/shell.nsh').Path
$template.Replace('@ROOT@',$root).Replace('@HOOK@',$hook).Replace('@SHELL@',$shellInclude).Replace('@ID@',[guid]::NewGuid().ToString('N')) | Set-Content -LiteralPath (Join-Path $root 'fixture.nsi') -Encoding utf8
& (Join-Path $env:LOCALAPPDATA 'tauri/NSIS-3.13/makensis.exe') /V2 (Join-Path $root 'fixture.nsi')
if ($LASTEXITCODE -ne 0) { throw 'Fixture compilation failed' }
function Run-NameCheck([int]$language, [string]$expected, [string]$extra = '') {
    $p = Start-Process -FilePath (Join-Path $root 'fixture.exe') -ArgumentList "/LANG=$language $extra" -WindowStyle Hidden -Wait -PassThru
    if ($p.ExitCode -ne 0) { throw 'Fixture failed' }
    $name = [IO.File]::ReadAllText((Join-Path $root 'display-name.txt'), [Text.Encoding]::Unicode).Trim([char]0xFEFF)
    if ($name -ne $expected) { throw "Wrong registered name: $name" }
    $wizardName = [IO.File]::ReadAllText((Join-Path $root 'wizard-name.txt'), [Text.Encoding]::Unicode)
    if ($wizardName -ne $expected) { throw "Wrong wizard name: $wizardName" }
    foreach ($folder in @('menu','desktop')) {
        $links = @(Get-ChildItem -LiteralPath (Join-Path $root $folder) -Filter '*.lnk')
        if ($links.Count -ne 1 -or $links[0].BaseName -ne $expected) { throw "Wrong shortcut names in $folder" }
        if ($shell.CreateShortcut($links[0].FullName).TargetPath -ne $target) { throw 'Shortcut target changed' }
    }
}
Run-NameCheck 2052 '呜呜工具箱'
New-TestShortcut 'menu' 'WwBox'
Run-NameCheck 2052 '呜呜工具箱'
Run-NameCheck 1033 'WwBox'
Run-NameCheck 1041 'WwBox'
Run-NameCheck 1028 '呜呜工具箱' '/DESKTOP'
$p = Start-Process -FilePath (Join-Path $root 'uninstall-test.exe') -ArgumentList ('/S /LANG=2052 _?=' + $root) -WindowStyle Hidden -Wait -PassThru
if ($p.ExitCode -ne 0) { throw 'Uninstall fixture failed' }
if ([IO.File]::ReadAllText((Join-Path $root 'uninstall-name.txt'), [Text.Encoding]::Unicode) -ne '呜呜工具箱') { throw 'Wrong Chinese uninstaller name' }
$p = Start-Process -FilePath (Join-Path $root 'uninstall-test.exe') -ArgumentList ('/S /LANG=1033 _?=' + $root) -WindowStyle Hidden -Wait -PassThru
if ($p.ExitCode -ne 0 -or [IO.File]::ReadAllText((Join-Path $root 'uninstall-name.txt'), [Text.Encoding]::Unicode) -ne 'WwBox') { throw 'Wrong English uninstaller name' }
foreach ($folder in @('menu','desktop')) {
    if (@(Get-ChildItem -LiteralPath (Join-Path $root $folder) -Filter '*.lnk').Count -ne 0) { throw 'Uninstall left localized shortcuts' }
}
Write-Output 'PASS: Chinese/English registered names, language changes, reinstall deduplication, finish-page shortcut creation, shortcut targets and uninstall cleanup.'
