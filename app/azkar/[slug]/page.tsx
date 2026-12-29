import Link from "next/link";
import { notFound } from "next/navigation";
import AzkarCounters from "../../AzkarCounters";
import { getAzkarCategories } from "../../azkar-categories";

export function generateStaticParams() {
  return getAzkarCategories().map(({ slug }) => ({ slug }));
}

export default async function AzkarCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const categories = getAzkarCategories();
  const category = categories.find((entry) => entry.slug === slug);

  if (!category) notFound();

  return <main>
    <Link className="azkar-back-link" href="/azkar" scroll>رجوع للأذكار</Link>
    <h1 className="page-title">{category.title}</h1>
    {category.slug === "deceased" ? <div className="azkar-list">
      {category.items.map((item, index) => <div key={item.id}>
        {category.groups?.find((group) => group.start === index) && <h2 className="azkar-group-title">{category.groups.find((group) => group.start === index)?.title}</h2>}
        <article className="azkar-card">
          <p className="azkar-text" dir="rtl">{item.text}</p>
          <p className="azkar-source"><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.source}</a> · {item.reference}</p>
        </article>
      </div>)}
    </div> : <AzkarCounters items={category.items} scope={category.scope} />}
    <section className="azkar-other">
      <h2>أذكار أخرى</h2>
      <div className="azkar-other-links">
        {categories.filter(({ slug: otherSlug }) => otherSlug !== category.slug).map((other) =>
          <Link key={other.slug} href={`/azkar/${other.slug}`} scroll>{other.title}</Link>,
        )}
      </div>
    </section>
  </main>;
}
