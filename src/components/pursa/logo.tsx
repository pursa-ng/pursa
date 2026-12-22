import Image from "next/image"
import { cn } from "@/lib/utils"

/** Pursa logos. Never rebuild the wordmark in a font or realign the cap. */
export function Lockup({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return (
    <Image
      src={onDark ? "/brand/pursa-lockup-on-dark.svg" : "/brand/pursa-lockup.svg"}
      alt="Pursa"
      width={673}
      height={169}
      priority
      className={cn("h-7 w-auto", className)}
    />
  )
}

export function Mark({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return (
    <Image
      src={onDark ? "/brand/pursa-mark-on-dark.svg" : "/brand/pursa-mark.svg"}
      alt="Pursa"
      width={241}
      height={169}
      className={cn("h-6 w-auto", className)}
    />
  )
}
