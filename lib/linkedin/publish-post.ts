import { createAdminClient } from "@/lib/supabase/admin"
import { getLinkedInToken } from "@/lib/linkedin/connection"
import { publishToLinkedIn } from "@/lib/linkedin/publish"

/** Stored without positions; LinkedIn span offsets are computed at publish. */
type StoredMention = { name: string; urn: string }

/** Pull the object path out of a Supabase public storage URL. */
export function extractStoragePath(url: string, bucket: string): string | null {
  const marker = `/object/public/${bucket}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  return url.slice(idx + marker.length)
}

export type PublishResult =
  | { ok: true; urn: string }
  | { ok: false; error: string }

/**
 * Publish a stored post to LinkedIn and mark it published. The single publish
 * path shared by the `publishPost` server action and the scheduled-publish cron
 * worker. Uses the service-role client so it works both inside a user session
 * and from `after()`/cron contexts — every query is explicitly scoped by
 * `userId` AND `postId`. Never throws; always returns a result object.
 */
export async function publishStoredPost(input: {
  userId: string
  postId: string
  content: string
}): Promise<PublishResult> {
  const { userId, postId, content } = input
  if (!content.trim()) return { ok: false, error: "Nothing to publish." }

  const admin = createAdminClient()

  const token = await getLinkedInToken(userId)
  if (!token) return { ok: false, error: "LinkedIn is not connected." }
  if (token.expired) return { ok: false, error: "The LinkedIn connection expired. Reconnect to publish." }

  // Pull this post's image + mentions so they publish alongside the text.
  const { data: post } = await admin
    .from("posts")
    .select("media_url, media_type, mentions")
    .eq("id", postId)
    .eq("user_id", userId)
    .single()

  let image: { bytes: ArrayBuffer; contentType: string } | null = null
  if (post?.media_url && post.media_type === "image") {
    try {
      const r = await fetch(post.media_url)
      if (r.ok) image = { bytes: await r.arrayBuffer(), contentType: r.headers.get("content-type") ?? "image/jpeg" }
    } catch {
      // Non-fatal: fall back to a text-only post.
    }
  }

  // Map stored mentions to LinkedIn span offsets in the FINAL text. Names that
  // are no longer present (edited out) are simply dropped.
  const stored = (post?.mentions as StoredMention[] | null) ?? []
  const mentions = stored.flatMap((m) => {
    const start = content.indexOf(m.name)
    return start >= 0 ? [{ name: m.name, urn: m.urn, start, length: m.name.length }] : []
  })

  try {
    const { urn } = await publishToLinkedIn({
      accessToken: token.accessToken,
      authorSub: token.linkedinSub,
      text: content,
      image,
      mentions,
    })

    // Delete the image from Supabase Storage now that LinkedIn has it.
    if (post?.media_url) {
      const storagePath = extractStoragePath(post.media_url, "post-media")
      if (storagePath) {
        const { error: rmErr } = await admin.storage.from("post-media").remove([storagePath])
        if (rmErr) console.error("[publishStoredPost] storage delete", rmErr)
      }
    }

    const { error } = await admin
      .from("posts")
      .update({
        content,
        status: "published",
        published_at: new Date().toISOString(),
        linkedin_post_urn: urn || null,
        media_url: null,
        media_type: null,
        publish_error: null,
      })
      .eq("id", postId)
      .eq("user_id", userId)
    if (error) console.error("[publishStoredPost] status update", error)

    return { ok: true, urn }
  } catch (err) {
    console.error("[publishStoredPost]", err)
    return { ok: false, error: "LinkedIn rejected the post. Try again in a moment." }
  }
}
