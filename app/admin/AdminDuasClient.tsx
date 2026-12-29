"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { auth, db } from "../../lib/firebase";
import { content } from "../content";

type Dua = { id: string; name: string; text: string; status?: "pending" | "approved" | "unpublished" | "rejected"; createdAt?: Timestamp };

export default function AdminDuasClient({ adminUid }: { adminUid: string }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [duas, setDuas] = useState<Dua[]>([]);
  const [message, setMessage] = useState("");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftText, setDraftText] = useState("");
  const [draftStatus, setDraftStatus] = useState<"approved" | "unpublished">("unpublished");

  useEffect(() => {
    if (!auth) {
      setMessage(content.wall.databaseUnavailable);
      setLoading(false);
      return;
    }
    return onAuthStateChanged(auth, (user: User | null) => {
      if (!adminUid) {
        setMessage(content.admin.notConfigured);
        setLoading(false);
        void signOut(auth);
        router.replace("/admin/login");
      } else if (!user) {
        router.replace("/admin/login");
      } else if (user.uid !== adminUid) {
        setMessage(content.admin.denied);
        setLoading(false);
        void signOut(auth);
        router.replace("/admin/login");
      } else {
        setAuthorized(true);
        setLoading(false);
      }
    });
  }, [adminUid, router]);

  useEffect(() => {
    if (!authorized || !db) return;
    return onSnapshot(query(collection(db, "duas"), orderBy("createdAt", "desc")),
      (snapshot) => {
        setDuas(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Dua));
        setMessage("");
      },
      () => setMessage(content.admin.loadError));
  }, [authorized]);

  const pending = useMemo(() => duas.filter((dua) => dua.status === "pending" || !dua.status), [duas]);
  const approved = useMemo(() => duas.filter((dua) => dua.status === "approved"), [duas]);
  const unpublished = useMemo(() => duas.filter((dua) => dua.status !== "approved" && dua.status !== "pending" && !!dua.status), [duas]);

  async function changeStatus(dua: Dua, status: "approved" | "rejected" | "unpublished") {
    if (!db || busyIds.includes(dua.id)) return;
    setBusyIds((ids) => [...ids, dua.id]);
    setMessage("");
    try {
      await updateDoc(doc(db, "duas", dua.id), { status });
      setMessage(status === "approved" ? content.admin.approved : status === "rejected" ? content.admin.rejected : "تم إلغاء نشر الدعاء.");
    } catch {
      setMessage(content.admin.actionError);
    } finally {
      setBusyIds((ids) => ids.filter((id) => id !== dua.id));
    }
  }

  async function remove(dua: Dua) {
    if (!db || busyIds.includes(dua.id) || !window.confirm(content.admin.confirmDelete)) return;
    setBusyIds((ids) => [...ids, dua.id]);
    setMessage("");
    try {
      await deleteDoc(doc(db, "duas", dua.id));
      setMessage(content.admin.deleted);
    } catch {
      setMessage(content.admin.actionError);
    } finally {
      setBusyIds((ids) => ids.filter((id) => id !== dua.id));
    }
  }

  async function queueLegacy(dua: Dua) {
    if (!db || busyIds.includes(dua.id)) return;
    setBusyIds((ids) => [...ids, dua.id]);
    setMessage("");
    try {
      await updateDoc(doc(db, "duas", dua.id), { status: "pending" });
      setMessage(content.admin.legacyQueued);
    } catch {
      setMessage(content.admin.actionError);
    } finally {
      setBusyIds((ids) => ids.filter((id) => id !== dua.id));
    }
  }

  function startEdit(dua?: Dua) {
    setEditing(dua?.id ?? "new");
    setDraftName(dua?.name ?? "فاعل خير");
    setDraftText(dua?.text ?? "");
    setDraftStatus(dua?.status === "approved" ? "approved" : "unpublished");
  }

  async function saveDua(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !draftText.trim() || draftText.trim().length > 500) return;
    setMessage("");
    try {
      const value = { name: draftName.trim().slice(0, 30) || "فاعل خير", text: draftText.trim(), status: draftStatus };
      if (editing === "new") await addDoc(collection(db, "duas"), { ...value, createdAt: serverTimestamp() });
      else if (editing) await updateDoc(doc(db, "duas", editing), value);
      setEditing(null); setDraftText(""); setMessage("تم حفظ الدعاء.");
    } catch { setMessage(content.admin.actionError); }
  }

  async function logout() {
    if (!auth) return;
    await signOut(auth);
    router.replace("/admin/login");
  }

  function renderDua(dua: Dua, actions: "review" | "delete") {
    const time = dua.createdAt?.toDate().toLocaleString("ar");
    const busy = busyIds.includes(dua.id);
    return (
      <article className="admin-item" key={dua.id}>
        <p>{dua.text}</p>
        <small>{dua.name || content.wall.defaultName}</small>
        <small>{content.admin.sentAt}: {time || content.admin.noDate}</small>
        <div className="admin-actions">
          {actions === "review" && !dua.status && <button className="share" disabled={busy} onClick={() => queueLegacy(dua)}>{content.admin.queueLegacy}</button>}
          {actions === "review" && dua.status === "pending" && <>
            <button className="share" disabled={busy} onClick={() => changeStatus(dua, "approved")}>{content.admin.approve}</button>
            <button disabled={busy} onClick={() => changeStatus(dua, "rejected")}>{content.admin.reject}</button>
          </>}
          <button disabled={busy} onClick={() => startEdit(dua)}>تعديل</button>
          <button disabled={busy} onClick={() => changeStatus(dua, dua.status === "approved" ? "unpublished" : "approved")}>{dua.status === "approved" ? "إلغاء النشر" : "نشر"}</button>
          <button disabled={busy} onClick={() => remove(dua)}>{content.admin.delete}</button>
        </div>
      </article>
    );
  }

  if (!authorized) return <main className="admin-shell"><p role="status">{message || (loading ? content.admin.loading : content.admin.denied)}</p></main>;

  return (
    <main className="admin-shell admin-dashboard">
      <header className="admin-header"><h1 className="page-title">{content.admin.panelTitle}</h1><button onClick={logout}>{content.admin.logout}</button></header>
      <p className="admin-count">{content.admin.pending}: {pending.length}</p>
      <button className="share" onClick={() => startEdit()}>إضافة دعاء</button>
      {editing && <form className="admin-card admin-form" onSubmit={saveDua}>
        <h2>{editing === "new" ? "دعاء جديد" : "تعديل الدعاء"}</h2>
        <label>الاسم<input maxLength={30} value={draftName} onChange={(e) => setDraftName(e.target.value)} /></label>
        <label>نص الدعاء<textarea required maxLength={500} rows={5} value={draftText} onChange={(e) => setDraftText(e.target.value)} /></label>
        <label>حالة النشر<select value={draftStatus} onChange={(e) => setDraftStatus(e.target.value as "approved" | "unpublished")}><option value="approved">منشور</option><option value="unpublished">غير منشور</option></select></label>
        <div className="admin-actions"><button className="share" disabled={!draftText.trim()}>حفظ</button><button type="button" onClick={() => setEditing(null)}>إلغاء</button></div>
      </form>}
      <p className="admin-status" role="status">{loading ? content.admin.loading : message}</p>
      <section className="admin-section"><h2>{content.admin.pending}</h2>{pending.length ? pending.map((dua) => renderDua(dua, "review")) : <p>{content.admin.emptyPending}</p>}</section>
      <section className="admin-section"><h2>{content.admin.published}</h2>{approved.length ? approved.map((dua) => renderDua(dua, "delete")) : <p>{content.admin.emptyPublished}</p>}</section>
      <section className="admin-section"><h2>غير منشورة</h2>{unpublished.length ? unpublished.map((dua) => renderDua(dua, "delete")) : <p>لا توجد أدعية غير منشورة.</p>}</section>
    </main>
  );
}
