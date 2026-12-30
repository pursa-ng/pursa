// Reads a bank receipt (photo or PDF) a team member uploaded and returns the key details.
// Called from the app with the receipt's storage path: receipts/<team_id>/<file>.
// Secret needed (Supabase → Edge Functions → Secrets): ANTHROPIC_API_KEY
import { createClient } from "jsr:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } })

const PROMPT = `You are reading a Nigerian bank transfer receipt, POS slip or payment screenshot.
Return ONLY a JSON object with these keys (use null when not shown):
{"amount_naira": number, "type": "credit" | "debit" | null, "date": "YYYY-MM-DD" | null,
 "sender_name": string | null, "recipient_name": string | null, "bank": string | null,
 "reference": string | null, "narration": string | null, "is_receipt": boolean}
amount_naira is the transferred amount as a plain number (no commas, no fees). If the image is not a receipt, set is_receipt false.`

function toBase64(buf: ArrayBuffer) {
  let s = ""
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  const key = Deno.env.get("ANTHROPIC_API_KEY")
  if (!key) return json({ error: "not_configured" }, 501)

  const { path } = await req.json().catch(() => ({ path: "" }))
  const teamId = String(path ?? "").split("/")[0]
  if (!teamId || !String(path).includes("/")) return json({ error: "bad_request" }, 400)

  // The caller must belong to the team the receipt is filed under.
  const url = Deno.env.get("SUPABASE_URL")!
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  })
  const { data: mine } = await asUser.from("team_members").select("id").eq("team_id", teamId).limit(1)
  if (!mine?.length) return json({ error: "forbidden" }, 403)

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
  const { data: file, error } = await admin.storage.from("receipts").download(path)
  if (error || !file) return json({ error: "not_found" }, 404)

  const type = file.type || "image/jpeg"
  const data = toBase64(await file.arrayBuffer())
  const source = type === "application/pdf"
    ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
    : { type: "image", source: { type: "base64", media_type: ["image/png", "image/webp", "image/gif"].includes(type) ? type : "image/jpeg", data } }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("RECEIPT_MODEL") ?? "claude-haiku-5-5",
      max_tokens: 400,
      messages: [{ role: "user", content: [source, { type: "text", text: PROMPT }] }],
    }),
  })
  if (!res.ok) {
    console.error("Anthropic error", res.status, await res.text())
    return json({ error: "read_failed" }, 502)
  }
  const out = await res.json()
  const text: string = out?.content?.find((c: { type: string }) => c.type === "text")?.text ?? ""
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) return json({ error: "read_failed" }, 502)
  try {
    return json({ receipt: JSON.parse(match[0]) })
  } catch {
    return json({ error: "read_failed" }, 502)
  }
})
