"use client";

import { useState } from "react";
import { content } from "./content";

export default function FridayShare() {
  const [message, setMessage] = useState("");
  const share = async () => {
    const text = `${content.friday.dua} (${content.friday.reference})`;
    try {
      if (navigator.share) await navigator.share({ title: content.friday.title, text });
      else {
        await navigator.clipboard.writeText(text);
        setMessage(content.friday.copied);
      }
    } catch {
      setMessage(content.friday.shareError);
    }
  };
  return <><button className="share" onClick={share}>{content.friday.share}</button><p role="status">{message}</p></>;
}
