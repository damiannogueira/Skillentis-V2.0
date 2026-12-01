import { describe, expect, it } from 'vitest';
import { allowUserEmail } from '../../supabase/functions/_shared/email-authorization';

describe('App email permissions', () => {
  const verified = { email: 'developer@example.test', email_confirmed_at: '2026-11-27T00:00:00Z' };
  it('allows verified accounts to request a welcome email', () => {
    expect(allowUserEmail('welcome', verified)).toBe(true);
  });
  it('does not allow anonymous requests', () => {
    expect(allowUserEmail('welcome', null)).toBe(false);
  });
  it('does not allow unverified accounts', () => {
    expect(allowUserEmail('welcome', { email: 'developer@example.test' })).toBe(false);
  });
  it('does not allow clients to send analysis or subscription messages', () => {
    for (const name of ['analysis-ready', 'subscription-confirmed', 'subscription-canceled']) {
      expect(allowUserEmail(name, verified)).toBe(false);
    }
  });
});