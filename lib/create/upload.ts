"use client"

import { createClient } from "@/lib/supabase/client"

const BUCKET = "post-media"
const MAX_BYTES = 10 * 1024 * 1024 // 10 MB (matches the bucket limit)
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"]

/**
 * Uploads a post image to Supabase Storage under the user's own folder
 * (so the owner RLS policy passes), and returns its public URL.
 */
export async function uploadPostImage(
  file: File
): Promise<{ url: string } | { error: string }> {
  if (!ALLOWED.includes(file.type)) return { error: "Use a JPG, PNG, WebP or GIF." }
  if (file.size > MAX_BYTES) return { error: "Image is over 10 MB." }

  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "You're signed out. Refresh and try again." }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  })
  if (error) return { error: "Upload failed. Try again." }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return { url: data.publicUrl }
}
