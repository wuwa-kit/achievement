import { useMemo } from 'react'
import { useViewerStore } from '#src/stores/achievements/viewer.ts'
import { exclusiveAchievementGroups } from '#src/features/achievements/lib/catalog.ts'
import { exclusionReason } from '#src/features/achievements/lib/exclusions.ts'
import {
  getAchievementStages,
  getAchievementUnits,
  getExclusiveAchievements,
} from '#src/features/achievements/lib/data.ts'

export function useViewerCatalog() {
  const data = useViewerStore((state) => state.data)
  const mainItems = useMemo(
    () => data?.achievements.filter((a) => a.inMainMenu && !exclusionReason(a)) ?? [],
    [data],
  )
  const stagesById = useMemo(() => getAchievementStages(mainItems), [mainItems])
  const exclusiveById = useMemo(
    () => getExclusiveAchievements(mainItems, exclusiveAchievementGroups),
    [mainItems],
  )
  const units = useMemo(
    () => getAchievementUnits(mainItems, exclusiveById),
    [mainItems, exclusiveById],
  )

  return { data, mainItems, stagesById, exclusiveById, units }
}

export type ViewerCatalog = ReturnType<typeof useViewerCatalog>
