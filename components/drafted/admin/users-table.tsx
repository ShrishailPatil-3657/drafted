"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpDown, Check } from "lucide-react"
import type { AdminUserRow } from "@/lib/admin/types"
import { formatDuration, formatRelative } from "@/lib/admin/format"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"

type SortKey =
  | "email"
  | "postsGenerated"
  | "postsPublishedToLinkedin"
  | "timeSpentMs"
  | "lastSeenAt"

function SortHead({
  k,
  label,
  right,
  active,
  onSort,
}: {
  k: SortKey
  label: string
  right?: boolean
  active: boolean
  onSort: (k: SortKey) => void
}) {
  return (
    <TableHead className={right ? "text-right" : undefined}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1 hover:text-foreground ${
          right ? "flex-row-reverse" : ""
        } ${active ? "text-foreground" : ""}`}
      >
        {label}
        <ArrowUpDown className="h-3 w-3 opacity-50" />
      </button>
    </TableHead>
  )
}

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const [query, setQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("lastSeenAt")
  const [asc, setAsc] = useState(false)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q
      ? users.filter(
          (u) =>
            u.email.toLowerCase().includes(q) ||
            (u.name ?? "").toLowerCase().includes(q)
        )
      : users
    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case "email":
          cmp = a.email.localeCompare(b.email)
          break
        case "lastSeenAt":
          cmp =
            new Date(a.lastSeenAt ?? 0).getTime() -
            new Date(b.lastSeenAt ?? 0).getTime()
          break
        default:
          cmp = (a[sortKey] as number) - (b[sortKey] as number)
      }
      return asc ? cmp : -cmp
    })
    return sorted
  }, [users, query, sortKey, asc])

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setAsc((v) => !v)
    else {
      setSortKey(key)
      setAsc(false)
    }
  }

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search by email or name"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-xs"
      />
      <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <SortHead k="email" label="User" active={sortKey === "email"} onSort={toggleSort} />
              <TableHead>Plan</TableHead>
              <SortHead k="postsGenerated" label="Generated" right active={sortKey === "postsGenerated"} onSort={toggleSort} />
              <SortHead k="postsPublishedToLinkedin" label="Published" right active={sortKey === "postsPublishedToLinkedin"} onSort={toggleSort} />
              <TableHead className="text-center">LinkedIn</TableHead>
              <SortHead k="timeSpentMs" label="Time spent" right active={sortKey === "timeSpentMs"} onSort={toggleSort} />
              <SortHead k="lastSeenAt" label="Last seen" right active={sortKey === "lastSeenAt"} onSort={toggleSort} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No users match.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((u) => (
                <TableRow key={u.id} className="group">
                  <TableCell>
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="flex flex-col group-hover:underline"
                    >
                      <span className="font-medium text-foreground">
                        {u.name || u.email || "—"}
                      </span>
                      {u.name && u.email ? (
                        <span className="text-xs text-muted-foreground">{u.email}</span>
                      ) : null}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {u.isAdmin ? <Badge>Admin</Badge> : null}
                      {u.isPaid ? <Badge variant="secondary">{u.plan}</Badge> : null}
                      {u.isBeta ? <Badge variant="outline">Beta</Badge> : null}
                      {!u.isAdmin && !u.isPaid && !u.isBeta ? (
                        <Badge variant="outline">Free</Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {u.postsGenerated}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {u.postsPublishedToLinkedin}
                  </TableCell>
                  <TableCell className="text-center">
                    {u.linkedinConnected ? (
                      <Check className="mx-auto h-4 w-4 text-primary" />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatDuration(u.timeSpentMs)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatRelative(u.lastSeenAt)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
