"use client";
import { useEffect, useState } from "react";
import {
  defaultNotificationPreferences,
  disabledNotificationPreferences,
  readNotificationPreferences,
  saveNotificationPreferences,
  type NotificationPreferenceKey,
  type NotificationPreferences,
} from "./notification-preferences";

function permissionHelp() {
  return "إذن الإشعارات مرفوض. اسمح بالإشعارات من إعدادات الموقع في المتصفح، ثم أعد المحاولة.";
}

export default function Reminder() {
  const [on, setOn] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferences>(disabledNotificationPreferences);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const messageIsError = /^(تعذر|لم يتم|هذا المتصفح|إذن)/.test(msg);

  useEffect(() => {
    let mounted = true;
    if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) return;
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      const subscription = await reg.pushManager.getSubscription();
      const enabled = Notification.permission === "granted" && !!subscription;
      if (mounted) {
        setOn(enabled);
        setPreferences(enabled ? readNotificationPreferences() : disabledNotificationPreferences);
      }
    }).catch(() => {
      if (mounted) { setOn(false); setPreferences(disabledNotificationPreferences); }
    });
    return () => { mounted = false; };
  }, []);

  async function sendSubscription(subscription: PushSubscription, updates: Partial<NotificationPreferences>) {
    return fetch("/api/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subscription: subscription.toJSON(), ...updates }),
    });
  }

  async function removeSubscription(subscription: PushSubscription) {
    const response = await fetch("/api/subscribe", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
    });
    if (!response.ok) throw new Error("unsubscribe-failed");
    await subscription.unsubscribe();
  }

  async function requestPermission() {
    if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) {
      setMsg("هذا المتصفح لا يدعم الإشعارات.");
      return false;
    }
    if (Notification.permission === "denied") {
      setMsg(permissionHelp());
      return false;
    }
    const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission !== "granted") {
      setMsg(permissionHelp());
      return false;
    }
    return true;
  }

  async function enable(next: NotificationPreferences, updates: Partial<NotificationPreferences> = next) {
    setBusy(true); setMsg("");
    try {
      if (!await requestPermission()) return;
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      });
      const response = await sendSubscription(subscription, updates);
      if (!response.ok) throw new Error("subscribe-failed");
      saveNotificationPreferences(next);
      setPreferences(next); setOn(true); setMsg("تم تفعيل التذكيرات التي اخترتها.");
    } catch { setMsg("تعذر تفعيل التذكيرات. تحقق من الاتصال وحاول مرة أخرى."); }
    finally { setBusy(false); }
  }

  async function updatePreference(key: NotificationPreferenceKey, value: boolean) {
    const next = { ...preferences, [key]: value };
    if (!value && !Object.values(next).some(Boolean)) {
      await turnOff();
      return;
    }
    if (value && !on) {
      await enable(next, { [key]: value });
      return;
    }

    setBusy(true); setMsg("");
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      if (Notification.permission !== "granted" || !subscription) {
        setOn(false);
        setPreferences(next);
        saveNotificationPreferences(next);
        if (value) await enable(next);
        return;
      }
      const response = await sendSubscription(subscription, { [key]: value });
      if (!response.ok) throw new Error("preferences-failed");
      saveNotificationPreferences(next);
      setPreferences(next); setOn(true); setMsg("تم حفظ إعدادات التذكير.");
    } catch { setMsg("تعذر حفظ إعدادات التذكير."); }
    finally { setBusy(false); }
  }

  async function turnOff() {
    setBusy(true); setMsg("");
    try {
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const reg = await navigator.serviceWorker.ready;
        const subscription = await reg.pushManager.getSubscription();
        if (subscription) await removeSubscription(subscription);
      }
      saveNotificationPreferences(disabledNotificationPreferences);
      setPreferences(disabledNotificationPreferences); setOn(false); setMsg("تم إيقاف جميع التذكيرات.");
    } catch { setMsg("تعذر إيقاف التذكيرات. حاول مرة أخرى."); }
    finally { setBusy(false); }
  }

  return <section className="reminder-card">
    <div className="reminder-heading">
      <span className="reminder-icon" aria-hidden="true">🔔</span>
      <div><h2>تذكيرات تصلك باختيارك</h2><p className="reminder-intro">فعّلها على هذا الجهاز، ويمكنك إيقافها في أي وقت.</p></div>
    </div>
    <p className={on ? "notification-badge is-on" : "notification-badge is-off"} role="status" aria-live="polite">{on ? "🔔 الإشعارات مفعّلة" : "🔕 الإشعارات غير مفعّلة"}</p>
    <div className="notification-options">
      <p className="notification-options-title">اختَر التذكيرات التي تريد استقبالها</p>
      <label className="notification-switch"><span>تذكير يومي (مرتين يوميًا)</span><input type="checkbox" role="switch" checked={on && preferences.daily} disabled={busy} onChange={(event) => void updatePreference("daily", event.target.checked)} /></label>
      <label className="notification-switch"><span>دعاء يوم الجمعة</span><input type="checkbox" role="switch" checked={on && preferences.friday} disabled={busy} onChange={(event) => void updatePreference("friday", event.target.checked)} /></label>
    </div>
    <button className={on ? "reminder-disable" : "share reminder-button"} disabled={busy} onClick={() => void (on ? turnOff() : enable(defaultNotificationPreferences))}>
      {busy ? "جارٍ تحديث الإشعارات..." : on ? "إيقاف جميع التذكيرات" : "تفعيل التذكيرات"}
    </button>
    {msg && <p className={messageIsError ? "notification-message is-error" : "notification-message is-success"} role="status" aria-live="polite">{msg}</p>}
  </section>;
}
