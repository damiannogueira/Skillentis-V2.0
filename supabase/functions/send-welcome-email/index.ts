import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { allowUserEmail } from '../_shared/email-authorization.ts'
import { sendLoggedTemplateEmail } from '../_shared/send-logged-email.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')

  if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
    console.error('Missing required environment variables')
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const authToken = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') || ''
  const authClient = createClient(supabaseUrl, supabaseAnonKey)
  const { data, error } = await authClient.auth.getUser(authToken)
  if (error || !allowUserEmail('welcome', data.user) || !data.user?.email) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let lang: 'es' | 'en' = 'es'
  try {
    const body = await req.json()
    if (body?.lang === 'en') lang = 'en'
  } catch {
    // Empty or invalid JSON defaults to 'es'
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  try {
    const result = await sendLoggedTemplateEmail(supabase, 'welcome', data.user.email, {
      templateData: { lang },
      idempotencyKey: `welcome-${data.user.id}`,
    })
    if (!result.sent) {
      return new Response(JSON.stringify({ success: false, reason: result.reason }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('Failed to send welcome email', {
      message: err instanceof Error ? err.message : String(err),
    })
    return new Response(JSON.stringify({ error: 'Failed to send welcome email' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})