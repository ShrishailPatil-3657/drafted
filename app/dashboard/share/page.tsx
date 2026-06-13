import { ShareReceiver } from "@/components/drafted/pwa/share-receiver"

/**
 * Share-target landing page. The OS share sheet sends title/text/url here as
 * query params (see `share_target` in app/manifest.ts). We compose them into a
 * single thought and hand off to the client receiver, which lets the founder
 * trim it before it goes into the capture flow. Auth is enforced by the
 * dashboard layout, so we don't re-check it here.
 */
export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; text?: string; url?: string }>
}) {
  const { title, text, url } = await searchParams

  const seed = [text, url]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join("\n\n")
    .trim()

  return <ShareReceiver initialText={seed || title?.trim() || ""} />
}
