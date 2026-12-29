import { idOf, subs } from "../../../lib/admin";

// نقبل خدمات الإشعارات المعروفة فقط
const hosts = [".googleapis.com", ".mozilla.com", ".push.apple.com", ".notify.windows.com"];
const preferenceKeys = ["daily", "friday", "morningAzkar", "eveningAzkar"] as const;
type PreferenceKey = (typeof preferenceKeys)[number];

async function read(req: Request, withPreferences = false) {
  const s = await req.json().catch(() => null);
  try {
    const subscription = s?.subscription ?? s;
    const url = new URL(subscription.endpoint);
    if (url.protocol !== "https:" || !hosts.some((h) => url.hostname.endsWith(h))) return null;
    if (typeof subscription.keys?.p256dh !== "string" || typeof subscription.keys?.auth !== "string") return null;
    const preferences: Partial<Record<PreferenceKey, boolean>> = {};
    for (const key of preferenceKeys) {
      if (typeof s[key] === "boolean") preferences[key] = s[key];
    }
    if (withPreferences && Object.keys(preferences).length === 0) return null;
    return {
      subscription: { endpoint: url.href, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
      preferences,
    };
  } catch { return null; }
}

export async function POST(req: Request) {
  const s = await read(req, true);
  if (!s) return new Response(null, { status: 400 });
  const ref = subs().doc(idOf(s.subscription.endpoint));
  const current = await ref.get();
  const saved = current.data();
  await ref.set({
    ...s.subscription,
    daily: typeof saved?.daily === "boolean" ? saved.daily : current.exists,
    friday: typeof saved?.friday === "boolean" ? saved.friday : current.exists,
    morningAzkar: saved?.morningAzkar === true,
    eveningAzkar: saved?.eveningAzkar === true,
    ...s.preferences,
  }, { merge: true });
  return new Response(null, { status: 201 });
}

export async function DELETE(req: Request) {
  const s = await read(req);
  if (s) await subs().doc(idOf(s.subscription.endpoint)).delete();
  return new Response(null, { status: 204 });
}
