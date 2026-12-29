"use client";
import { useEffect } from "react";
import { doc, increment, writeBatch } from "firebase/firestore";
import { db } from "../lib/firebase";

function cairoDateKey() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export default function VisitTracker() {
  useEffect(() => {
    if (!db) return;
    const key = `sadaqa-visit:${cairoDateKey()}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "pending");
    } catch { return; }
    const batch = writeBatch(db);
    batch.set(doc(db, "visits", "total"), { count: increment(1) }, { merge: true });
    batch.set(doc(db, "visits", key.slice("sadaqa-visit:".length)), { count: increment(1) }, { merge: true });
    void batch.commit().then(() => {
      try { localStorage.setItem(key, "1"); } catch { /* already counted */ }
    }).catch(() => {
      try { if (localStorage.getItem(key) === "pending") localStorage.removeItem(key); } catch { /* storage unavailable */ }
    });
  }, []);
  return null;
}
