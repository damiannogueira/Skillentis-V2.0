import { createClient } from 'npm:@supabase/supabase-js@2';
import { gatewayFetch, type PaddleEnv } from '../_shared/paddle.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const anon = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: claimsErr } = await anon.auth.getClaims(token);
    if (claimsErr || !claims?.claims?.sub) return json({ error: 'Unauthorized' }, 401);
    const userId = claims.claims.sub as string;

    const body = await req.json().catch(() => ({}));
    const environment = (body?.environment === 'live' ? 'live' : 'sandbox') as PaddleEnv;

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    const { data: sub } = await admin
      .from('subscriptions')
      .select('paddle_subscription_id, status, cancel_at_period_end')
      .eq('user_id', userId)
      .eq('environment', environment)
      .in('status', ['active', 'trialing', 'past_due'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) return json({ error: 'No active subscription found' }, 404);
    if (sub.cancel_at_period_end) return json({ error: 'Already scheduled to cancel' }, 400);

    const res = await gatewayFetch(
      environment,
      `/subscriptions/${sub.paddle_subscription_id}/cancel`,
      { method: 'POST', body: JSON.stringify({ effective_from: 'next_billing_period' }) }
    );
    const result = await res.json();
    if (!res.ok) {
      console.error('cancel-subscription paddle error:', JSON.stringify(result));
      return json({ error: result?.error?.detail ?? 'Could not cancel subscription' }, 400);
    }

    const endsAt = result?.data?.scheduled_change?.effective_at ?? null;
    await admin
      .from('subscriptions')
      .update({ cancel_at_period_end: true, updated_at: new Date().toISOString() })
      .eq('paddle_subscription_id', sub.paddle_subscription_id);

    return json({ ok: true, endsAt });
  } catch (e) {
    console.error('cancel-subscription error:', e);
    return json({ error: e instanceof Error ? e.message : 'Unknown error' }, 500);
  }
});
