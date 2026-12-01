export function allowUserEmail(templateName: string, user: { email?: string; email_confirmed_at?: string } | null): boolean {
  return templateName === 'welcome' && Boolean(user?.email && user.email_confirmed_at);
}