import { deceasedQuran, evening, funeralDuas, graveyardGreeting, morning, sleep, waking, type AzkarItem } from "./azkar-data";
import { person } from "./config";

export type AzkarCategory = {
  slug: string;
  title: string;
  scope: string;
  items: AzkarItem[];
  groups?: { title: string; start: number }[];
};

export function getAzkarCategories(): AzkarCategory[] {
  const grave = graveyardGreeting();
  const deceasedDuas = funeralDuas(person.gender === "female");
  const f = person.gender === "female";
  const closingDua: AzkarItem = {
    id: "deceased-forgiveness",
    text: f
      ? `اللَّهُمَّ اغْفِرْ لِ${person.name} وَارْفَعْ دَرَجَتَهَا فِي الْمَهْدِيِّينَ، وَاخْلُفْهَا فِي عَقِبِهَا فِي الْغَابِرِينَ، وَاغْفِرْ لَنَا وَلَهَا يَا رَبَّ الْعَالَمِينَ، وَافْسَحْ لَهَا فِي قَبْرِهَا وَنَوِّرْ لَهَا فِيهِ.`
      : `اللَّهُمَّ اغْفِرْ لِ${person.name} وَارْفَعْ دَرَجَتَهُ فِي الْمَهْدِيِّينَ، وَاخْلُفْهُ فِي عَقِبِهِ فِي الْغَابِرِينَ، وَاغْفِرْ لَنَا وَلَهُ يَا رَبَّ الْعَالَمِينَ، وَافْسَحْ لَهُ فِي قَبْرِهِ وَنَوِّرْ لَهُ فِيهِ.`,
    repetitions: 1, source: "حصن المسلم", reference: "حصن المسلم 155؛ صحيح مسلم 920", sourceUrl: "https://sunnah.com/hisn/156",
  };
  const groups = [
    { title: "دعاء دخول المقابر", items: [grave] },
    { title: "صلاة الجنازة", items: deceasedDuas },
    { title: `الدعاء ${f ? "لها" : "له"} بالمغفرة والرحمة`, items: [closingDua] },
    { title: "أدعية من القرآن", items: deceasedQuran },
  ];
  let start = 0;

  return [
    { slug: "morning", title: "أذكار الصباح", scope: "morning", items: morning },
    { slug: "evening", title: "أذكار المساء", scope: "evening", items: evening },
    { slug: "sleep", title: "أذكار النوم", scope: "sleep", items: sleep },
    { slug: "wake", title: "أذكار الاستيقاظ", scope: "waking", items: waking },
    {
      slug: "deceased",
      title: "أدعية للميت",
      scope: "deceased",
      items: groups.flatMap((group) => group.items),
      groups: groups.map((group) => {
        const result = { title: group.title, start };
        start += group.items.length;
        return result;
      }),
    },
  ];
}
