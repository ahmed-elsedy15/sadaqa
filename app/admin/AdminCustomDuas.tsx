"use client";
import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "../../lib/firebase";

type Dua = { id: string; text: string };
export default function AdminCustomDuas() {
  const [friday, setFriday] = useState<Dua[]>([]);
  const [featured, setFeatured] = useState<Dua[]>([]);
  const [fridayText, setFridayText] = useState("");
  const [featuredText, setFeaturedText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!db) return;
    const a = onSnapshot(query(collection(db, "fridayDuas"), orderBy("createdAt", "desc")), (s) => setFriday(s.docs.map((d) => ({ id: d.id, text: String(d.data().text ?? "") }))));
    const b = onSnapshot(query(collection(db, "adminDuas"), orderBy("createdAt", "desc")), (s) => setFeatured(s.docs.map((d) => ({ id: d.id, text: String(d.data().text ?? "") }))));
    return () => { a(); b(); };
  }, []);
  async function add(collectionName: "fridayDuas" | "adminDuas", text: string) {
    const value = text.trim();
    if (!db || value.length < 1 || value.length > 500) return;
    setBusy(true); setMessage("");
    try { await addDoc(collection(db, collectionName), { text: value, createdAt: serverTimestamp() }); if (collectionName === "fridayDuas") setFridayText(""); else setFeaturedText(""); setMessage("تمت إضافة الدعاء."); }
    catch { setMessage("تعذرت إضافة الدعاء. تحقق من صلاحية الأدمن."); }
    finally { setBusy(false); }
  }
  async function remove(collectionName: "fridayDuas" | "adminDuas", id: string) {
    if (!db) return;
    setBusy(true); setMessage("");
    try { await deleteDoc(doc(db, collectionName, id)); setMessage("تم حذف الدعاء."); }
    catch { setMessage("تعذر حذف الدعاء. تحقق من صلاحية الأدمن."); }
    finally { setBusy(false); }
  }
  function section(title: string, collectionName: "fridayDuas" | "adminDuas", value: string, setValue: (value: string) => void, rows: Dua[], hint?: string) {
    return <section className="admin-section"><h2>{title}</h2>{hint && <p className="muted">{hint}</p>}<form className="admin-form" onSubmit={(event) => { event.preventDefault(); void add(collectionName, value); }}>
      <label>نص الدعاء<textarea value={value} maxLength={500} minLength={1} required rows={4} onChange={(event) => setValue(event.target.value)} /></label>
      <button className="share" disabled={busy || !value.trim()}>إضافة</button>
    </form>
    {rows.map((dua) => <article className="admin-item" key={dua.id}><p>{dua.text}</p><button disabled={busy} onClick={() => void remove(collectionName, dua.id)}>حذف</button></article>)}</section>;
  }
  return <div><p className="admin-status" role="status">{message}</p>{section("أدعية الجمعة", "fridayDuas", fridayText, setFridayText, friday, "يُختار دعاء عشوائي من هذه القائمة كل جمعة. إذا لم تُضف أدعية، يُختار دعاء افتراضي.")}{section("الأدعية المميزة", "adminDuas", featuredText, setFeaturedText, featured)}</div>;
}
