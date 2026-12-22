import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Money in (green, +) and Money out (red, −). Always labelled, always the same size. */
export function MoneyButtons({ onIn, onOut }: { onIn?: () => void; onOut?: () => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button variant="money-in" size="xl" onClick={onIn}>
        <Plus strokeWidth={2.75} /> Money in
      </Button>
      <Button variant="money-out" size="xl" onClick={onOut}>
        <Minus strokeWidth={2.75} /> Money out
      </Button>
    </div>
  )
}
