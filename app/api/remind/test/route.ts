import webpush from "web-push";
import { adminAuth, idOf, subs } from "../../../../lib/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let endpoint = "";
  try {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return new Response(null, { status: 401 });
    const user = await adminAuth().verifyIdToken(token);
    if (!process.env.ADMIN_UID || user.uid !== process.env.ADMIN_UID) return new Response(null, { status: 403 });
    const body = await req.json();
    const subscription = body?.subscription as webpush.PushSubscription | undefined;
    endpoint = subscription?.endpoint ?? "";
    const title = typeof body?.title === "string" ? body.title.slice(0, 100) : "تذكير يوم الجمعة 🤍";
    const text = typeof body?.body === "string" ? body.body.slice(0, 500) : "هذا إشعار تجريبي.";
    if (!subscription?.endpoint || !subscription.keys?.auth || !subscription.keys?.p256dh) return new Response(null, { status: 400 });
    const stored = await subs().doc(idOf(subscription.endpoint)).get();
    if (!stored.exists) return Response.json({ error: "subscription-required" }, { status: 400 });
    if (!process.env.VAPID_SUBJECT || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return new Response(null, { status: 503 });
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    await webpush.sendNotification(stored.data() as webpush.PushSubscription, JSON.stringify({ title, body: text }));
    return Response.json({ status: "sent" });
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode === 404 || statusCode === 410) {
      if (endpoint) await subs().doc(idOf(endpoint)).delete().catch(() => undefined);
    }
    return Response.json({ status: "failed" }, { status: 500 });
  }
}
