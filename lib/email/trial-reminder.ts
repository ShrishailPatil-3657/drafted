export type TrialReminderData = {
  name: string
  planName: string
  chargeAmount: number
  chargeDate: string // e.g. "June 25, 2026"
  manageBillingUrl: string
}

export function trialReminderHtml(d: TrialReminderData): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff; color: #111; padding: 40px 24px; max-width: 520px; margin: 0 auto;">
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">Hey ${d.name},</p>

  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">
    Your Drafted ${d.planName} trial ends in 5 days. On <strong>${d.chargeDate}</strong>, you'll be charged <strong>$${d.chargeAmount}</strong>.
  </p>

  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
    If you want to make changes or cancel before then, you can manage your plan here:
  </p>

  <a href="${d.manageBillingUrl}" style="display: inline-block; background: #111; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500;">Manage billing</a>

  <p style="font-size: 13px; color: #888; margin: 32px 0 0;">
    — Drafted OS
  </p>
</body>
</html>`
}

export function trialReminderText(d: TrialReminderData): string {
  return `Hey ${d.name},

Your Drafted ${d.planName} trial ends in 5 days. On ${d.chargeDate}, you'll be charged $${d.chargeAmount}.

If you want to make changes or cancel before then, manage your plan at:
${d.manageBillingUrl}

— Drafted OS`
}
