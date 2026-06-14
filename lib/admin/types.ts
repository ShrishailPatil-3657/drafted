// Shared shapes for the admin dashboard. Kept out of the "use server" module so
// non-async values (types) can be exported and imported by client components.

export type AdminOverview = {
  totalUsers: number
  activeToday: number
  activeLast7d: number
  linkedinConnected: number
  publishedToLinkedin: number
  postsGenerated: number
  postsPublished: number
  betaUsers: number
  paidUsers: number
  adminUsers: number
}

export type AdminUserRow = {
  id: string
  email: string
  name: string | null
  signupAt: string | null
  plan: string
  isBeta: boolean
  isPaid: boolean
  isAdmin: boolean
  onboardingCompleted: boolean
  postsGenerated: number
  postsPublishedToLinkedin: number
  linkedinConnected: boolean
  lastSeenAt: string | null
  lastSignInAt: string | null
  timeSpentMs: number
}

export type AdminUserEvent = {
  eventType: string
  createdAt: string
}

export type AdminUserSession = {
  startedAt: string
  lastHeartbeatAt: string
  endedAt: string | null
  durationMs: number
}

export type AdminUserPost = {
  id: string
  status: string
  publishedToLinkedin: boolean
  createdAt: string
  publishedAt: string | null
}

export type AdminUserDetail = {
  user: AdminUserRow
  events: AdminUserEvent[]
  sessions: AdminUserSession[]
  posts: AdminUserPost[]
  linkedin: {
    connected: boolean
    connectedAt: string | null
    expiresAt: string | null
    name: string | null
  } | null
}
