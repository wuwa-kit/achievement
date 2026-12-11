import { configResponsive, useResponsive } from 'ahooks'
import { breakpoints } from '#src/lib/breakpoints.ts'

configResponsive(breakpoints)

export { useResponsive }
