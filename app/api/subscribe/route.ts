import { idOf, subs } from "../../../lib/admin";

// نقبل خدمات الإشعارات المعروفة فقط
const hosts = [".googleapis.com", ".mozilla.com", ".push.apple.com", ".notify.windows.com"];

async function read(req: Request, withPreferences = false) {
  const s = await req.json().catch(() => null);
  try {
    const subscription = s?.subscription ?? s;
    const url = new URL(subscription.endpoint);
    if (url.protocol !== "https:" || !hosts.some((h) => url.hostname.endsWith(h))) return null;
    if (typeof subscription.keys?.p256dh !== "string" || typeof subscription.keys?.auth !== "string") return null;
    if (withPreferences && (typeof s.daily !== "boolean" || typeof s.friday !== "boolean")) return null;
    return {
      subscription: { endpoint: url.href, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
      daily: s.daily,
      friday: s.friday,
    };
  } catch { return null; }
}

export async function POST(req: Request) {
  const s = await read(req, true);
  if (!s) return new Response(null, { status: 400 });
  await subs().doc(idOf(s.subscription.endpoint)).set({ ...s.subscription, daily: s.daily, friday: s.friday });
  return new Response(null, { status: 201 });
}

export async function DELETE(req: Request) {
  const s = await read(req);
  if (s) await subs().doc(idOf(s.subscription.endpoint)).delete();
  return new Response(null, { status: 204 });
}
