"use client";

import { FormEvent, useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "../../lib/firebase";
import { content } from "../content";

export default function AdminLoginForm({ adminUid }: { adminUid: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminUid) { setMessage(content.admin.notConfigured); return; }
    if (!auth) { setMessage(content.wall.databaseUnavailable); return; }
    setBusy(true);
    setMessage("");
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
      if (credential.user.uid !== adminUid) {
        await signOut(auth);
        setMessage(content.admin.denied);
        return;
      }
      router.replace("/admin");
    } catch (error) {
      const code = (error as { code?: string }).code;
      setMessage(code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password"
        ? content.admin.invalidCredentials
        : content.admin.loginError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-shell">
      <section className="admin-card">
        <h1 className="page-title">{content.admin.loginTitle}</h1>
        {!adminUid && <p className="admin-error" role="alert">{content.admin.notConfigured}</p>}
        <form className="admin-form" onSubmit={submit}>
          <label>{content.admin.email}<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>{content.admin.password}<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <button className="share" disabled={busy || !adminUid}>{busy ? content.wall.sending : content.admin.login}</button>
        </form>
        <p className="admin-status" role="status">{message}</p>
      </section>
    </main>
  );
}
