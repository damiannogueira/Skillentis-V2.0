import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { Layout, SITE, isEn } from './layout.tsx'

interface Props { username?: string; codexa?: number; lang?: string }
const Email = ({ username = 'usuario', codexa, lang }: Props) => {
  const href = `${SITE}/dashboard/${encodeURIComponent(username)}`
  return isEn(lang)
    ? <Layout lang={lang} preview={`The analysis of @${username} is ready`} title={`@${username} is ready`}
        lines={[`We finished analyzing @${username}.${codexa != null ? ` Codexa Index: ${codexa}/100.` : ''}`, 'Open it to see the full evolution timeline, milestones and skills radar.']}
        cta={{ label: 'View analysis', href }} />
    : <Layout lang={lang} preview={`El análisis de @${username} está listo`} title={`@${username} está listo`}
        lines={[`Terminamos de analizar a @${username}.${codexa != null ? ` Índice Codexa: ${codexa}/100.` : ''}`, 'Ábrelo para ver la línea de evolución completa, los hitos y el radar de habilidades.']}
        cta={{ label: 'Ver análisis', href }} />
}

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => isEn(d?.lang) ? `Your analysis of @${d?.username ?? ''} is ready` : `Tu análisis de @${d?.username ?? ''} está listo`,
  displayName: 'Análisis listo',
  previewData: { username: 'torvalds', codexa: 73, lang: 'es' },
} satisfies TemplateEntry
