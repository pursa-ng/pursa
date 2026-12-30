"use client"

import Link from "next/link"
import { useTheme } from "next-themes"
import { Menu } from "@base-ui/react/menu"
import { ChevronsUpDown, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react"
import { initials } from "@/lib/initials"
import { signOut } from "@/app/(app)/actions"
import { cn } from "@/lib/utils"

export function UserMenu({ name, dark = false, compact = false }: { name: string; dark?: boolean; compact?: boolean }) {
  const { theme: t, setTheme } = useTheme()
  const theme = t ?? "system"
  return (
    <Menu.Root>
      <Menu.Trigger
        className={cn("flex w-full items-center gap-3 rounded-xl text-left outline-none",
          compact ? "p-0" : "px-3 py-2.5",
          dark ? "hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-white/40" : "hover:bg-muted")}
        aria-label="Account menu"
      >
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-bold", dark ? "bg-sky text-navy" : "bg-navy text-white")}>
          {initials(name)}
        </span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">{name}</span>
              <span className={cn("block text-[12px]", dark ? "text-white/60" : "text-ink-muted")}>Account</span>
            </span>
            <ChevronsUpDown className={cn("size-4", dark ? "text-white/50" : "text-ink-muted")} />
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align={compact ? "end" : "start"} className="z-[60]">
          <Menu.Popup className="w-60 rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none transition-[opacity,transform] data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold">{name}</p>
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item render={<Link href="/settings" />} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-muted">
              <Settings className="size-4 text-ink-muted" /> Settings
            </Menu.Item>
            <Menu.Separator className="my-1 h-px bg-border" />
            <p className="px-3 pt-1 pb-1.5 text-[12px] font-medium text-ink-muted">Appearance</p>
            <div className="grid grid-cols-3 gap-1 px-1.5 pb-1.5">
              {([["light", Sun, "Light"], ["dark", Moon, "Dark"], ["system", Monitor, "Auto"]] as const).map(([v, Icon, label]) => (
                <button key={v} type="button" onClick={() => setTheme(v)}
                  className={cn("flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-semibold", theme === v ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-muted")}>
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item onClick={() => signOut()} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-money-out outline-none data-highlighted:bg-money-out-tint">
              <LogOut className="size-4" /> Sign out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
