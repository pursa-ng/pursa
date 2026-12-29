"use client"

import { useEffect, useState } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { AuthShell } from "@/components/pursa/auth-shell"
import { createClient } from "@/lib/supabase/client"

const RESEND_AFTER = 30

/** Turns 0803 123 4567 / 803 123 4567 / +234 803… into +2348031234567. */
function toE164(raw: string) {
  const d = raw.replace(/\D/g, "")
  if (d.startsWith("234")) return "+" + d
  if (d.startsWith("0")) return "+234" + d.slice(1)
  return "+234" + d
}

export default function LoginPage() {
  const [step, setStep] = useState<"phone" | "code">("phone")
  const [isNew, setIsNew] = useState(false)
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(RESEND_AFTER)

  const e164 = toE164(phone)
  const phoneOk = /^\+234[789][01]\d{8}$/.test(e164)

  useEffect(() => {
    if (step !== "code" || wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [step, wait])

  async function sendCode(channel: "whatsapp" | "sms") {
    setBusy(true)
    const { error } = await createClient().auth.signInWithOtp({ phone: e164, options: { channel } })
    setBusy(false)
    if (error) return toast.error(error.message)
    setStep("code")
    setWait(RESEND_AFTER)
    toast.success("Code sent")
  }

  const [signingIn, setSigningIn] = useState(false)

  async function verify(token: string) {
    if (busy || signingIn) return
    setBusy(true)
    const { error } = await createClient().auth.verifyOtp({ phone: e164, token, type: "sms" })
    if (error) {
      setBusy(false)
      setCode("")
      return toast.error("That code didn't work. Check it and try again.")
    }
    setSigningIn(true)
    // Full page load so the new session cookie is read by the server straight away.
    window.location.assign("/")
  }

  return (
    <AuthShell>

      {step === "phone" ? (
        <form
          className="mt-14 flex flex-1 flex-col lg:mt-0 lg:flex-none"
          onSubmit={(e) => {
            e.preventDefault()
            if (phoneOk) sendCode("sms")
          }}
        >
          <h1 className="text-[28px] leading-tight font-bold">{isNew ? "Create your Pursa account" : "Sign in to Pursa"}</h1>
          <p className="mt-2 text-ink-muted">
            {isNew ? "Enter your phone number. We'll send a code to confirm it's you, then set up your team." : "We'll text a 6-digit code to your phone."}
          </p>

          <Label htmlFor="phone" className="mt-8 mb-2 text-sm font-semibold">
            Phone number
          </Label>
          <div className="flex h-12 items-center overflow-hidden rounded-lg border border-input bg-card focus-within:ring-3 focus-within:ring-ring/40">
            <span className="flex h-full items-center border-r bg-surface-muted px-3 text-[15px] font-semibold">+234</span>
            <Input
              id="phone"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="803 123 4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-full rounded-none border-0 bg-transparent text-[16px] shadow-none focus-visible:ring-0"
            />
          </div>

          <div className="mt-auto pt-8 lg:mt-8 lg:pt-0">
            <Button type="submit" size="xl" className="w-full" disabled={!phoneOk || busy}>
              {busy && <Loader2 className="animate-spin" />} {isNew ? "Create account" : "Send code"}
            </Button>
            <p className="mt-4 text-center text-sm text-ink-muted">
              {isNew ? "Already have an account? " : "New to Pursa? "}
              <button type="button" onClick={() => setIsNew(!isNew)} className="font-semibold text-brand">
                {isNew ? "Sign in" : "Create an account"}
              </button>
            </p>
          </div>
        </form>
      ) : (
        <div className="mt-10 flex flex-1 flex-col lg:mt-0 lg:flex-none">
          <button
            type="button"
            onClick={() => {
              setStep("phone")
              setCode("")
            }}
            className="-ml-1 flex items-center gap-1 self-start text-sm font-semibold text-brand"
          >
            <ArrowLeft className="size-4" /> Change number
          </button>
          <h1 className="mt-6 text-[28px] leading-tight font-bold">Enter your code</h1>
          <p className="mt-2 text-ink-muted">
            Sent to <span className="font-semibold text-ink">{e164}</span> by SMS.
          </p>

          <div className="mt-8">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(v) => {
                setCode(v)
                if (v.length === 6) verify(v)
              }}
              autoFocus
              inputMode="numeric"
            >
              <InputOTPGroup className="gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <InputOTPSlot key={i} index={i} className="size-12 rounded-lg border text-xl font-semibold" />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>

          <div className="mt-6 text-sm">
            {wait > 0 ? (
              <p className="text-ink-muted">No code? You can ask for a new one in {wait}s.</p>
            ) : (
              <button type="button" onClick={() => sendCode("sms")} className="font-semibold text-brand" disabled={busy}>
                Send a new code
              </button>
            )}
          </div>

          <div className="mt-auto pt-8 lg:mt-8 lg:pt-0">
            <Button size="xl" className="w-full" disabled={code.length < 6 || busy || signingIn} onClick={() => verify(code)}>
              {(busy || signingIn) && <Loader2 className="animate-spin" />} {signingIn ? "Signing you in…" : "Continue"}
            </Button>
          </div>
        </div>
      )}
    </AuthShell>
  )
}
