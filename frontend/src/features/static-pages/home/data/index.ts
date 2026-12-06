import { USE_REFERENCE_IMAGES } from '@/shared/config/site'
import { DEMO_HOME } from './demo'
import { REFERENCE_HOME } from './reference'
import type { HomeContent } from './types'

export type { HomeContent }

export const HOME_CONTENT: HomeContent = USE_REFERENCE_IMAGES ? REFERENCE_HOME : DEMO_HOME
