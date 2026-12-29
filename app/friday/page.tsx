import FridayShare from "../FridayShare";
import { content } from "../content";
import PublicDuas from "../PublicDuas";

export default function FridayPage() {
  return (
    <main>
      <h1 className="page-title">{content.friday.title}</h1>
      <p className="muted">{content.friday.instruction}</p>
      <blockquote className="quran-dua">{content.friday.dua}</blockquote>
      <p className="reference">{content.friday.reference}</p>
      <PublicDuas collectionName="fridayDuas" title="أدعية إضافية" />
      <footer><FridayShare /></footer>
    </main>
  );
}
