import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { Layout, SITE, isEn } from './layout.tsx'

const Email = ({ lang }: { lang?: string }) => isEn(lang)
  ? <Layout lang={lang} preview="Welcome to Skillentis" title="Welcome to Skillentis"
      lines={['Your account is ready. Analyze any GitHub profile and see how a developer has grown over the years.', 'Start with your own profile — it takes about a minute.']}
      cta={{ label: 'Analyze my profile', href: `${SITE}/` }} />
  : <Layout lang={lang} preview="Bienvenido a Skillentis" title="Bienvenido a Skillentis"
      lines={['Tu cuenta ya está lista. Analiza cualquier perfil de GitHub y mira cómo creció un desarrollador a lo largo de los años.', 'Empieza por tu propio perfil: tarda alrededor de un minuto.']}
      cta={{ label: 'Analizar mi perfil', href: `${SITE}/` }} />

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => isEn(d?.lang) ? 'Welcome to Skillentis' : 'Bienvenido a Skillentis',
  displayName: 'Bienvenida',
  previewData: { lang: 'es' },
} satisfies TemplateEntry
