import { getAdminUserList } from "@/actions/admin"

function formatDate(iso: string | null): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * Onboarded-but-unpaid leads: users who finished onboarding (we have their
 * voice profile + details) but never started a plan and aren't beta testers.
 * These are the warm follow-ups — reach out and ask what stopped them.
 */
export default async function AdminLeadsPage() {
  const users = await getAdminUserList()
  const leads = users
    .filter((u) => u.onboardingCompleted && !u.isPaid && !u.isBeta && !u.isAdmin)
    .sort((a, b) => (b.signupAt ?? "").localeCompare(a.signupAt ?? ""))

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {leads.length} {leads.length === 1 ? "person" : "people"} onboarded but
          haven&apos;t started a plan. Warm follow-ups — ask what stopped them.
        </p>
      </div>

      {leads.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No unpaid leads right now. Everyone who onboarded is on a plan or in beta.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Posts</th>
                <th className="px-4 py-2 font-medium">Signed up</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="px-4 py-2">{u.name || "—"}</td>
                  <td className="px-4 py-2">
                    <a href={`mailto:${u.email}`} className="hover:underline">
                      {u.email || "—"}
                    </a>
                  </td>
                  <td className="px-4 py-2 tabular-nums">{u.postsGenerated}</td>
                  <td className="px-4 py-2 tabular-nums">{formatDate(u.signupAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
