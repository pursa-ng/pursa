import { requireTeam } from "@/lib/data"
import { SettingsForm } from "./settings-form"
import { signOut } from "@/app/(app)/actions"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/pursa/card"

export const metadata = { title: "Settings" }

export default async function SettingsPage() {
  const { team, profile, user, me } = await requireTeam()
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" subtitle="Your profile, team and how Pursa looks." />
      <SettingsForm teamId={team.id} isOwner={team.owner_id === user.id} role={me.role}
        fullName={profile?.full_name ?? ""} phone={profile?.phone ?? user.phone ?? ""} teamName={team.name}
        overdraftDay={team.overdraft_reminder_day} foreignWithdrawals={team.foreign_withdrawals} />
      <form action={signOut} className="mt-5">
        <Button type="submit" variant="outline" size="xl" className="w-full rounded-xl text-money-out hover:bg-money-out-tint hover:text-money-out">Sign out</Button>
      </form>
      <p className="mt-6 text-center text-[12px] text-ink-muted">Pursa keeps the record. It never holds your money.</p>
    </div>
  )
}
