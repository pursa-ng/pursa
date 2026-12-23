import { requireTeam } from "@/lib/data"
import { SettingsForm } from "./settings-form"
import { signOut } from "@/app/(app)/actions"
import { Button } from "@/components/ui/button"

export const metadata = { title: "Settings" }

export default async function SettingsPage() {
  const { team, profile, user } = await requireTeam()
  const isOwner = team.owner_id === user.id
  return (
    <div className="space-y-6">
      <h1 className="text-[24px] font-bold">Settings</h1>
      <SettingsForm
        teamId={team.id}
        isOwner={isOwner}
        fullName={profile?.full_name ?? ""}
        phone={profile?.phone ?? user.phone ?? ""}
        teamName={team.name}
        overdraftDay={team.overdraft_reminder_day}
        foreignWithdrawals={team.foreign_withdrawals}
      />
      <form action={signOut}>
        <Button type="submit" variant="outline" size="xl" className="w-full text-money-out">Sign out</Button>
      </form>
    </div>
  )
}
