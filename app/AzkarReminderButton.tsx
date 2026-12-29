"use client";

import { useEffect, useState } from "react";
import {
  disabledNotificationPreferences,
  readNotificationPreferences,
  saveNotificationPreferences,
} from "./notification-preferences";

export default function AzkarReminderButton({ preference }: { preference: "morningAzkar" | "eveningAzkar" }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let mounted = true;
    if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) return;
    navigator.serviceWorker.register("/sw.js").then(async (registration) => {
      const subscription = await registration.pushManager.getSubscription();
      if (mounted) {
        const preferences = readNotificationPreferences();
        setEnabled(Notification.permission === "granted" && !!subscription && preferences[preference]);
      }
    }).catch(() => {
      if (mounted) setMessage("تعذر تجهيز الإشعارات على هذا الجهاز.");
    });
    return () => { mounted = false; };
  }, [preference]);

  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) {
        setMessage("هذا المتصفح لا يدعم الإشعارات.");
        return;
      }

      if (!enabled) {
        if (Notification.permission === "denied") {
          setMessage("إذن الإشعارات مرفوض. اسمح بالإشعارات من إعدادات الموقع في المتصفح، ثم أعد المحاولة.");
          return;
        }
        const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
        if (permission !== "granted") {
          setMessage("لم يتم منح إذن الإشعارات.");
          return;
        }
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      let subscription = await registration.pushManager.getSubscription();
      const next = {
        ...(subscription ? readNotificationPreferences() : disabledNotificationPreferences),
        [preference]: !enabled,
      };

      if (!subscription && !enabled) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        });
      }
      if (!subscription) {
        setMessage("تعذر العثور على اشتراك الإشعارات لإيقافه.");
        return;
      }

      if (!Object.values(next).some(Boolean)) {
        const response = await fetch("/api/subscribe", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        });
        if (!response.ok) throw new Error("unsubscribe-failed");
        await subscription.unsubscribe();
        saveNotificationPreferences(disabledNotificationPreferences);
        setEnabled(false);
        setMessage("تم إيقاف جميع التذكيرات.");
        return;
      }

      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON(), [preference]: !enabled }),
      });
      if (!response.ok) throw new Error("preferences-failed");
      saveNotificationPreferences(next);
      setEnabled(!enabled);
      setMessage(!enabled ? "تم تفعيل التذكير." : "تم إيقاف التذكير.");
    } catch {
      setMessage(enabled ? "تعذر تحديث التذكير." : "تعذر تفعيل التذكير. تحقق من الاتصال وحاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="azkar-reminder-control">
    <button
      type="button"
      className={enabled ? "azkar-reminder-button is-on" : "azkar-reminder-button"}
      aria-pressed={enabled}
      disabled={busy}
      onClick={() => void toggle()}
    >
      <span aria-hidden="true">{enabled ? "🔔" : "🔕"}</span>
      <span>ذكّرني</span>
      <span>{enabled ? "مفعّل" : "متوقف"}</span>
    </button>
    {message && <span className="azkar-reminder-message" role="status" aria-live="polite">{message}</span>}
  </div>;
}
