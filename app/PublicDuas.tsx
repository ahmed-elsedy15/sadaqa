"use client";
import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../lib/firebase";

type Dua = { id: string; text: string };
export default function PublicDuas({ collectionName, title }: { collectionName: "fridayDuas" | "adminDuas"; title: string }) {
  const [duas, setDuas] = useState<Dua[]>([]);
  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, collectionName), orderBy("createdAt", "asc")), (snapshot) => {
      setDuas(snapshot.docs.map((item) => ({ id: item.id, text: String(item.data().text ?? "") })));
    });
  }, [collectionName]);
  if (!duas.length) return null;
  return <section><h2>{title}</h2>{duas.map((dua) => <blockquote key={dua.id}>{dua.text}</blockquote>)}</section>;
}
