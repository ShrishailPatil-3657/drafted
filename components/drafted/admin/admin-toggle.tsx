"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { setUserAdmin } from "@/actions/admin"
import { Button } from "@/components/ui/button"

export function AdminToggle({
  userId,
  isAdmin,
}: {
  userId: string
  isAdmin: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const toggle = () => {
    setError(null)
    startTransition(async () => {
      const res = await setUserAdmin(userId, !isAdmin)
      if (res.error) setError(res.error)
      else router.refresh()
    })
  }

  return (
    <div className="flex items-center gap-3">
      <Button
        variant={isAdmin ? "outline" : "default"}
        size="sm"
        onClick={toggle}
        disabled={pending}
      >
        {pending
          ? "Saving…"
          : isAdmin
            ? "Revoke admin"
            : "Make admin"}
      </Button>
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </div>
  )
}
