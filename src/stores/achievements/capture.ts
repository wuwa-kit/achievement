import { create } from 'zustand'
export { captureAvailable } from '#src/lib/environment.ts'

export const useCaptureStore = create<{
  open: boolean
  running: boolean
  setOpen(open: boolean): void
  setRunning(running: boolean): void
}>((set) => ({
  open: false,
  running: false,
  setOpen: (open) => set({ open }),
  setRunning: (running) => set({ running }),
}))
