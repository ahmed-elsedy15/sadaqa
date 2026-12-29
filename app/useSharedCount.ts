"use client";
import { useEffect, useRef, useState } from "react";
import { doc, increment, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

export function useSharedCount() {
  const [shared, setShared] = useState<number | null>(null);
  const pending = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // بنجمع الضغطات ونبعتها مرة واحدة عشان نوفر في الباقة المجانية
  const flush = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (!db || !pending.current) return;
    const n = Math.min(pending.current, 100);
    pending.current -= n;
    setDoc(doc(db, "stats", "sebha"), { total: increment(n) }, { merge: true }).catch(console.error);
    if (pending.current) timer.current = setTimeout(flush, 1500);
  };

  useEffect(() => {
    if (!db) return;
    const stop = onSnapshot(doc(db, "stats", "sebha"), (s) => setShared(s.data()?.total ?? 0), console.error);
    window.addEventListener("pagehide", flush);
    return () => { flush(); stop(); window.removeEventListener("pagehide", flush); };
  }, []);

  const add = () => {
    pending.current++;
    timer.current ??= setTimeout(flush, 1500);
  };
  return { shared, add };
}
