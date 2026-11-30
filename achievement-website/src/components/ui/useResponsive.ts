import { configResponsive, useResponsive } from 'ahooks'
import { breakpoints } from '../../lib/breakpoints'

configResponsive(breakpoints)

export { useResponsive }
