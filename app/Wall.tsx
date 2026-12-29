"use client";
import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../lib/firebase";
import { content } from "./content";

type Post = { id: string; name?: string; text: string };
type WallProps = { col: "duas" | "memories"; title: string; placeholder?: string };

export default function Wall({ col, title, placeholder }: WallProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!db) {
      setMsg(content.wall.databaseUnavailable);
      return;
    }
    const postsQuery = col === "duas"
      ? query(collection(db, col), where("status", "==", "approved"), orderBy("createdAt", "desc"), limit(100))
      : query(collection(db, col), orderBy("createdAt", "desc"), limit(100));
    return onSnapshot(postsQuery,
      (snapshot) => setPosts(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Post)),
      () => { setPosts([]); setMsg(content.wall.loadError); });
  }, [col]);

  return (
    <section>
      <h2>{title}</h2>
      <p role="status">{msg}</p>
      {posts.length === 0 && !msg && <p className="muted">لا توجد مشاركات منشورة حتى الآن.</p>}
      {posts.map((post) => <article className="content-card" key={post.id}><p>{post.text}</p><small>{post.name || content.wall.defaultName}</small></article>)}
    </section>
  );
}
