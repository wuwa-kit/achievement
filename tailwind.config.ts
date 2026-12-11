import type { Config } from 'tailwindcss'
import { breakpoints, layoutWidths } from '#src/lib/breakpoints.ts'

export default {
  theme: {
    screens: {
      ...Object.fromEntries(
        Object.entries(breakpoints).map(([name, width]) => [name, `${width}px`]),
      ),
      ...Object.fromEntries(
        Object.entries(layoutWidths).map(([name, width]) => [
          name,
          { raw: `(width <= ${width}px)` },
        ]),
      ),
      'sidebar-docked': { raw: `(width > ${layoutWidths['sidebar-overlay']}px)` },
    },
  },
} satisfies Config
