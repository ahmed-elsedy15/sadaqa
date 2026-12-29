"use client";
import { useState } from "react";

export default function Share() {
  const [msg, setMsg] = useState("شارك الموقع");
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setMsg("تم نسخ الرابط"); }
    } catch {}
  };
  return <button className="share" onClick={share}>{msg}</button>;
}
