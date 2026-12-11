import { useTranslation } from 'react-i18next'
import { WIconButton } from '#src/components/ui/WIconButton.tsx'
import { WTooltip } from '#src/components/ui/WTooltip.tsx'
import { WSvg } from '#src/components/ui/WSvg.tsx'
import { captureAvailable, useCaptureStore } from '#src/stores/achievements/capture.ts'
import { useViewerStore } from '#src/stores/achievements/viewer.ts'

export function ViewerActions({
  onImport,
  onOpenTool,
}: {
  onImport: () => void
  onOpenTool: () => void
}) {
  const { t } = useTranslation()
  const { running, setOpen } = useCaptureStore()
  const busy = useViewerStore((state) => state.busy || state.receiving)
  return (
    <div className="topbar-actions ml-auto flex shrink-0 items-center gap-2 narrow:gap-1">
      {!captureAvailable && (
        <WTooltip text={t('ui.importAchievementFile')}>
          <WIconButton
            className="text-(--color-accent) narrow:size-8"
            data-testid="import-achievement-file"
            disabled={busy || running}
            onClick={onImport}
          >
            <WSvg name="upload" size={20} />
          </WIconButton>
        </WTooltip>
      )}
      <WTooltip text={t('capture.title')}>
        <WIconButton
          className="text-(--color-accent) narrow:size-8"
          data-testid={captureAvailable ? 'capture-open' : 'export-tool-intro'}
          data-running={captureAvailable && running}
          onClick={() => (captureAvailable ? setOpen(true) : onOpenTool())}
        >
          <WSvg name="scan" size={20} />
        </WIconButton>
      </WTooltip>
    </div>
  )
}
