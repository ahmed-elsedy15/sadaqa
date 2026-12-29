import webpush from "web-push";
import { adminDb, subs } from "../../../lib/admin";
import { person } from "../../config";
import { content } from "../../content";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });

  try {
    const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Africa/Cairo" }).format(new Date());
    const dailyBody = `لا تنسوا ${person.name} من دعائكم`;
    let fridayBody = person.gender === "female"
      ? `اللهم اغفر لـ ${person.name} وارحمها`
      : `اللهم اغفر لـ ${person.name} وارحمه`;
    if (weekday === "Friday") {
      const latest = await adminDb().collection("fridayDuas").orderBy("createdAt", "desc").limit(1).get();
      const customText = latest.docs[0]?.data().text;
      if (typeof customText === "string" && customText.trim()) fridayBody = customText;
      else fridayBody = content.friday.dua;
    }

    if (!process.env.VAPID_SUBJECT || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY)
      return Response.json({ status: "push-not-configured" }, { status: 500 });
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    const all = await subs().get();
    let sent = 0, failed = 0, expired = 0;
    await Promise.all(all.docs.map(async (d) => {
      const saved = d.data();
      const daily = typeof saved.daily === "boolean" ? saved.daily : true;
      const friday = typeof saved.friday === "boolean" ? saved.friday : true;
      const body = weekday === "Friday"
        ? friday ? fridayBody : daily ? dailyBody : null
        : daily ? dailyBody : null;
      if (!body) return;
      try {
        await webpush.sendNotification(d.data() as webpush.PushSubscription, JSON.stringify({ title: "", body }));
        sent++;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) { await d.ref.delete(); expired++; }
        else failed++;
      }
    }));
    return Response.json({ status: failed ? "partial" : "sent", sent, failed, expired });
  } catch {
    return Response.json({ status: "failed" }, { status: 500 });
  }
}
