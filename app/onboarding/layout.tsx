import { AuthThemeToggle } from "@/components/drafted/auth-theme-toggle"

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#e8e8e8] dark:bg-[#0a0a0b]">
      <AuthThemeToggle />
      {children}
    </div>
  )
}
