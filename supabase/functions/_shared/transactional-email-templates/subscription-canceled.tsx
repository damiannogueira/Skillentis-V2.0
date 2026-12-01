import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { Layout, SITE, isEn } from './layout.tsx'

interface Props { plan?: string; endDate?: string; lang?: string }
const Email = ({ plan = 'Pro', endDate, lang }: Props) => {
  const d = endDate ? new Date(endDate).toLocaleDateString(isEn(lang) ? 'en-US' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : null
  return isEn(lang)
    ? <Layout lang={lang} preview={`Your ${plan} plan has been canceled`} title="Cancellation confirmed"
        lines={[d ? `Your ${plan} plan stays active until ${d}. After that your account returns to the Free plan.` : `Your ${plan} plan has been canceled and your account is back on the Free plan.`, 'Your analyses and history are kept.']}
        cta={{ label: 'View account', href: `${SITE}/settings` }} />
    : <Layout lang={lang} preview={`Tu plan ${plan} fue cancelado`} title="Cancelación confirmada"
        lines={[d ? `Tu plan ${plan} sigue activo hasta el ${d}. Después tu cuenta vuelve al plan Free.` : `Tu plan ${plan} fue cancelado y tu cuenta volvió al plan Free.`, 'Tus análisis e historial se conservan.']}
        cta={{ label: 'Ver cuenta', href: `${SITE}/settings` }} />
}

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => isEn(d?.lang) ? 'Your cancellation is confirmed' : 'Tu cancelación está confirmada',
  displayName: 'Suscripción cancelada',
  previewData: { plan: 'Pro', endDate: '2026-12-31', lang: 'es' },
} satisfies TemplateEntry
