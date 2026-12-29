import { person } from "./config";
import Reminder from "./Reminder";
import Share from "./Share";

export default function Home() {
  const f = person.gender === "female";
  return (
    <main>
      <header>
        <p>{f ? "صدقة جارية على روح المغفور لها بإذن الله" : "صدقة جارية على روح المغفور له بإذن الله"}</p>
        <h1>{person.name}</h1>
        {person.dates && <p>{person.dates}</p>}
        <p className="ask">{f ? "لا تنسوها من دعائكم" : "لا تنسوه من دعائكم"}</p>
      </header>
      <Reminder />
      <footer><Share /></footer>
    </main>
  );
}
