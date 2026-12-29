import AzkarCounters from "../AzkarCounters";
import { content } from "../content";

export default function AzkarPage() {
  return (
    <main>
      <h1 className="page-title">{content.azkar.title}</h1>
      <p className="muted">{content.azkar.instruction}</p>
      <section><h2>{content.azkar.morningTitle}</h2><AzkarCounters scope="morning" items={content.azkar.morning} labels={content.azkar} /></section>
      <section><h2>{content.azkar.eveningTitle}</h2><AzkarCounters scope="evening" items={content.azkar.evening} labels={content.azkar} /></section>
    </main>
  );
}
