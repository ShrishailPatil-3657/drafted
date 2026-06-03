/**
 * Resolve a typed name into LinkedIn entity candidates (people / companies)
 * so the founder can pick who to tag. Server-side only.
 *
 * NOTE: people/organization search lives behind elevated LinkedIn API access
 * (typeahead / org search products) that a basic Sign-In + Share app does not
 * have. Until that access is granted, LinkedIn returns 403 and we surface a
 * clear message. The shape below matches LinkedIn's typeahead response so the
 * UI works unchanged the moment access lands.
 */
export type EntityCandidate = {
  urn: string
  name: string
  headline?: string
  picture?: string
  type: "person" | "organization"
}

export class LinkedInAccessError extends Error {}

const headers = (token: string) => ({
  Authorization: `Bearer ${token}`,
  "X-Restli-Protocol-Version": "2.0.0",
})

export async function searchEntities(input: {
  accessToken: string
  query: string
}): Promise<EntityCandidate[]> {
  const q = input.query.trim()
  if (!q) return []

  // Organization lookup by name (Marketing/Community Management products).
  const orgUrl = `https://api.linkedin.com/v2/organizations?q=vanityName&vanityName=${encodeURIComponent(q)}`
  const res = await fetch(orgUrl, { headers: headers(input.accessToken) })

  if (res.status === 403 || res.status === 401) {
    throw new LinkedInAccessError(
      "LinkedIn search needs additional API access (People/Org search), which this app doesn't have yet."
    )
  }
  if (!res.ok) {
    throw new Error(`LinkedIn search failed (${res.status}): ${await res.text()}`)
  }

  const json = (await res.json()) as {
    elements?: { id?: number; localizedName?: string; vanityName?: string }[]
  }
  return (json.elements ?? []).map((el) => ({
    urn: `urn:li:organization:${el.id}`,
    name: el.localizedName ?? el.vanityName ?? q,
    type: "organization" as const,
  }))
}
