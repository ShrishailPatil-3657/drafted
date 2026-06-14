import { getAdminUserList } from "@/actions/admin"
import { UsersTable } from "@/components/drafted/admin/users-table"

export default async function AdminUsersPage() {
  const users = await getAdminUserList()

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {users.length} {users.length === 1 ? "account" : "accounts"}. Click a
          row for the full picture.
        </p>
      </div>
      <UsersTable users={users} />
    </div>
  )
}
