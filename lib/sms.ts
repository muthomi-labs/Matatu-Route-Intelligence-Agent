import AfricasTalking from 'africastalking'

export async function sendSms(to: string, message: string) {
  const apiKey = process.env.AT_API_KEY
  const username = process.env.AT_USERNAME
  const shortcode = process.env.AT_SHORTCODE

  if (!apiKey || !username || !shortcode) {
    console.warn('Africa\'s Talking credentials not configured, skipping SMS send')
    return { success: false, reason: 'missing_credentials' }
  }

  const client = AfricasTalking({ apiKey, username })
  const sms = client.SMS

  const normalizedTo = to.startsWith('+') ? to : `+${to.replace(/^0/, '254')}`

  const result = await sms.send({
    to: [normalizedTo],
    message,
    from: shortcode,
  })

  return result
}
