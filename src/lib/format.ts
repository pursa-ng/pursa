const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })
export function formatNairaServer(kobo: number) {
  return naira.format(kobo / 100).replace("NGN", "₦")
}
