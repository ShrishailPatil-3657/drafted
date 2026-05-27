"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function sendOtp(email: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  })
  if (error) return { error: error.message }
  return {}
}

export async function verifyOtp(
  email: string,
  token: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  })

  if (error || !data.user) {
    return { error: error?.message ?? "Invalid or expired code. Try again." }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", data.user.id)
    .single()

  redirect(profile?.onboarding_completed ? "/dashboard" : "/onboarding")
}

export async function signOut(): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()
  if (error) return { error: error.message }
  redirect("/login")
}
