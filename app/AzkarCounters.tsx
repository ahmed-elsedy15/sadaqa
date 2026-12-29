"use client";

import { useEffect, useState } from "react";
import type { content } from "./content";

type AzkarItem = (typeof content.azkar.morning)[number];

function localDayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function AzkarCounters({ items, labels, scope }: { items: AzkarItem[]; labels: typeof content.azkar; scope: string }) {
  const [day, setDay] = useState("");
  const [counts, setCounts] = useState<number[]>(items.map(() => 0));

  useEffect(() => {
    const refresh = () => {
      const today = localDayKey();
      setDay(today);
      try {
        const stored = JSON.parse(localStorage.getItem(`azkar:${scope}:${today}`) || "[]") as number[];
        setCounts(items.map((item, index) => Math.min(item.repetitions, stored[index] || 0)));
      } catch {
        setCounts(items.map(() => 0));
      }
    };
    refresh();
    const now = new Date();
    const untilMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime() + 50;
    const timer = window.setTimeout(refresh, untilMidnight);
    return () => window.clearTimeout(timer);
  }, [items, day, scope]);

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

  return (
    <div className="azkar-list">
      {items.map((item, index) => (
        <article className="azkar-card" key={item.id}>
          <p className="azkar-text">{item.text}</p>
          <a className="azkar-source" href={item.sourceUrl} target="_blank" rel="noreferrer">{item.source}</a>
          <button className="share azkar-count" onClick={() => increment(index)} disabled={counts[index] >= item.repetitions}>
            {counts[index] >= item.repetitions ? labels.complete : labels.tap} · {counts[index]} / {item.repetitions}
          </button>
        </article>
      ))}
      <button onClick={reset}>{labels.reset}</button>
    </div>
  );
}
