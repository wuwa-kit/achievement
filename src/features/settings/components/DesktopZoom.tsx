import { useTranslation } from 'react-i18next'
import { WButton } from '#src/components/ui/WButton.tsx'
import { WIconButton } from '#src/components/ui/WIconButton.tsx'
import { WSvg } from '#src/components/ui/WSvg.tsx'
import { WTooltip } from '#src/components/ui/WTooltip.tsx'
import { useDesktopStore } from '#src/stores/desktop.ts'
import { captureAvailable } from '#src/lib/environment.ts'

export function DesktopZoom() {
  const { t } = useTranslation()
  const zoom = useDesktopStore((state) => state.zoom)
  const adjust = useDesktopStore((state) => state.adjustZoom)
  return (
    <div className="flex items-center gap-2" data-testid="desktop-zoom">
      <WTooltip text={t('desktop.zoom.out')}>
        <WIconButton
          data-testid="zoom-out"
          disabled={!captureAvailable || zoom <= 25}
          onClick={() => void adjust('out')}
        >
          <WSvg name="minus" size={18} />
        </WIconButton>
      </WTooltip>
      <WTooltip text={t('desktop.zoom.reset')}>
        <WButton
          className="h-9 w-14 rounded-md text-center text-sm tabular-nums enabled:hover:bg-(--color-surface-hover)"
          data-testid="zoom-value"
          disabled={!captureAvailable}
          onClick={() => {
            if (zoom !== 100) void adjust('reset')
          }}
        >
          {zoom}%
        </WButton>
      </WTooltip>
      <WTooltip text={t('desktop.zoom.in')}>
        <WIconButton
          data-testid="zoom-in"
          disabled={!captureAvailable || zoom >= 500}
          onClick={() => void adjust('in')}
        >
          <WSvg name="plus" size={18} />
        </WIconButton>
      </WTooltip>
    </div>
  )
}
