"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import AdminLoginForm from "./AdminLoginForm";
import AdminCustomDuas from "./AdminCustomDuas";

type Post = { id: string; collection: "duas" | "memories"; text: string; name?: string; approved?: unknown; status?: string };

export default function AdminDashboardClient({ adminUid }: { adminUid: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [visits, setVisits] = useState({ today: 0, total: 0 });
  const [todayKey, setTodayKey] = useState("");

  useEffect(() => {
    if (!auth) { setChecked(true); return; }
    return onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) { setUser(null); setChecked(true); return; }
      if (!adminUid || nextUser.uid !== adminUid) {
        setMessage("هذا الحساب غير مخوّل لدخول لوحة الإدارة.");
        await signOut(auth);
        setUser(null); setChecked(true); return;
      }
      setUser(nextUser); setChecked(true); setMessage("");
    });
  }, [adminUid]);

  useEffect(() => {
    if (!user || !db) return;
    const unsubs = (["duas", "memories"] as const).map((name) => onSnapshot(collection(db, name), (snapshot) => {
      setPosts((current) => [
        ...current.filter((post) => post.collection !== name),
        ...snapshot.docs.map((item) => ({ id: item.id, collection: name, ...item.data() }) as Post),
      ]);
    }, () => setMessage("تعذر تحميل المشاركات. تحقق من صلاحيات Firestore.")));
    return () => unsubs.forEach((unsubscribe) => unsubscribe());
  }, [user]);

  useEffect(() => {
    if (!user || !db) return;
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const key = `${values.year}-${values.month}-${values.day}`;
    setTodayKey(key);
    const a = onSnapshot(doc(db, "visits", "total"), (snapshot) => setVisits((value) => ({ ...value, total: Number(snapshot.data()?.count ?? 0) })));
    const b = onSnapshot(doc(db, "visits", key), (snapshot) => setVisits((value) => ({ ...value, today: Number(snapshot.data()?.count ?? 0) })));
    return () => { a(); b(); };
  }, [user]);

  async function remove(post: Post) {
    if (!db || !window.confirm("هل تريد حذف هذه المشاركة؟")) return;
    setBusy(`${post.collection}/${post.id}`); setMessage("");
    try { await deleteDoc(doc(db, post.collection, post.id)); setMessage("تم حذف المشاركة."); }
    catch { setMessage("تعذر حذف المشاركة. تحقق من صلاحيات المدير."); }
    finally { setBusy(null); }
  }

  async function approve(post: Post) {
    if (!db || typeof post.approved !== "boolean") return;
    setBusy(`${post.collection}/${post.id}`); setMessage("");
    try { await updateDoc(doc(db, post.collection, post.id), { approved: true }); setMessage("تم اعتماد المشاركة."); }
    catch { setMessage("تعذر اعتماد المشاركة. تحقق من صلاحيات المدير."); }
    finally { setBusy(null); }
  }

  async function logout() { if (auth) await signOut(auth); }
  if (!checked) return <main className="admin-shell"><p>جارٍ التحقق من تسجيل الدخول...</p></main>;
  if (!user) return <><p className="admin-entry">{message}</p><AdminLoginForm adminUid={adminUid} /></>;
  return <main className="admin-shell">
    <header className="admin-header"><h1 className="page-title">لوحة الأدمن</h1><button onClick={() => void logout()}>تسجيل الخروج</button></header>
    <p className="admin-status" role="status">{message}</p>
    <section className="admin-card visit-summary"><h2>الزيارات</h2><p>زيارات اليوم ({todayKey}): <strong>{visits.today}</strong></p><p>الإجمالي: <strong>{visits.total}</strong></p></section>
    {(["duas", "memories"] as const).map((name) => {
      const rows = posts.filter((post) => post.collection === name);
      return <section className="admin-section" key={name}><h2>{name === "duas" ? "الأدعية" : "الذكريات"}</h2>
        {rows.length === 0 && <p>لا توجد مشاركات.</p>}
        {rows.map((post) => <article className="admin-item" key={post.id}><p>{post.text}</p><small>{post.name || "فاعل خير"}</small>
          <div className="admin-actions">
            {typeof post.approved === "boolean" && !post.approved && <button className="share" disabled={busy === `${name}/${post.id}`} onClick={() => void approve(post)}>اعتماد</button>}
            <button disabled={busy === `${name}/${post.id}`} onClick={() => void remove(post)}>حذف</button>
          </div>
        </article>)}
      </section>;
    })}
    <AdminCustomDuas />
  </main>;
}
