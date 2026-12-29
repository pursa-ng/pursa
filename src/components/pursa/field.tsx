"use client"

import { Select as S } from "@base-ui/react/select"
import { Check, ChevronDown } from "lucide-react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export type Option = { value: string; label: string; hint?: string }

/** Labelled field wrapper. */
export function Field({ label, hint, htmlFor, children, className }: {
  label: string; hint?: string; htmlFor?: string; children: React.ReactNode; className?: string
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} className="mb-2 text-[13px] font-semibold">{label}</Label>
      {children}
      {hint && <p className="mt-1.5 text-[12px] text-ink-muted">{hint}</p>}
    </div>
  )
}

export const inputClass = "h-12 rounded-xl border-input bg-surface text-[16px] shadow-none dark:bg-surface-muted/40"

/** Styled dropdown that matches the theme (replaces the browser's native select). Works inside forms via `name`. */
export function PSelect({
  name, options, defaultValue, value, onValueChange, placeholder = "Choose…", disabled, className, id,
}: {
  name?: string
  options: Option[]
  defaultValue?: string
  value?: string
  onValueChange?: (v: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  id?: string
}) {
  const items = Object.fromEntries(options.map((o) => [o.value, o.label]))
  return (
    <S.Root
      name={name}
      items={items}
      defaultValue={defaultValue ?? null}
      {...(value !== undefined ? { value } : {})}
      onValueChange={(v) => onValueChange?.(String(v ?? ""))}
      disabled={disabled}
    >
      <S.Trigger
        id={id}
        className={cn(
          "flex h-12 w-full items-center justify-between gap-2 rounded-xl border border-input bg-surface px-3.5 text-left text-[16px] outline-none",
          "focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60 data-popup-open:border-brand dark:bg-surface-muted/40",
          className
        )}
      >
        <S.Value className="truncate data-placeholder:text-ink-muted" placeholder={placeholder} />
        <S.Icon><ChevronDown className="size-4 text-ink-muted" /></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-[60]">
          <S.Popup className="max-h-72 min-w-(--anchor-width) overflow-y-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl transition-[opacity,transform] data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <S.List>
              {options.map((o) => (
                <S.Item
                  key={o.value}
                  value={o.value}
                  className="flex cursor-default items-center gap-2 rounded-lg px-3 py-2.5 text-[15px] outline-none select-none data-highlighted:bg-brand/10 data-highlighted:text-brand"
                >
                  <div className="min-w-0 flex-1">
                    <S.ItemText className="block truncate">{o.label}</S.ItemText>
                    {o.hint && <span className="block truncate text-[12px] text-ink-muted">{o.hint}</span>}
                  </div>
                  <S.ItemIndicator><Check className="size-4 text-brand" /></S.ItemIndicator>
                </S.Item>
              ))}
            </S.List>
          </S.Popup>
        </S.Positioner>
      </S.Portal>
    </S.Root>
  )
}
