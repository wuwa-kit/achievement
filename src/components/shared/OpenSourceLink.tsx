import { useTranslation } from 'react-i18next'
import { WSvg } from '#src/components/ui/WSvg.tsx'
import { WTooltip } from '#src/components/ui/WTooltip.tsx'
import { iconButtonClass } from '#src/components/ui/WIconButton.tsx'

export function OpenSourceLink({
  showLabel = false,
  outlined = false,
}: {
  showLabel?: boolean
  outlined?: boolean
}) {
  const { t } = useTranslation()

  return (
    <WTooltip text={showLabel ? '' : t('common.openSource')}>
      <a
        className={`open-source-link ${outlined ? 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-(--color-border) px-4 py-2 text-sm font-medium hover:bg-(--color-surface-hover)' : showLabel ? 'flex min-h-11 items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-(--color-surface-soft)' : iconButtonClass}`}
        href="https://github.com/lisonge/WwBox"
        target="_blank"
        rel="noreferrer"
        onClick={(event) => {
          if (event.detail > 0) event.currentTarget.blur()
        }}
      >
        <WSvg name="github" size={outlined ? 18 : 20} />
        {showLabel && <span>{t('common.openSource')}</span>}
      </a>
    </WTooltip>
  )
}
