import { createHash } from "crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

function adminApp() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error("Firebase Admin is not configured");
    initializeApp({ credential: cert(JSON.parse(raw)) });
  }
  return getApps()[0];
}

export function adminDb() { return getFirestore(adminApp()); }
export function adminAuth() { return getAuth(adminApp()); }

export function subs() {
  return adminDb().collection("subs");
}
export const idOf = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");
