"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global { interface Window { __sadaqaInstallPrompt?: InstallEvent } }
const dismissedKey = "sadaqa-install-dismissed-until";

export default function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [copied, setCopied] = useState(false);
  const [inApp, setInApp] = useState(false);
  const [mobileOS, setMobileOS] = useState<"ios" | "other">("other");

  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const onInstalled = () => setVisible(false);
    window.addEventListener("appinstalled", onInstalled);
    if (standalone) return () => window.removeEventListener("appinstalled", onInstalled);

    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!mobile) return () => window.removeEventListener("appinstalled", onInstalled);
    const until = Number(localStorage.getItem(dismissedKey) || 0);
    if (until > Date.now()) return () => window.removeEventListener("appinstalled", onInstalled);

    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setMobileOS(ios ? "ios" : "other");
    setInApp(/WhatsApp|FBAN|FBAV|Instagram/i.test(navigator.userAgent));
    const savedEvent = window.__sadaqaInstallPrompt;
    if (savedEvent) {
      setDeferred(savedEvent);
      setVisible(true);
    } else if (ios) setVisible(true);

    const onBeforeInstall = () => {
      const event = window.__sadaqaInstallPrompt;
      if (event) { setDeferred(event); setVisible(true); }
    };
    window.addEventListener("sadaqa:beforeinstallprompt", onBeforeInstall);
    const timer = !ios && !savedEvent ? window.setTimeout(() => setVisible(true), 3000) : undefined;
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("sadaqa:beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(dismissedKey, String(Date.now() + 3 * 24 * 60 * 60 * 1000));
    setVisible(false);
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === "accepted") setVisible(false);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch { setCopied(false); }
  }

  if (!visible) return null;
  return <div className="install-backdrop" role="presentation">
    <section className="install-sheet" role="dialog" aria-modal="true" aria-labelledby="install-title" dir="rtl">
      <h2 id="install-title">ثبّت تطبيق صدقة جارية</h2>
      {inApp && !deferred ? <>
        <p>افتح الرابط في Chrome أو Safari لتثبيت التطبيق.</p>
        <button className="share install-primary" onClick={() => void copyLink()}>{copied ? "تم نسخ الرابط" : "نسخ الرابط"}</button>
      </> : mobileOS === "ios" ? <p>اضغط زر المشاركة، ثم اختر «إضافة إلى الشاشة الرئيسية».</p> : deferred ?
        <button className="share install-primary" onClick={() => void install()}>تثبيت التطبيق</button> :
        <p>من قائمة المتصفح ⋮ اختر «إضافة إلى الشاشة الرئيسية».</p>}
      <button className="install-later" onClick={dismiss}>لاحقًا</button>
    </section>
  </div>;
}
