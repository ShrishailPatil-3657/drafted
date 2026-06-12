"use server"

import { Resend } from "resend"
import { createClient } from "@/lib/supabase/server"

const resend = new Resend(process.env.RESEND_API_KEY)

const SUPPORT_FROM = "Drafted OS <contact@draftedos.com>"
const SUPPORT_TO = "contact@draftedos.com"

type SupportResult =
  | { success: true }
  | { success: false; error: string }

export async function sendSupportEmail(formData: FormData): Promise<SupportResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const subject = (formData.get("subject") as string | null)?.trim() ?? ""
  const message = (formData.get("message") as string | null)?.trim() ?? ""

  if (!subject || !message) {
    return { success: false, error: "Subject and message are required." }
  }
  if (message.length > 2000) {
    return { success: false, error: "Message must be under 2,000 characters." }
  }

  const senderEmail = user?.email ?? "anonymous"
  const senderName = user?.user_metadata?.full_name ?? senderEmail

  const { data, error } = await resend.emails.send({
    from: SUPPORT_FROM,
    to: [SUPPORT_TO],
    replyTo: senderEmail,
    subject: `[Support] ${subject}`,
    text: `From: ${senderName} <${senderEmail}>\n\n${message}`,
    html: `<p><strong>From:</strong> ${senderName} &lt;${senderEmail}&gt;</p><hr/><p>${message.replace(/\n/g, "<br/>")}</p>`,
  })

  if (error) {
    console.error("[support] Resend error:", error)
    return { success: false, error: "Failed to send. Please try again." }
  }

  console.log("[support] Email sent:", data?.id)
  return { success: true }
}
