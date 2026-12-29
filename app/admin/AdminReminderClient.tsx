"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { auth, db } from "../../lib/firebase";
type Dua = { id: string; text: string; status: string };
type Settings = { enabled: boolean; time: string; title: string; body: string; duaId: string };
type Log = { id: string; status: string; scheduledFor?: string; sent?: number; failed?: number; startedAt?: { toDate: () => Date } };
const defaults: Settings = { enabled: false, time: "10:00", title: "تذكير يوم الجمعة 🤍", body: "", duaId: "" };
export default function AdminReminderClient({ adminUid }: { adminUid: string }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(defaults);
  const [duas, setDuas] = useState<Dua[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (user) => { if (!user || !adminUid || user.uid !== adminUid) router.replace("/admin/login"); else setReady(true); });
  }, [adminUid, router]);
  useEffect(() => {
    if (!ready || !db) return;
    const a = onSnapshot(doc(db, "adminSettings", "weeklyReminder"), (snap) => { if (snap.exists()) setSettings((s) => ({ ...s, ...snap.data() } as Settings)); });
    const b = onSnapshot(query(collection(db, "duas"), where("status", "==", "approved")), (snap) => setDuas(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Dua)));
    const c = onSnapshot(query(collection(db, "notificationLogs"), orderBy("startedAt", "desc"), limit(5)), (snap) => setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Log)));
    return () => { a(); b(); c(); };
  }, [ready]);
  async function save() {
    if (!db) return setMessage("قاعدة البيانات غير متاحة.");
    if (!settings.title.trim() || (!settings.body.trim() && !settings.duaId)) return setMessage("أدخل عنوانًا ونصًا أو اختر دعاءً منشورًا.");
    setBusy(true); setMessage("");
    try { await setDoc(doc(db, "adminSettings", "weeklyReminder"), { ...settings, dayOfWeek: 5, timeZone: "Africa/Cairo", updatedAt: serverTimestamp() }); setMessage("تم حفظ إعدادات تذكير الجمعة."); }
    catch { setMessage("تعذر الحفظ. تحقق من صلاحية المدير."); }
    finally { setBusy(false); }
  }
  async function test() {
    if (!auth?.currentUser) return setMessage("سجّل دخول المدير أولًا.");
    if (!settings.title.trim() || (!settings.body.trim() && !settings.duaId)) return setMessage("أدخل محتوى الإشعار أولًا.");
    setBusy(true); setMessage("");
    try {
      const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") throw new Error("permission");
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      if (!subscription) throw new Error("subscription");
      const token = await auth.currentUser.getIdToken();
      const selected = duas.find((d) => d.id === settings.duaId);
      const response = await fetch("/api/remind/test", { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ subscription: subscription.toJSON(), title: settings.title, body: selected?.text || settings.body }) });
      if (!response.ok) throw new Error("send");
      setMessage("تم إرسال الإشعار التجريبي إلى هذا الجهاز.");
    } catch { setMessage("تعذر إرسال الاختبار. فعّل التذكيرات على هذا الجهاز أولًا وتحقق من إعدادات Push."); }
    finally { setBusy(false); }
  }
  async function logout() { if (auth) { await signOut(auth); router.replace("/admin/login"); } }
  const previewText = duas.find((d) => d.id === settings.duaId)?.text || settings.body;
  if (!ready) return <main className="admin-shell"><p>جارٍ التحقق من صلاحية المدير...</p></main>;
  return <main className="admin-shell"><header className="admin-header"><h1 className="page-title">التذكير الأسبوعي</h1><button onClick={logout}>تسجيل الخروج</button></header>
    <p className="admin-status" role="status">الحالة: {settings.enabled ? "نشط" : "متوقف"}. التوقيت حسب Africa/Cairo. {message}</p>
    <section className="admin-card admin-form">
      <label>تفعيل التذكير<select value={settings.enabled ? "on" : "off"} onChange={(e) => setSettings({ ...settings, enabled: e.target.value === "on" })}><option value="off">متوقف</option><option value="on">نشط</option></select></label>
      <label>اليوم<input value="الجمعة" readOnly /></label>
      <label>وقت الإرسال في القاهرة<input type="time" value={settings.time} onChange={(e) => setSettings({ ...settings, time: e.target.value })} /></label>
      <label>عنوان الإشعار<input maxLength={100} value={settings.title} onChange={(e) => setSettings({ ...settings, title: e.target.value, duaId: "" })} /></label>
      <label>اختيار دعاء منشور<select value={settings.duaId} onChange={(e) => setSettings({ ...settings, duaId: e.target.value })}><option value="">دعاء مكتوب يدويًا</option>{duas.map((d) => <option key={d.id} value={d.id}>{d.text.slice(0, 70)}</option>)}</select></label>
      <label>نص الإشعار<textarea rows={4} maxLength={500} value={settings.body} onChange={(e) => setSettings({ ...settings, body: e.target.value, duaId: "" })} /></label>
      <h2>معاينة الإشعار</h2><article className="admin-item"><strong>{settings.title || "العنوان"}</strong><p>{previewText || "اختر دعاءً أو اكتب نص الإشعار."}</p></article>
      <div className="admin-actions"><button className="share" disabled={busy} onClick={() => void save()}>حفظ الإعدادات</button><button disabled={busy} onClick={() => void test()}>إرسال إشعار تجريبي لهذا الجهاز</button></div>
    </section>
    <section className="admin-section"><h2>سجل الإرسال</h2>{logs.length ? logs.map((log) => <article className="admin-item" key={log.id}><strong>{log.status === "sent" ? "تم الإرسال" : log.status === "sending" ? "جارٍ الإرسال" : log.status === "partial" ? "إرسال جزئي" : "فشل الإرسال"}</strong><small>الجمعة {log.scheduledFor} · {log.startedAt?.toDate().toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}</small><small>وصل: {log.sent ?? 0} · تعذر: {log.failed ?? 0}</small></article>) : <p className="muted">لا توجد سجلات إرسال بعد.</p>}</section>
  </main>;
}
