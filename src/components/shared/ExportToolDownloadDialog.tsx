import { useTranslation } from 'react-i18next'
import { usePreferencesStore } from '#src/stores/preferences.ts'
import { useExportToolStore } from '#src/stores/export-tool.ts'
import { WDialog } from '#src/components/ui/WDialog.tsx'
import { WScrollArea } from '#src/components/ui/WScrollArea.tsx'
import { WSvg } from '#src/components/ui/WSvg.tsx'

const downloadSources = [
  {
    id: 'github',
    icon: 'github',
    href: 'https://github.com/lisonge/WwBox/releases/latest',
  },
  { id: 'quark', icon: 'globe2', href: 'https://pan.quark.cn/s/2174c2b68b2c' },
  {
    id: 'baidu',
    icon: 'globe2',
    href: 'https://pan.baidu.com/s/1gGEZLyB4nThy8zWKj4DIyw?pwd=w88p',
  },
] as const

export function ExportToolDownloadDialog() {
  const { t } = useTranslation()
  const downloadMode = useExportToolStore((state) => state.downloadSources)
  const closeDownload = useExportToolStore((state) => state.closeDownload)
  const language = usePreferencesStore((state) => state.language)
  const showMirrors = downloadMode === 'all' || language === 'zh-CN' || language === 'zh-TW'
  const sources = downloadSources.filter((source) => source.id === 'github' || showMirrors)

  return (
    <WDialog
      heading={t('ui.exportTool.download')}
      closeTestId="close-export-tool-download-dialog"
      open={downloadMode !== null}
      onOpenChange={(open) => {
        if (!open) closeDownload()
      }}
      className="w-[420px] overflow-hidden"
      data-testid="export-tool-download-dialog"
    >
      <div className="flex min-h-0 flex-col">
        <WScrollArea className="min-h-0 space-y-2 overflow-auto p-5">
          {sources.map(({ id, icon, href }) => (
            <a
              key={id}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-14 items-center gap-3 rounded-lg border border-(--color-border) px-4 py-3 text-sm hover:bg-(--color-surface-soft)"
              data-testid={`export-tool-download-${id}`}
            >
              <WSvg name={icon} size={20} className="shrink-0 text-(--color-accent)" />
              <span className="min-w-0 flex-1 wrap-anywhere">
                <span className="block font-medium">{t(`ui.exportTool.${id}`)}</span>
              </span>
              <WSvg name="arrow-right" size={18} className="shrink-0 text-(--color-muted)" />
            </a>
          ))}
        </WScrollArea>
      </div>
    </WDialog>
  )
}
