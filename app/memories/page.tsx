import Wall from "../Wall";
import { content } from "../content";

export default function Memories() {
  return content.features.memoriesEnabled
    ? <main><Wall col="memories" title="ذكريات ولحظات جميلة" placeholder="شارك ذكرى جميلة" /></main>
    : <main><h1 className="page-title">هذا القسم متوقف مؤقتًا</h1></main>;
}
