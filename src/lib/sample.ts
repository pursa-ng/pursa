// Sample data so screens can be reviewed before the database is connected.
// Replaced by Supabase queries in the next step. Amounts are in kobo.

export type BookRow = {
  id: string
  name: string
  initials: string
  role: "member" | "subleader"
  balance: number
  note: string
}

export type AttentionRow = {
  id: string
  title: string
  detail: string
  kind: "approval" | "overdrawn" | "monthly"
  amount: number
}

export const sample = {
  leaderFirstName: "Dave",
  holding: 184_250_000,
  bookCount: 4,
  growth: "+33% this month",
  attention: [
    { id: "a1", title: "Kemi asked for a payout", detail: "Waiting for your approval", kind: "approval", amount: -4_500_000 },
    { id: "a2", title: "Tunde is overdrawn", detail: "Reminder goes on your chosen day", kind: "overdrawn", amount: -1_200_000 },
    { id: "a3", title: "Upkeep due in 3 days", detail: "Monthly item · 6 members", kind: "monthly", amount: -1_800_000 },
  ] satisfies AttentionRow[],
  recent: [
    { id: "b1", name: "Kemi Adeyemi", initials: "KA", role: "member", balance: 62_000_000, note: "Money in · yesterday" },
    { id: "b2", name: "Blessing Okafor", initials: "BO", role: "subleader", balance: 91_500_000, note: "Sub-leader · 3 members" },
    { id: "b3", name: "Tunde Bakare", initials: "TB", role: "member", balance: -1_200_000, note: "Overdrawn" },
    { id: "b4", name: "Chidi Nwosu", initials: "CN", role: "member", balance: 31_950_000, note: "Money out · Mon" },
  ] satisfies BookRow[],
}
