export type BetaWelcomeData = { name: string; betaEndDate: string }
export type BetaInviteData = { inviteUrl: string; name?: string }
export type EndOfBetaData = { name: string; pricingUrl: string }

export function betaWelcomeHtml(d: BetaWelcomeData): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff; color: #111; padding: 40px 24px; max-width: 520px; margin: 0 auto;">
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">Hey ${d.name},</p>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">
    You're in. Your beta access runs until <strong>${d.betaEndDate}</strong>.
  </p>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 8px;">Three things to do this week:</p>
  <ol style="font-size: 15px; line-height: 1.8; margin: 0 0 24px; padding-left: 20px;">
    <li>Complete your voice profile — it's what makes your posts sound like <em>you</em></li>
    <li>Generate your first post from a raw idea</li>
    <li>Schedule one post to publish on LinkedIn</li>
  </ol>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
    The feedback button is in the bottom-right corner of the app. Use it. We read every submission.
  </p>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 8px;">
    Reply directly to this email if something breaks or you have a question.
  </p>
  <p style="font-size: 13px; color: #888; margin: 32px 0 0;">— Shrishail, Drafted OS</p>
</body>
</html>`
}

export function betaWelcomeText(d: BetaWelcomeData): string {
  return `Hey ${d.name},

You're in. Your beta access runs until ${d.betaEndDate}.

Three things to do this week:
1. Complete your voice profile — it's what makes your posts sound like you
2. Generate your first post from a raw idea
3. Schedule one post to publish on LinkedIn

The feedback button is in the bottom-right corner of the app. Use it. We read every submission.

Reply directly to this email if something breaks or you have a question.

— Shrishail, Drafted OS`
}

export function betaInviteHtml(d: BetaInviteData): string {
  const greeting = d.name ? `Hey ${d.name},` : `Hey,`
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff; color: #111; padding: 40px 24px; max-width: 520px; margin: 0 auto;">
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">${greeting}</p>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
    You're approved for the Drafted OS beta. Click below to get started — your access activates the moment you sign in.
  </p>
  <a href="${d.inviteUrl}" style="display: inline-block; background: #111; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 500;">Get access →</a>
  <p style="font-size: 13px; color: #888; margin: 32px 0 0;">
    This link is for you only. It activates once.<br />— Shrishail, Drafted OS
  </p>
</body>
</html>`
}

export function betaInviteText(d: BetaInviteData): string {
  const greeting = d.name ? `Hey ${d.name},` : `Hey,`
  return `${greeting}

You're approved for the Drafted OS beta. Sign in here to activate your access:

${d.inviteUrl}

This link is for you only. It activates once.

— Shrishail, Drafted OS`
}

export function endOfBetaHtml(d: EndOfBetaData): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff; color: #111; padding: 40px 24px; max-width: 520px; margin: 0 auto;">
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">Hey ${d.name},</p>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">
    Your beta week is wrapping up. Thank you — the feedback you gave directly shaped what we're building next.
  </p>
  <p style="font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
    If you want to keep your account and continue showing up on LinkedIn, here's what's available:
  </p>
  <a href="${d.pricingUrl}" style="display: inline-block; background: #111; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 500;">See pricing</a>
  <p style="font-size: 13px; color: #888; margin: 32px 0 0;">— Shrishail, Drafted OS</p>
</body>
</html>`
}

export function endOfBetaText(d: EndOfBetaData): string {
  return `Hey ${d.name},

Your beta week is wrapping up. Thank you — the feedback you gave directly shaped what we're building next.

If you want to keep your account and continue showing up on LinkedIn:
${d.pricingUrl}

— Shrishail, Drafted OS`
}
