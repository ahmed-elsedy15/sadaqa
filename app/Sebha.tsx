"use client";
import { useEffect, useState } from "react";
import { useSharedCount } from "./useSharedCount";

const azkar = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله", "اللهم صلِّ على محمد"];

export default function Sebha() {
  const { shared, add } = useSharedCount();
  const [zikr, setZikr] = useState(0);
  const [count, setCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setTotal(Number(localStorage.getItem("total")) || 0); } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem("total", String(total)); } catch {}
  }, [total, ready]);

  const tap = () => {
    navigator.vibrate?.((count + 1) % 33 === 0 ? [80, 60, 80] : 25);
    setCount(count + 1);
    setTotal(total + 1);
    add();
  };
  const lit = count === 0 ? 0 : ((count - 1) % 33) + 1;

  return (
    <section>
      <h2>السبحة</h2>
      <div className="chips">
        {azkar.map((z, i) => (
          <button key={z} aria-pressed={i === zikr} onClick={() => { setZikr(i); setCount(0); }}>{z}</button>
        ))}
      </div>
      <div className="ring">
        {Array.from({ length: 33 }, (_, i) => (
          <i key={i} className={i < lit ? "on" : ""} style={{ "--a": `${(i * 360) / 33}deg` } as React.CSSProperties} />
        ))}
        <button className="tap" onClick={tap}>
          <span>{azkar[zikr]}</span>
          <strong>{count.toLocaleString("ar-EG")}</strong>
          <small>اضغط للتسبيح</small>
        </button>
      </div>
      {shared !== null && <p>تسبيح كل الزوار: {shared.toLocaleString("ar-EG")}</p>}
      <p>مجموع تسبيحك على هذا الجهاز: {total.toLocaleString("ar-EG")}</p>
      <button className="link" onClick={() => setCount(0)}>تصفير العداد</button>
    </section>
  );
}
