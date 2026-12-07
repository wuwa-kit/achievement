import { useState } from 'react'
import { useResponsive } from './ui/useResponsive'
import { useTranslation } from 'react-i18next'
import { WIconButton } from './ui/WIconButton'
import { WPopover } from './ui/WPopover'
import { usePopoverTrigger } from './ui/usePopoverTrigger'
import { WScrollArea } from './ui/WScrollArea'
import { WSvg } from './ui/WSvg'
import { WTooltip } from './ui/WTooltip'
import { WLanguageSwitch } from './ui/WLanguageSwitch'
import { WThemeSwitch } from './ui/WThemeSwitch'
import { OpenSourceLink } from './OpenSourceLink'

export function ViewerActions({ onOpenTool }: { onOpenTool: () => void }) {
  const { t } = useTranslation()
  const compact = !useResponsive().md
  const [expanded, setExpanded] = useState(false)
  const { triggerProps, popoverProps } = usePopoverTrigger(expanded, setExpanded)

  return (
    <div className="topbar-actions flex flex-none items-center gap-2 max-md:gap-1">
      <WTooltip text={t('ui.exportTool.title')}>
        <WIconButton
          className="text-(--color-accent) max-md:size-11"
          data-testid="export-tool-intro"
          onClick={onOpenTool}
        >
          <WSvg name="wrench" size={20} />
        </WIconButton>
      </WTooltip>
      {compact ? (
        <div>
          <WTooltip text={t('ui.moreActions')}>
            <WIconButton
              {...triggerProps}
              className="size-11 text-(--color-accent)"
              data-testid="viewer-more-actions"
            >
              <WSvg name="ellipsis" size={20} />
            </WIconButton>
          </WTooltip>
          <WPopover
            {...popoverProps}
            className="viewer-actions-menu"
            placement="bottom-end"
            offset={4}
          >
            <WScrollArea className="max-h-[var(--w-popover-height)] w-[280px] space-y-1 overflow-auto p-2">
              <WThemeSwitch showLabel />
              <WLanguageSwitch showLabel />
              <OpenSourceLink showLabel />
            </WScrollArea>
          </WPopover>
        </div>
      ) : (
        <>
          <WThemeSwitch />
          <WLanguageSwitch />
          <OpenSourceLink />
        </>
      )}
    </div>
  )
}
