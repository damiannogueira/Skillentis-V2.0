import { createClient } from 'npm:@supabase/supabase-js@2';
import { gatewayFetch, type PaddleEnv } from '../_shared/paddle.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_PRICES = new Set([
  'pro_monthly',
  'pro_yearly',
  'recruiter_monthly',
  'recruiter_yearly',
]);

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
    const priceId = String(body?.priceId ?? '');
    const environment = (body?.environment === 'live' ? 'live' : 'sandbox') as PaddleEnv;
    if (!ALLOWED_PRICES.has(priceId)) return json({ error: 'Invalid priceId' }, 400);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    const { data: sub } = await admin
      .from('subscriptions')
      .select('paddle_subscription_id, price_id, status, environment')
      .eq('user_id', userId)
      .eq('environment', environment)
      .in('status', ['active', 'trialing', 'past_due'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) return json({ error: 'No active subscription found' }, 404);
    if (sub.price_id === priceId) return json({ error: 'Already on this plan' }, 400);

    // Resolve human-readable price id -> Paddle internal id
    const priceRes = await gatewayFetch(environment, `/prices?external_id=${encodeURIComponent(priceId)}`);
    const priceData = await priceRes.json();
    const paddlePriceId = priceData?.data?.[0]?.id;
    if (!paddlePriceId) return json({ error: 'Price not found' }, 404);

    const updateRes = await gatewayFetch(
      environment,
      `/subscriptions/${sub.paddle_subscription_id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          items: [{ price_id: paddlePriceId, quantity: 1 }],
          proration_billing_mode:
            sub.status === 'trialing' ? 'do_not_bill' : 'prorated_immediately',
        }),
      }
    );
    const updated = await updateRes.json();
    if (!updateRes.ok) {
      console.error('change-plan paddle error:', JSON.stringify(updated));
      return json({ error: updated?.error?.detail ?? 'Could not change plan' }, 400);
    }

    return json({ ok: true, status: updated?.data?.status ?? null });
  } catch (e) {
    console.error('change-plan error:', e);
    return json({ error: e instanceof Error ? e.message : 'Unknown error' }, 500);
  }
});
