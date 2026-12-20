import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyWebhook, EventName, type PaddleEnv } from '../_shared/paddle.ts';
import { sendLoggedTemplateEmail } from '../_shared/send-logged-email.ts';

let _supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }
  return _supabase;
}

// Entitlements are derived from the subscriptions table via
// public.get_effective_role(), so the webhook only keeps that table current.

async function handleSubscriptionCreated(data: any, env: PaddleEnv) {
  const { id, customerId, items, status, currentBillingPeriod, customData } = data;
  const userId = customData?.userId;
  if (!userId) {
    console.error('No userId in customData');
    return;
  }
  const item = items[0];
  const priceId = item.price.importMeta?.externalId;
  const productId = item.product.importMeta?.externalId;
  if (!priceId || !productId) {
    console.warn('Skipping subscription: missing importMeta.externalId', {
      rawPriceId: item.price.id,
      rawProductId: item.product.id,
    });
    return;
  }
  await getSupabase().from('subscriptions').upsert({
    user_id: userId,
    paddle_subscription_id: id,
    paddle_customer_id: customerId,
    product_id: productId,
    price_id: priceId,
    status,
    current_period_start: currentBillingPeriod?.startsAt,
    current_period_end: currentBillingPeriod?.endsAt,
    environment: env,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'paddle_subscription_id' });
  await sendSubEmail(userId, 'subscription-confirmed', `sub-confirmed-${id}`, { plan: planName(productId), trial: status === 'trialing' });
}

async function sendSubEmail(userId: string | null | undefined, templateName: string, key: string, templateData: Record<string, unknown>) {
  if (!userId) return;
  try {
    const { data: profile } = await getSupabase().from('profiles').select('email').eq('id', userId).maybeSingle();
    if (!profile?.email) return;
    await sendLoggedTemplateEmail(getSupabase(), templateName, profile.email, {
      templateData,
      idempotencyKey: key,
    });
  } catch (e) {
    console.warn('subscription email failed', templateName, e instanceof Error ? e.message : e);
  }
}

const planName = (productId?: string | null) => (productId || '').toLowerCase().includes('recruiter') ? 'Pro Recruiter' : 'Pro';

async function userForSub(subId: string) {
  const { data } = await getSupabase().from('subscriptions').select('user_id, product_id').eq('paddle_subscription_id', subId).maybeSingle();
  return data;
}

async function handleSubscriptionUpdated(data: any, env: PaddleEnv) {
  const { id, status, currentBillingPeriod, scheduledChange, items } = data;
  const newPrice = items?.[0]?.price?.importMeta?.externalId;
  const newProduct = items?.[0]?.product?.importMeta?.externalId;
  await getSupabase().from('subscriptions')
    .update({
      status,
      current_period_start: currentBillingPeriod?.startsAt,
      current_period_end: currentBillingPeriod?.endsAt,
      cancel_at_period_end: scheduledChange?.action === 'cancel',
      ...(newPrice ? { price_id: newPrice } : {}),
      ...(newProduct ? { product_id: newProduct } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('paddle_subscription_id', id)
    .eq('environment', env);
  if (scheduledChange?.action === 'cancel') {
    const sub = await userForSub(id);
    await sendSubEmail(sub?.user_id, 'subscription-canceled', `sub-cancel-scheduled-${id}-${scheduledChange.effectiveAt ?? ''}`, { plan: planName(sub?.product_id), endDate: scheduledChange.effectiveAt ?? currentBillingPeriod?.endsAt });
  }
}

async function handleSubscriptionCanceled(data: any, env: PaddleEnv) {
  const { id, currentBillingPeriod } = data;
  await getSupabase().from('subscriptions')
    .update({
      status: 'canceled',
      current_period_end: currentBillingPeriod?.endsAt,
      updated_at: new Date().toISOString(),
    })
    .eq('paddle_subscription_id', id)
    .eq('environment', env);
  const sub = await userForSub(id);
  await sendSubEmail(sub?.user_id, 'subscription-canceled', `sub-canceled-${id}`, { plan: planName(sub?.product_id) });
}

async function handleWebhook(req: Request, env: PaddleEnv) {
  const event = await verifyWebhook(req, env);
  console.log('Paddle event:', event.eventType);
  switch (event.eventType) {
    case EventName.SubscriptionCreated:
      await handleSubscriptionCreated(event.data, env);
      break;
    case EventName.SubscriptionUpdated:
      await handleSubscriptionUpdated(event.data, env);
      break;
    case EventName.SubscriptionCanceled:
      await handleSubscriptionCanceled(event.data, env);
      break;
    default:
      console.log('Unhandled event:', event.eventType);
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }
  const url = new URL(req.url);
  const env = (url.searchParams.get('env') || 'sandbox') as PaddleEnv;
  try {
    await handleWebhook(req, env);
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('Webhook error:', e);
    return new Response('Webhook error', { status: 400 });
  }
});
