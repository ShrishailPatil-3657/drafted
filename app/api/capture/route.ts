import { NextResponse } from "next/server"
import { createCapture } from "@/actions/posts"

/**
 * Replay endpoint for offline captures. The service worker POSTs queued thoughts
 * here when connectivity returns (it can't invoke a Server Action directly).
 * Same-origin cookies ride along, so `createCapture` authenticates the user and
 * runs the identical insert + background-generation path. Usage limits are
 * evaluated here, at replay time — which is correct.
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: "Bad request" }, { status: 400 })
  }

  const rawText =
    body && typeof body === "object" && "rawText" in body
      ? String((body as { rawText: unknown }).rawText ?? "")
      : ""
  const source =
    body && typeof body === "object" && (body as { source?: unknown }).source === "voice"
      ? "voice"
      : "text"

  if (!rawText.trim()) {
    return NextResponse.json({ success: false, error: "Empty thought" }, { status: 400 })
  }

  const res = await createCapture({ rawText, source })
  if (!res.success) {
    return NextResponse.json(res, { status: 422 })
  }
  return NextResponse.json(res)
}
