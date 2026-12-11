import { WSvg } from './WSvg.tsx'

export function WLoading() {
  return (
    <div className="w-loading grid min-h-20 place-items-center p-4 text-(--color-muted) w-transition-colors">
      <WSvg
        name="loader-circle"
        size={32}
        className="w-loading-icon animate-spin [animation-duration:900ms]"
      />
    </div>
  )
}
