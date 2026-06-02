/**
 * Publish a post to a member's LinkedIn feed via the UGC Posts API
 * (`w_member_social` scope). Supports plain text, a single image, and
 * @-mentions of people/organizations.
 *
 * Server-side only — needs the stored access token.
 */
const UGC_POSTS_URL = "https://api.linkedin.com/v2/ugcPosts"
const REGISTER_UPLOAD_URL = "https://api.linkedin.com/v2/assets?action=registerUpload"

export type Mention = { name: string; urn: string; start: number; length: number }

const headers = (token: string) => ({
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
  "X-Restli-Protocol-Version": "2.0.0",
})

/** Register + upload an image, returning its asset URN. */
async function uploadImageAsset(input: {
  accessToken: string
  ownerUrn: string
  bytes: ArrayBuffer
  contentType: string
}): Promise<string> {
  const reg = await fetch(REGISTER_UPLOAD_URL, {
    method: "POST",
    headers: headers(input.accessToken),
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ["urn:li:digitalmediaRecipe:feedshare-image"],
        owner: input.ownerUrn,
        serviceRelationships: [
          { relationshipType: "OWNER", identifier: "urn:li:userGeneratedContent" },
        ],
      },
    }),
  })
  if (!reg.ok) throw new Error(`registerUpload failed (${reg.status}): ${await reg.text()}`)
  const regJson = (await reg.json()) as {
    value: {
      asset: string
      uploadMechanism: {
        "com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest": { uploadUrl: string }
      }
    }
  }
  const uploadUrl =
    regJson.value.uploadMechanism["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"].uploadUrl
  const asset = regJson.value.asset

  const put = await fetch(uploadUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${input.accessToken}`, "Content-Type": input.contentType },
    body: input.bytes,
  })
  if (!put.ok) throw new Error(`image upload failed (${put.status}): ${await put.text()}`)
  return asset
}

/** Build shareCommentary mention annotations from stored mentions. */
function buildAttributes(mentions?: Mention[]) {
  if (!mentions || mentions.length === 0) return undefined
  return mentions.map((m) => ({
    length: m.length,
    start: m.start,
    value: m.urn.includes(":organization:")
      ? { "com.linkedin.common.CompanyAttributedEntity": { company: m.urn } }
      : { "com.linkedin.common.MemberAttributedEntity": { member: m.urn } },
  }))
}

export async function publishToLinkedIn(input: {
  accessToken: string
  authorSub: string
  text: string
  image?: { bytes: ArrayBuffer; contentType: string } | null
  mentions?: Mention[]
}): Promise<{ urn: string }> {
  const author = `urn:li:person:${input.authorSub}`

  let assetUrn: string | null = null
  if (input.image) {
    assetUrn = await uploadImageAsset({
      accessToken: input.accessToken,
      ownerUrn: author,
      bytes: input.image.bytes,
      contentType: input.image.contentType,
    })
  }

  const shareContent: Record<string, unknown> = {
    shareCommentary: { text: input.text, attributes: buildAttributes(input.mentions) },
    shareMediaCategory: assetUrn ? "IMAGE" : "NONE",
  }
  if (assetUrn) {
    shareContent.media = [{ status: "READY", media: assetUrn }]
  }

  const res = await fetch(UGC_POSTS_URL, {
    method: "POST",
    headers: headers(input.accessToken),
    body: JSON.stringify({
      author,
      lifecycleState: "PUBLISHED",
      specificContent: { "com.linkedin.ugc.ShareContent": shareContent },
      visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`LinkedIn publish failed (${res.status}): ${detail}`)
  }

  const urn =
    res.headers.get("x-restli-id") ??
    ((await res.json().catch(() => null)) as { id?: string } | null)?.id ??
    ""
  return { urn }
}
