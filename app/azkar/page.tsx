import Link from "next/link";
import AzkarReminderButton from "../AzkarReminderButton";
import AzkarCategoryProgress from "../AzkarCategoryProgress";
import { getAzkarCategories } from "../azkar-categories";

export default function AzkarPage() {
  const categories = getAzkarCategories();
  const dailyCategories = categories.filter(({ slug }) => slug !== "deceased");
  const deceased = categories.find(({ slug }) => slug === "deceased");
  const icons: Record<string, string> = {
    morning: "🌅",
    evening: "🌇",
    sleep: "🌙",
    wake: "☀️",
  };

  return <main>
    <h1 className="page-title">الأذكار والأدعية</h1>
    <section className="azkar-section">
      <h2>الورد اليومي</h2>
      <div className="azkar-daily-grid">
        {dailyCategories.map((category) => <div className="azkar-category-row" key={category.slug}>
          <Link className="azkar-category-link azkar-daily-card" href={`/azkar/${category.slug}`} scroll>
            <span className="azkar-category-heading">
              <span className="azkar-category-icon" aria-hidden="true">{icons[category.slug]}</span>
              <span className="azkar-category-title">{category.title}</span>
            </span>
            <span className="azkar-category-count">{category.items.length} ذكرًا</span>
            <AzkarCategoryProgress items={category.items} scope={category.scope} />
          </Link>
          {(category.slug === "morning" || category.slug === "evening") && (
            <AzkarReminderButton preference={category.slug === "morning" ? "morningAzkar" : "eveningAzkar"} />
          )}
        </div>)}
      </div>
    </section>
    {deceased && <section className="azkar-section azkar-deceased-section">
      <h2>للمتوفى</h2>
      <Link className="azkar-category-link azkar-deceased-card" href={`/azkar/${deceased.slug}`} scroll>
        <span className="azkar-category-heading">
          <span className="azkar-category-icon" aria-hidden="true">🤲</span>
          <span className="azkar-category-title">{deceased.title}</span>
        </span>
        <span className="azkar-deceased-caption">تُقرأ في أي وقت</span>
      </Link>
    </section>}
  </main>;
}
