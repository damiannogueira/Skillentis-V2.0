import { createEmailWebhookHandler } from 'npm:@lovable.dev/email-js@0.8.0'
import { createClient } from 'npm:@supabase/supabase-js@2'

function getSupabase() {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }
  return createClient(supabaseUrl, supabaseServiceKey)
}

async function recordSuppression(
  eventId: string,
  recipient: string,
  messageId: string | undefined,
  reason: 'bounce' | 'complaint' | 'unsubscribe',
  status: 'bounced' | 'complained' | 'suppressed',
  errorMessage: string
) {
  const supabase = getSupabase()
  const normalizedEmail = recipient.toLowerCase()

  const { error: suppressError } = await supabase
    .from('suppressed_emails')
    .upsert(
      {
        email: normalizedEmail,
        reason,
        metadata: null,
      },
      { onConflict: 'email' }
    )

  if (suppressError) {
    console.error('Failed to upsert suppressed_emails', {
      code: suppressError.code,
      message: suppressError.message,
      event_id: eventId,
    })
    throw new Error(`Failed to upsert suppressed_emails: ${suppressError.message}`)
  }

  const { error: logError } = await supabase
    .from('email_send_log')
    .insert({
      message_id: messageId ?? null,
      template_name: 'system',
      recipient_email: normalizedEmail,
      status,
      error_message: errorMessage,
      metadata: null,
    })

  if (logError) {
    console.error('Failed to insert email_send_log', {
      code: logError.code,
      message: logError.message,
      event_id: eventId,
    })
    throw new Error(`Failed to insert email_send_log: ${logError.message}`)
  }
}

const handler = createEmailWebhookHandler({
  apiKey: Deno.env.get('LOVABLE_API_KEY')!,
  on: {
    'email.bounced': async (event) => {
      await recordSuppression(
        event.event_id,
        event.data.recipient,
        event.data.message_id,
        'bounce',
        'bounced',
        'Permanent bounce — email address is invalid or rejected'
      )
    },
    'email.complaint': async (event) => {
      await recordSuppression(
        event.event_id,
        event.data.recipient,
        event.data.message_id,
        'complaint',
        'complained',
        'Spam complaint — recipient marked email as spam'
      )
    },
    'email.unsubscribed': async (event) => {
      await recordSuppression(
        event.event_id,
        event.data.recipient,
        event.data.message_id,
        'unsubscribe',
        'suppressed',
        'Recipient unsubscribed'
      )
    },
  },
})

Deno.serve((req) => handler(req))
