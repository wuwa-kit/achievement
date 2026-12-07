import { useTranslation } from 'react-i18next'
import { WDialog } from './ui/WDialog'
import { WButton } from './ui/WButton'
import { WIconButton } from './ui/WIconButton'
import { WTooltip } from './ui/WTooltip'
import { WSvg } from './ui/WSvg'
import { WScrollArea } from './ui/WScrollArea'

export function AchievementFileDialog({
  open,
  onOpenChange,
  onOpenTool,
  onSelectFile,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenTool: () => void
  onSelectFile: () => void
}) {
  const { t } = useTranslation()
  return (
    <WDialog
      open={open}
      onOpenChange={onOpenChange}
      closeOnBackdrop
      className="w-[480px] overflow-hidden"
      data-testid="achievement-file-dialog"
    >
      <div className="flex max-h-[calc(88dvh-2px)] flex-col">
        <div className="flex shrink-0 items-center gap-3 border-b border-(--color-border) px-5 py-3">
          <div className="min-w-0 flex-1 text-base font-semibold wrap-anywhere">
            {t('ui.importAchievementFile')}
          </div>
          <WTooltip text={t('ui.exportTool.close')}>
            <WIconButton
              variant="ghost"
              className="text-(--color-muted)"
              data-testid="close-achievement-file-dialog"
              onClick={() => onOpenChange(false)}
            >
              <WSvg name="x" size={20} />
            </WIconButton>
          </WTooltip>
        </div>
        <WScrollArea className="min-h-0 overflow-auto">
          <div className="space-y-4 p-5 text-sm leading-relaxed wrap-anywhere">
            <div>{t('ui.importFileGuide.description')}</div>
            <div className="space-y-2 text-(--color-muted)">
              <div>{t('ui.importFileGuide.noFile')}</div>
              <div>{t('ui.importFileGuide.hasFile')}</div>
            </div>
          </div>
        </WScrollArea>
        <div className="flex shrink-0 gap-2 border-t border-(--color-border) p-5 dialog-stack:flex-col">
          <WButton
            className="min-h-11 flex-1 rounded-md border border-(--color-border) px-4 py-2.5 text-sm hover:bg-(--color-surface-soft)"
            data-testid="import-view-export-tool"
            onClick={onOpenTool}
          >
            {t('ui.importFileGuide.viewTool')}
          </WButton>
          <WButton
            className="min-h-11 flex-1 rounded-md bg-(--color-accent) px-4 py-2.5 text-sm font-medium text-(--color-on-accent) hover:bg-(--color-accent-hover)"
            data-testid="import-select-local-file"
            onClick={onSelectFile}
          >
            {t('ui.importFileGuide.selectFile')}
          </WButton>
        </div>
      </div>
    </WDialog>
  )
}
