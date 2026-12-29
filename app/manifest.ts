import type { MetadataRoute } from "next";
import { person } from "./config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `دعاء لـ ${person.name}`, short_name: person.name, lang: "ar", dir: "rtl",
    start_url: "/", display: "standalone", background_color: "#10243a", theme_color: "#10243a",
    icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
  };
}
