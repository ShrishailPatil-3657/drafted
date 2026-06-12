import { Suspense } from "react"
import { LoginPage } from "@/components/drafted/login-page"

export default function LoginRoute() {
  return (
    <Suspense>
      <LoginPage />
    </Suspense>
  )
}
