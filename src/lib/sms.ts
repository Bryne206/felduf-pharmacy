// Text messages through Arkesel (a Ghana SMS provider). Turned on by setting
// ARKESEL_API_KEY and SMS_SENDER_ID (the approved sender name, max 11 letters).

export function smsConfigured() {
  return Boolean(process.env.ARKESEL_API_KEY && process.env.SMS_SENDER_ID);
}

// Turns 024 123 4567, +233 24 123 4567 or 233241234567 into 233241234567.
export function toGhanaMsisdn(phone: string): string | null {
  const d = phone.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("233")) return d;
  if (d.length === 10 && d.startsWith("0")) return `233${d.slice(1)}`;
  if (d.length === 9) return `233${d}`;
  return null;
}

// Last 9 digits, so 024…, +233 24… and 233 24… all compare equal.
export const phoneTail = (phone: string) => phone.replace(/\D/g, "").slice(-9);

// Never throws. Returns true only when Arkesel accepted the message.
export async function sendSms(phone: string, message: string): Promise<boolean> {
  const to = toGhanaMsisdn(phone);
  if (!smsConfigured() || !to) {
    console.log(`[sms disabled] to=${to ?? "invalid"}`);
    return false;
  }
  try {
    const res = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": process.env.ARKESEL_API_KEY! },
      body: JSON.stringify({ sender: process.env.SMS_SENDER_ID, message, recipients: [to] }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as { status?: string; message?: string } | null;
    if (!res.ok || body?.status !== "success") {
      console.error("[sms] rejected", res.status, body?.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[sms]", err);
    return false;
  }
}
