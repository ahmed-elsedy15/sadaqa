import webpush from "web-push";
import { adminDb, subs } from "../../../lib/admin";
import { person } from "../../config";
import { defaultFridayDuas, formatFridayDua } from "../../friday-notification";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });

  try {
    const azkarType = new URL(req.url).searchParams.get("azkar");
    if (azkarType && azkarType !== "morning" && azkarType !== "evening") return new Response(null, { status: 400 });
    const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Africa/Cairo" }).format(new Date());
    const cairoHour = Number(new Intl.DateTimeFormat("en-US", { hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Cairo" }).format(new Date()));
    const morningRun = cairoHour < 12;
    const dailyBody = `لا تنسوا ${person.name} من دعائكم`;
    let fridayBody = "";
    if (!azkarType && weekday === "Friday" && morningRun) {
      const savedDuas = await adminDb().collection("fridayDuas").get();
      const customDuas = savedDuas.docs
        .map((dua) => dua.data().text)
        .filter((text): text is string => typeof text === "string" && !!text.trim());
      const choices = customDuas.length ? customDuas : defaultFridayDuas;
      fridayBody = formatFridayDua(choices[Math.floor(Math.random() * choices.length)]);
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
      const notifications: { body: string; title?: string; url?: string }[] = azkarType === "morning"
        ? saved.morningAzkar === true ? [{ title: "أذكار الصباح", body: "حان وقت أذكار الصباح", url: "/azkar/morning" }] : []
        : azkarType === "evening"
          ? saved.eveningAzkar === true ? [{ title: "أذكار المساء", body: "حان وقت أذكار المساء", url: "/azkar/evening" }] : []
          : weekday === "Friday"
            ? morningRun
              ? [...(daily ? [{ body: dailyBody }] : []), ...(friday ? [{ body: fridayBody }] : [])]
              : daily ? [{ body: dailyBody }] : []
            : daily ? [{ body: dailyBody }] : [];
      for (const notification of notifications) {
        try {
          await webpush.sendNotification(d.data() as webpush.PushSubscription, JSON.stringify(notification));
          sent++;
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode;
          if (statusCode === 404 || statusCode === 410) { await d.ref.delete(); expired++; return; }
          failed++;
        }
      }
    }));
    return Response.json({ status: failed ? "partial" : "sent", sent, failed, expired });
  } catch {
    return Response.json({ status: "failed" }, { status: 500 });
  }
}
