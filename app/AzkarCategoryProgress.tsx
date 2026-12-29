"use client";

import { useEffect, useState } from "react";
import type { AzkarItem } from "./azkar-data";
import { cairoDayKey, readAzkarCounts } from "./azkar-progress";

export default function AzkarCategoryProgress({ items, scope }: { items: AzkarItem[]; scope: string }) {
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    const refresh = () => {
      const counts = readAzkarCounts(scope, items, cairoDayKey());
      setCompleted(items.reduce((total, item, index) => total + (counts[index] >= item.repetitions ? 1 : 0), 0));
    };
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(timer);
  }, [items, scope]);

  const progress = items.length ? Math.round((completed / items.length) * 100) : 0;
  return <span className="azkar-progress-summary">
    <span>اكتمل {completed} من {items.length} اليوم</span>
    <span className="azkar-progress-track" role="progressbar" aria-label={`إنجاز الورد اليومي: ${progress}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
      <span style={{ width: `${progress}%` }} />
    </span>
  </span>;
}
