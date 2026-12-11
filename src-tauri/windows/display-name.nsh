LangString WwBoxDisplayName 1033 "WwBox"
LangString WwBoxDisplayName 2052 "呜呜工具箱"
LangString WwBoxDisplayName 1028 "呜呜工具箱"
LangString WwBoxDisplayName 1041 "WwBox"
LangString WwBoxDisplayName 1042 "WwBox"
LangString WwBoxDisplayName 1031 "WwBox"
LangString WwBoxDisplayName 1034 "WwBox"
LangString WwBoxDisplayName 1036 "WwBox"
LangString WwBoxDisplayName 2070 "WwBox"
LangString WwBoxDisplayName 1054 "WwBox"

!define WWBOX_CHINESE_NAME "呜呜工具箱"
!define /ifndef WWBOX_START_MENU "$SMPROGRAMS"
!define /ifndef WWBOX_DESKTOP "$DESKTOP"

; Rename only shortcuts belonging to this installation. Renaming retains their AppUserModelID.
!macro WwBoxRenameShortcut directory oldName newName
  !insertmacro IsShortcutTarget "${directory}\${oldName}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
  Pop $ShortcutTargetMatches
  ${If} $ShortcutTargetMatches = 1
    !insertmacro IsShortcutTarget "${directory}\${newName}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      Delete "${directory}\${newName}.lnk"
    ${EndIf}
    Rename "${directory}\${oldName}.lnk" "${directory}\${newName}.lnk"
  ${EndIf}
!macroend

!macro WwBoxLocalizeShortcut directory
  ${If} "$(WwBoxDisplayName)" == "${WWBOX_CHINESE_NAME}"
    !insertmacro WwBoxRenameShortcut "${directory}" "${PRODUCTNAME}" "${WWBOX_CHINESE_NAME}"
  ${Else}
    !insertmacro WwBoxRenameShortcut "${directory}" "${WWBOX_CHINESE_NAME}" "${PRODUCTNAME}"
  ${EndIf}
!macroend

!macro WwBoxRemoveLocalizedShortcut directory
  !insertmacro IsShortcutTarget "${directory}\${WWBOX_CHINESE_NAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
  Pop $ShortcutTargetMatches
  ${If} $ShortcutTargetMatches = 1
    !insertmacro UnpinShortcut "${directory}\${WWBOX_CHINESE_NAME}.lnk"
    Delete "${directory}\${WWBOX_CHINESE_NAME}.lnk"
  ${EndIf}
!macroend

; Emit functions after Tauri declares its shortcut variables and product constants.
!macro NSIS_HOOK_PREFINISHPAGE
  ; NSIS built-in installer/uninstaller captions and page text use ^Name / ^NameDA.
  Name "$(WwBoxDisplayName)"

  Function WwBoxLocalizeShortcuts
    !insertmacro WwBoxLocalizeShortcut "${WWBOX_START_MENU}\$AppStartMenuFolder"
    !insertmacro WwBoxLocalizeShortcut "${WWBOX_START_MENU}"
    !insertmacro WwBoxLocalizeShortcut "${WWBOX_DESKTOP}"
  FunctionEnd

  Function WwBoxCreateDesktopShortcut
    Call CreateOrUpdateDesktopShortcut
    Call WwBoxLocalizeShortcuts
  FunctionEnd

  !undef MUI_FINISHPAGE_SHOWREADME_FUNCTION
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION WwBoxCreateDesktopShortcut
!macroend

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayName" "$(WwBoxDisplayName)"
  Call WwBoxLocalizeShortcuts
!macroend

!macro WwBoxRemoveLocalizedShortcuts
  ${If} $UpdateMode <> 1
    !insertmacro WwBoxRemoveLocalizedShortcut "${WWBOX_START_MENU}\$AppStartMenuFolder"
    !insertmacro WwBoxRemoveLocalizedShortcut "${WWBOX_START_MENU}"
    !insertmacro WwBoxRemoveLocalizedShortcut "${WWBOX_DESKTOP}"
    ${If} $AppStartMenuFolder != ""
      RMDir "${WWBOX_START_MENU}\$AppStartMenuFolder"
    ${EndIf}
  ${EndIf}
!macroend
