import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { Layout, SITE, isEn } from './layout.tsx'

interface Props { plan?: string; trial?: boolean; lang?: string }
const Email = ({ plan = 'Pro', trial, lang }: Props) => isEn(lang)
  ? <Layout lang={lang} preview={`Your ${plan} plan is active`} title={`Your ${plan} plan is active`}
      lines={[trial ? 'Your 7-day free trial has started. You can cancel anytime from Settings before it ends.' : 'Thanks for subscribing. All plan features are now unlocked.', 'You can manage or cancel your plan anytime from Settings.']}
      cta={{ label: 'Go to Settings', href: `${SITE}/settings` }} />
  : <Layout lang={lang} preview={`Tu plan ${plan} está activo`} title={`Tu plan ${plan} está activo`}
      lines={[trial ? 'Empezó tu prueba gratis de 7 días. Puedes cancelarla cuando quieras desde Ajustes antes de que termine.' : 'Gracias por suscribirte. Ya tienes todas las funciones del plan.', 'Puedes gestionar o cancelar tu plan cuando quieras desde Ajustes.']}
      cta={{ label: 'Ir a Ajustes', href: `${SITE}/settings` }} />

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => isEn(d?.lang) ? `Your ${d?.plan ?? 'Pro'} plan is active` : `Tu plan ${d?.plan ?? 'Pro'} está activo`,
  displayName: 'Suscripción confirmada',
  previewData: { plan: 'Pro', trial: true, lang: 'es' },
} satisfies TemplateEntry
