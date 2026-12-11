import type { ReactNode } from 'react'

export const settingsButtonClass =
  'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--color-border) bg-(--color-surface) px-3 py-2 text-sm enabled:hover:bg-(--color-surface-hover)'

export function SettingsSection({
  title,
  children,
  id,
}: {
  title: string
  children: ReactNode
  id?: string
}) {
  return (
    <div id={id} className="scroll-mt-6">
      <div className="mb-3 text-base font-semibold">{title}</div>
      <div className="divide-y divide-(--color-border) rounded-xl border border-(--color-border) bg-(--color-surface)">
        {children}
      </div>
    </div>
  )
}

export function SettingsRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-5 p-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{label}</div>
        {description && (
          <div className="mt-1 max-w-md text-xs leading-relaxed text-(--color-muted)">
            {description}
          </div>
        )}
      </div>
      <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2 max-sm:w-full max-sm:justify-start">
        {children}
      </div>
    </div>
  )
}
