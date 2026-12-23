"use client"

import { useActionState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createTeam } from "./actions"

export function WelcomeForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState(createTeam, {})
  return (
    <form action={action} className="mt-8 flex flex-1 flex-col lg:flex-none">
      <Label htmlFor="fullName" className="mb-2 text-sm font-semibold">Your full name</Label>
      <Input id="fullName" name="fullName" defaultValue={defaultName} autoComplete="name" placeholder="Adaeze Okonkwo" className="h-12 text-[16px]" required />

      <Label htmlFor="teamName" className="mt-6 mb-2 text-sm font-semibold">Team name</Label>
      <Input id="teamName" name="teamName" placeholder="Diamond Achievers" className="h-12 text-[16px]" required />
      <p className="mt-2 text-[13px] text-ink-muted">You&apos;ll be the leader. You can add members and sub-leaders next.</p>

      {state.error && <p className="mt-4 text-sm font-medium text-money-out">{state.error}</p>}

      <div className="mt-auto pt-8 lg:mt-8 lg:pt-0">
        <Button type="submit" size="xl" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Create my team
        </Button>
        <p className="mt-4 rounded-lg bg-surface-muted p-3 text-[13px] text-ink-muted">
          Joining someone else&apos;s team? Ask your leader to add your phone number in Pursa, then sign in again. Your book will be waiting.
        </p>
      </div>
    </form>
  )
}
