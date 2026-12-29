"use client";

import { useEffect, useState } from "react";
import type { AzkarItem } from "./azkar-data";
import { cairoDayKey, readAzkarCounts } from "./azkar-progress";

export default function AzkarCounters({ items, scope, groups = [], sourceNote }: { items: AzkarItem[]; scope: string; groups?: { title: string; start: number }[]; sourceNote?: string }) {
  const [day, setDay] = useState("");
  const [counts, setCounts] = useState<number[]>(items.map(() => 0));

  useEffect(() => {
    const refresh = () => {
      const today = cairoDayKey();
      setDay(today);
      setCounts(readAzkarCounts(scope, items, today));
    };
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(timer);
  }, [items, scope]);

  function increment(index: number) {
    if (!day) return;
    const next = counts.map((count, i) => i === index ? Math.min(items[i].repetitions, count + 1) : count);
    setCounts(next);
    try { localStorage.setItem(`azkar:${scope}:${day}`, JSON.stringify(next)); } catch {}
  }

  function reset() {
    const empty = items.map(() => 0);
    setCounts(empty);
    try { localStorage.removeItem(`azkar:${scope}:${day}`); } catch {}
  }

  const completed = items.reduce((total, item, index) => total + (counts[index] >= item.repetitions ? 1 : 0), 0);
  return <div className="azkar-list">
    <p className="azkar-progress" aria-live="polite">اكتمل {completed} من {items.length}</p>
    {items.map((item, index) => <div key={item.id}>
      {groups.find((group) => group.start === index) && <h2 className="azkar-group-title">{groups.find((group) => group.start === index)?.title}</h2>}
      <article className="azkar-card">
        <p className="azkar-text" dir="rtl">{item.text}</p>
        <p className="azkar-source"><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.source}</a> · {item.reference} · {sourceNote ?? `التكرار: ${item.repetitions}`}</p>
        <button className="share azkar-count" onClick={() => increment(index)} disabled={counts[index] >= item.repetitions}>
          {counts[index] >= item.repetitions ? "اكتمل العدد" : "اضغط للعد"} · {counts[index]} / {item.repetitions}
        </button>
      </article>
    </div>)}
    <button onClick={reset}>إعادة العداد</button>
  </div>;
}
