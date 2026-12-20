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

const ALLOWED_ENVS = new Set<PaddleEnv>(['sandbox', 'live']);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const anon = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: claimsErr } = await anon.auth.getClaims(token);
    if (claimsErr || !claims?.claims?.sub) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const priceId = typeof body?.priceId === 'string' ? body.priceId : '';
    const environment = typeof body?.environment === 'string' ? body.environment : '';

    if (!ALLOWED_PRICES.has(priceId)) {
      return json({ error: 'Invalid priceId' }, 400);
    }
    if (!ALLOWED_ENVS.has(environment as PaddleEnv)) {
      return json({ error: 'Invalid environment' }, 400);
    }

    const env = environment as PaddleEnv;
    const response = await gatewayFetch(env, `/prices?external_id=${encodeURIComponent(priceId)}`);
    const data = await response.json();
    if (!data.data?.length) {
      return json({ error: 'Price not found' }, 404);
    }
    return json({ paddleId: data.data[0].id }, 200);
  } catch (e) {
    console.error('get-paddle-price error:', e);
    return json({ error: 'Internal server error' }, 500);
  }
});
