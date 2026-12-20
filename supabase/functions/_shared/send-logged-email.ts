import {
  sendTemplateEmail,
  type SendTemplateEmailOptions,
  type SendTemplateEmailResult,
} from './transactional-email-templates/send-email.ts'

export async function sendLoggedTemplateEmail(
  supabase: any,
  templateName: string,
  to: string,
  options: SendTemplateEmailOptions = {}
): Promise<SendTemplateEmailResult> {
  try {
    const result = await sendTemplateEmail(templateName, to, options)
    const status = result.sent ? 'sent' : 'suppressed'
    const { error: logError } = await supabase.from('email_send_log').insert({
      message_id: null,
      template_name: templateName,
      recipient_email: to,
      status,
    })
    if (logError) {
      console.warn('Failed to insert email_send_log', {
        code: logError.code,
        message: logError.message,
        templateName,
        status,
      })
    }
    return result
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    const { error: logError } = await supabase.from('email_send_log').insert({
      message_id: null,
      template_name: templateName,
      recipient_email: to,
      status: 'failed',
      error_message: errorMsg.slice(0, 1000),
    })
    if (logError) {
      console.warn('Failed to insert email_send_log', {
        code: logError.code,
        message: logError.message,
        templateName,
        status: 'failed',
      })
    }
    throw error
  }
}