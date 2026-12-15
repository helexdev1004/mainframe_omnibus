import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Whether a request really comes from Cal.com: Cal.com signs the raw body
 * with the webhook's secret (HMAC-SHA256, lowercase hex) and sends the
 * signature in the x-cal-signature-256 header. The secret is set in two
 * places: the webhook in Cal.com, and CAL_WEBHOOK_SECRET on the server.
 */
export function isFromCal(body: string, signature: string | null, secret: string | undefined) {
  if (!secret || !signature || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(body, "utf8").digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
