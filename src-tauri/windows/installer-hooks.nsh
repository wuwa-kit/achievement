!ifndef WWBOX_USER_DATA_PATH
  !define WWBOX_USER_DATA_PATH "$PROFILE\WwBox"
!endif

!ifndef WWBOX_CLEANUP_TEST
  !include "${__FILEDIR__}\display-name.nsh"
!endif

LangString WwBoxCleanupError 1033 "Some user data could not be deleted. Close programs using this folder and remove it manually: ${WWBOX_USER_DATA_PATH}"
LangString WwBoxCleanupError 2052 "部分用户数据未能删除，请关闭占用程序后手动清理：${WWBOX_USER_DATA_PATH}"
LangString WwBoxCleanupError 1028 "部分用户数据未能删除，请关闭占用程序后手动清理：${WWBOX_USER_DATA_PATH}"

Var WwBoxCleanupFailed

; WeGame stores junctions to the original game. Never recurse into reparse points.
Function un.RemoveWwBoxDataDirectory
  Exch $0
  Push $1
  Push $2
  Push $3
  System::Call 'kernel32::GetFileAttributesW(w r0) i.r3'
  ${If} $3 = -1
    Goto done
  ${EndIf}
  IntOp $2 $3 & 0x10
  ${If} $2 = 0
    ClearErrors
    Delete "$0"
  ${Else}
    IntOp $2 $3 & 0x400
    ${If} $2 = 0
      FindFirst $1 $2 "$0\*.*"
      ${DoWhile} $2 != ""
        ${If} $2 != "."
        ${AndIf} $2 != ".."
          Push "$0\$2"
          Call un.RemoveWwBoxDataDirectory
        ${EndIf}
        FindNext $1 $2
      ${Loop}
      FindClose $1
    ${EndIf}
    ClearErrors
    RMDir "$0"
  ${EndIf}
  ${If} ${Errors}
    StrCpy $WwBoxCleanupFailed 1
  ${EndIf}
  done:
  Pop $3
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

!macro NSIS_HOOK_POSTUNINSTALL
  !ifmacrodef WwBoxRemoveLocalizedShortcuts
    !insertmacro WwBoxRemoveLocalizedShortcuts
  !endif
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    SetShellVarContext current
    StrCpy $WwBoxCleanupFailed 0
    Push "${WWBOX_USER_DATA_PATH}"
    Call un.RemoveWwBoxDataDirectory
    ${If} $WwBoxCleanupFailed = 1
      MessageBox MB_OK|MB_ICONEXCLAMATION "$(WwBoxCleanupError)" /SD IDOK
      SetErrorLevel 1
    ${EndIf}
  ${EndIf}
!macroend
