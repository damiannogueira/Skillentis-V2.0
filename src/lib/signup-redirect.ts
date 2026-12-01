// Email links must work outside the editor's private preview.
export function signupRedirect(origin: string, redirect: string, language: string): string {
  const url = new URL(origin);
  const preview = url.hostname.endsWith('.lovableproject.com') ||
    (url.hostname.endsWith('.lovable.app') && /^(id-preview|preview)--/.test(url.hostname));
  const destination = new URL('/auth/callback', preview ? 'https://skillentisapp.com' : url.origin);
  destination.searchParams.set('flow', 'signup');
  destination.searchParams.set('redirect', /^\/(?![/\\])/.test(redirect) && !redirect.includes('\\') ? redirect : '/');
  destination.searchParams.set('lang', language.startsWith('en') ? 'en' : 'es');
  return destination.toString();
}