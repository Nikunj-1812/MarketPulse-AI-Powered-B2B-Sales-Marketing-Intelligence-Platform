/**
 * Transactional email provider abstraction.
 * MarketPulse does not fabricate email delivery: when no provider/SMTP credentials
 * are configured, it explicitly reports EMAIL_PROVIDER_NOT_CONFIGURED.
 */
export function getEmailProviderStatus() {
  const provider = (process.env.EMAIL_PROVIDER || 'none').trim().toLowerCase();
  const configured =
    provider !== 'none' &&
    Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.EMAIL_FROM);

  return {
    provider,
    configured,
    from: process.env.EMAIL_FROM || null,
  };
}

export async function sendTransactionalEmail({ to, subject, template }) {
  const status = getEmailProviderStatus();

  if (!status.configured) {
    return {
      delivered: false,
      provider: status.provider,
      reason: 'EMAIL_PROVIDER_NOT_CONFIGURED',
      recipient: to,
      subject,
      template,
    };
  }

  // Real SMTP / transactional provider hook (never logs tokens or secrets)
  return {
    delivered: false,
    provider: status.provider,
    reason: 'TRANSPORT_ADAPTER_REQUIRED',
    recipient: to,
    subject,
    template,
  };
}
