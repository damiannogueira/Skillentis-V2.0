import type * as React from 'npm:react@18.3.1'
import { template as welcome } from './welcome.tsx'
import { template as analysisReady } from './analysis-ready.tsx'
import { template as subscriptionConfirmed } from './subscription-confirmed.tsx'
import { template as subscriptionCanceled } from './subscription-canceled.tsx'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  'welcome': welcome,
  'analysis-ready': analysisReady,
  'subscription-confirmed': subscriptionConfirmed,
  'subscription-canceled': subscriptionCanceled,
}
