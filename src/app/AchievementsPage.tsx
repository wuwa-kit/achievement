import { useEffect, useRef, useState } from 'react'
import { useViewerStore } from '#src/stores/achievements/viewer.ts'
import { ViewerLayout } from '#src/features/achievements/components/ViewerLayout.tsx'
import { ViewerSidebar } from '#src/features/achievements/components/ViewerSidebar.tsx'
import { ViewerHeader } from '#src/features/achievements/components/ViewerHeader.tsx'
import { ViewerAchievements } from '#src/features/achievements/components/ViewerAchievements.tsx'
import { ViewerImportDialogs } from '#src/features/achievements/components/ViewerImportDialogs.tsx'
import { ExportToolDownloadDialog } from '#src/components/shared/ExportToolDownloadDialog.tsx'
import { AchievementFileDialog } from '#src/features/achievements/components/AchievementFileDialog.tsx'
import { ExportToolIntro } from '#src/features/achievements/components/ExportToolIntro.tsx'
import { useViewerCatalog } from '#src/features/achievements/components/useViewerCatalog.ts'
import './AchievementsPage.css'
import { captureAvailable } from '#src/stores/achievements/capture.ts'

export default function AchievementsPage() {
  const connect = useViewerStore((state) => state.connect)
  const catalog = useViewerCatalog()
  const [navigationOpen, setNavigationOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [toolOpen, setToolOpen] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  useEffect(connect, [connect])

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <ViewerHeader
        catalog={catalog}
        fileInput={fileInput}
        onImport={() => (captureAvailable ? fileInput.current?.click() : setImportOpen(true))}
        onFileSelected={() => setImportOpen(false)}
        onOpenTool={() => setToolOpen(true)}
        onOpenNavigation={() => setNavigationOpen(true)}
      />
      <ViewerLayout>
        <ViewerSidebar
          catalog={catalog}
          open={navigationOpen}
          onClose={() => setNavigationOpen(false)}
        />
        <div className="workspace relative isolate ml-(--sidebar-width) flex h-full min-w-0 flex-col overflow-hidden sidebar-overlay:ml-0">
          <ViewerAchievements
            catalog={catalog}
            onImport={() => (captureAvailable ? fileInput.current?.click() : setImportOpen(true))}
          />
        </div>
      </ViewerLayout>
      <AchievementFileDialog
        open={importOpen && !toolOpen}
        onOpenChange={setImportOpen}
        onOpenTool={() => setToolOpen(true)}
        onSelectFile={() => fileInput.current?.click()}
      />
      <ExportToolIntro open={toolOpen} onOpenChange={setToolOpen} />
      <ViewerImportDialogs />
      <ExportToolDownloadDialog />
    </div>
  )
}
