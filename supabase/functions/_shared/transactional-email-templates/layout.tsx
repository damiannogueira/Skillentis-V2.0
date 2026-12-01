import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from 'npm:@react-email/components@0.0.22'

export const SITE = 'https://skillentisapp.com'
export const isEn = (lang?: string) => (lang || '').toLowerCase().startsWith('en')

interface LayoutProps { preview: string; title: string; lines: string[]; cta?: { label: string; href: string }; lang?: string }

export const Layout = ({ preview, title, lines, cta, lang }: LayoutProps) => (
  <Html lang={isEn(lang) ? 'en' : 'es'} dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Skillentis</Text>
        <Heading style={h1}>{title}</Heading>
        {lines.map((l, i) => <Text key={i} style={text}>{l}</Text>)}
        {cta && <Button style={button} href={cta.href}>{cta.label}</Button>}
        <Text style={footer}>{isEn(lang) ? 'The Skillentis team' : 'El equipo de Skillentis'}</Text>
      </Container>
    </Body>
  </Html>
)

const main = { backgroundColor: '#ffffff', fontFamily: 'Inter, Helvetica, Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { fontSize: '14px', fontWeight: 700, color: 'hsl(155, 70%, 35%)', letterSpacing: '0.5px', margin: '0 0 16px' }
const h1 = { fontSize: '22px', fontWeight: 700, color: 'hsl(220, 20%, 10%)', margin: '0 0 16px' }
const text = { fontSize: '15px', color: 'hsl(215, 12%, 40%)', lineHeight: '1.6', margin: '0 0 14px' }
const button = { backgroundColor: 'hsl(155, 70%, 35%)', color: '#ffffff', fontSize: '15px', fontWeight: 600, borderRadius: '8px', padding: '12px 22px', textDecoration: 'none', display: 'inline-block', margin: '8px 0 8px' }
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
