// Supabase "Send SMS" auth hook → Termii.
// Supabase calls this with the user's phone and the 6-digit code; we deliver it through Termii.
// Secrets (set in Supabase → Edge Functions → Secrets):
//   SEND_SMS_HOOK_SECRET  the hook secret Supabase shows when you enable the hook (starts with v1,whsec_)
//   TERMII_API_KEY        from the Termii dashboard
//   TERMII_SENDER_ID      your approved sender ID, e.g. Pursa
//   TERMII_BASE_URL       optional, your account's base URL from Termii (default https://api.ng.termii.com)
//   TERMII_CHANNEL        optional: dnd (default, reaches DND numbers), generic, or whatsapp
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0"

type HookPayload = { user: { phone: string }; sms: { otp: string } }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

Deno.serve(async (req) => {
  const raw = await req.text()
  const secret = (Deno.env.get("SEND_SMS_HOOK_SECRET") ?? "").replace("v1,whsec_", "")
  let payload: HookPayload
  try {
    payload = new Webhook(secret).verify(raw, Object.fromEntries(req.headers)) as HookPayload
  } catch {
    return json({ error: { http_code: 401, message: "Invalid hook signature" } }, 401)
  }

  const base = (Deno.env.get("TERMII_BASE_URL") ?? "https://api.ng.termii.com").replace(/\/$/, "")
  const res = await fetch(`${base}/api/sms/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: Deno.env.get("TERMII_API_KEY"),
      to: payload.user.phone.replace(/^\+/, ""),
      from: Deno.env.get("TERMII_SENDER_ID") ?? "Pursa",
      sms: `Your Pursa code is ${payload.sms.otp}. It expires in 10 minutes. Don't share it with anyone.`,
      type: "plain",
      channel: Deno.env.get("TERMII_CHANNEL") ?? "dnd",
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    console.error("Termii error", res.status, detail)
    return json({ error: { http_code: 502, message: "Couldn't send the code. Try again shortly." } }, 502)
  }
  return json({})
})
