"use client";

import { content } from "../content";
import { QuranPageControls, useQuranPlayer } from "../QuranPlayer";

export default function QuranPage() {
  const player = useQuranPlayer();
  const activeRecitation = player.recitations.find((item) => item.code === player.recitationCode);
  return <main className="quran-page">
    <h1 className="page-title">{content.quran.title}</h1>
    <section className="content-card quran-picker">
      <h2>اختيار القارئ والتلاوة</h2>
      {player.reciterLoading ? <p role="status">جارٍ تحميل قائمة القراء...</p> : player.reciterError ? <div role="alert" className="placeholder-note">
        <p>{player.reciterError}</p><button type="button" onClick={player.reloadReciters}>إعادة تحميل القراء</button>
      </div> : <>
        <label htmlFor="quran-reciter">القارئ</label>
        <select id="quran-reciter" value={player.reciterCode} disabled={player.recitationLoading} onChange={(event) => player.chooseReciter(event.target.value)}>
          {player.reciters.map((reciter) => <option key={reciter.code} value={reciter.code}>{reciter.name}{reciter.name_latin ? ` — ${reciter.name_latin}` : ""}</option>)}
        </select>
        {player.recitationLoading ? <p role="status">جارٍ تحميل التلاوات المتاحة لهذا القارئ...</p> : player.recitations.length > 0 ? <>
          <label htmlFor="quran-recitation">الرواية ونوع التلاوة</label>
          <select id="quran-recitation" value={player.recitationCode} onChange={(event) => player.chooseRecitation(event.target.value)}>
            {player.recitations.map((recitation) => {
              const riwayah = recitation.riwayahs?.map((item) => item.name || item.code).filter(Boolean).join("، ") || "رواية غير محددة";
              const styles: Record<string, string> = { murattal: "مرتل", mujawwad: "مجود", muallim: "تعليمي", featured: "مختار", archival: "أرشيفي" };
              return <option key={recitation.code} value={recitation.code}>{riwayah} · {styles[recitation.style ?? ""] ?? recitation.style ?? "نوع غير محدد"}</option>;
            })}
          </select>
          {!activeRecitation?.riwayahs?.some((item) => item.code === "hafs_an_asim") && <small>رواية حفص غير متاحة لهذا الاختيار؛ تُعرض التلاوات المتوفرة فقط.</small>}
        </> : player.error && player.selectedChapter === null ? <p role="alert" className="placeholder-note">{player.error}<button type="button" onClick={() => void player.retry()}>إعادة المحاولة</button></p> : null}
      </>}
      {player.reciterCode && <small>القارئ الحالي: {player.reciters.find((item) => item.code === player.reciterCode)?.name}</small>}
    </section>
    <section className="content-card">
      <h2>السور المتاحة</h2>
      {!player.recitationLoaded && <p>اختر قارئًا وتلاوة من القائمة لتشغيل السور.</p>}
      <div className="quran-surah-list">
        {content.quran.items.map((item) => <button
          key={item.chapter}
          type="button"
          className={player.selectedChapter === item.chapter ? "quran-surah quran-playing" : "quran-surah"}
          onClick={() => void player.playSurah(item.chapter)}
          disabled={!player.recitationLoaded || player.recitationLoading}
        >{item.name} ({item.chapter}){player.selectedChapter === item.chapter && <span>{player.loading ? " · جارٍ تحميل الصوت" : player.isPlaying ? " · قيد التشغيل" : " · محددة"}</span>}</button>)}
      </div>
      {player.error && player.selectedChapter !== null && <p role="alert" className="placeholder-note">{player.error}<button type="button" onClick={() => void player.retry()}>إعادة المحاولة</button></p>}
    </section>
    {player.selectedChapter !== null && <section className="content-card"><h2>مشغل التلاوة</h2><QuranPageControls /></section>}
  </main>;
}
