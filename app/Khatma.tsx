"use client";
import { useEffect, useState } from "react";
import { doc, onSnapshot, runTransaction } from "firebase/firestore";
import { db } from "../lib/firebase";

type Part = { name: string; done: boolean };
type Data = { round: number; parts: Record<string, Part> };
const empty: Data = { round: 1, parts: {} };
const ar = (n: number) => n.toLocaleString("ar-EG");

export default function Khatma() {
  const [data, setData] = useState<Data>(empty);
  const [mine, setMine] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { setMine(JSON.parse(localStorage.getItem("mine") || "[]")); } catch {}
    if (!db) return;
    return onSnapshot(doc(db, "khatma", "current"),
      (s) => setData((s.data() as Data) ?? empty),
      () => setMsg("تعذر تحميل الختمة، حدّث الصفحة"));
  }, []);

  if (!db) return <section><h2>الختمة الجماعية</h2><p>أضف بيانات Firebase لتفعيل الختمة.</p></section>;

  const change = async (fn: (d: Data) => Data) => {
    setBusy(true);
    setMsg("");
    try {
      const ref = doc(db!, "khatma", "current");
      await runTransaction(db!, async (tx) => {
        const s = await tx.get(ref);
        tx.set(ref, fn((s.data() as Data) ?? empty));
      });
      return true;
    } catch {
      setMsg("لم يتم الحفظ، جرّب جزءًا آخر أو حاول مرة أخرى");
      return false;
    } finally { setBusy(false); }
  };

  const book = async (id: string) => {
    if (!name.trim()) return setMsg("اكتب اسمك الأول");
    const ok = await change((d) => {
      if (d.parts[id]) throw new Error("taken");
      return { ...d, parts: { ...d.parts, [id]: { name: name.trim().slice(0, 30), done: false } } };
    });
    if (ok) {
      const next = [...mine, `${data.round}-${id}`];
      setMine(next);
      try { localStorage.setItem("mine", JSON.stringify(next)); } catch {}
    }
  };

  const finish = (id: string) =>
    change((d) => ({ ...d, parts: { ...d.parts, [id]: { ...d.parts[id], done: true } } }));

  const done = Object.values(data.parts).filter((p) => p.done).length;

  return (
    <section>
      <h2>الختمة الجماعية</h2>
      <p>الختمة رقم {ar(data.round)}، تمت قراءة {ar(done)} من ٣٠ جزءًا</p>
      <progress max={30} value={done} />
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك" aria-label="اسمك" maxLength={30} />
      <p role="status">{msg}</p>
      <div className="parts">
        {Array.from({ length: 30 }, (_, i) => {
          const id = String(i + 1);
          const p = data.parts[id];
          const isMine = mine.includes(`${data.round}-${id}`);
          return (
            <button key={id} className={p?.done ? "done" : p ? "taken" : ""}
              disabled={busy || (!!p && (p.done || !isMine))}
              onClick={() => (p ? finish(id) : book(id))}>
              <b>جزء {ar(i + 1)}</b>
              <small>{!p ? "احجز" : p.done ? `تم ✓ ${p.name}` : isMine ? "اضغط لما تخلص" : p.name}</small>
            </button>
          );
        })}
      </div>
      {done === 30 && (
        <button className="share" disabled={busy} onClick={() => change((d) => ({ round: d.round + 1, parts: {} }))}>
          ابدأ ختمة جديدة
        </button>
      )}
    </section>
  );
}
