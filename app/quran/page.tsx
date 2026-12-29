"use client";

import { useState } from "react";
import { content } from "../content";
import { QuranPageControls, useQuranPlayer } from "../QuranPlayer";

function normalizeSearch(value: string) {
  return value
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ـ/g, "")
    .normalize("NFD")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .toLowerCase()
    .trim();
}

export default function QuranPage() {
  const player = useQuranPlayer();
  const [reciterSearch, setReciterSearch] = useState("");
  const [surahSearch, setSurahSearch] = useState("");
  const activeRecitation = player.recitations.find((item) => item.code === player.recitationCode);
  const normalizedReciterSearch = normalizeSearch(reciterSearch);
  const reciters = player.reciters.filter((reciter) => !normalizedReciterSearch
    || normalizeSearch(reciter.name).includes(normalizedReciterSearch)
    || normalizeSearch(reciter.name_latin ?? "").includes(normalizedReciterSearch));
  const normalizedSurahSearch = normalizeSearch(surahSearch);
  const surahs = player.surahs.filter((surah) => !normalizedSurahSearch
    || normalizeSearch(`سورة ${surah.name}`).includes(normalizedSurahSearch)
    || normalizeSearch(String(surah.chapter)).includes(normalizedSurahSearch));
  const visibleReciterCode = reciters.some((reciter) => reciter.code === player.reciterCode) ? player.reciterCode : "";

  return <main className="quran-page">
    <h1 className="page-title">{content.quran.title}</h1>
    <section className="content-card quran-picker">
      <h2>اختيار القارئ والتلاوة</h2>
      {player.reciterLoading ? <p role="status">جارٍ تحميل قائمة القراء...</p> : player.reciterError ? <div role="alert" className="placeholder-note">
        <p>{player.reciterError}</p><button type="button" onClick={player.reloadReciters}>إعادة تحميل القراء</button>
      </div> : <>
        <label htmlFor="quran-reciter-search">البحث عن قارئ</label>
        <input id="quran-reciter-search" type="search" value={reciterSearch} onChange={(event) => setReciterSearch(event.target.value)} placeholder="اكتب اسم القارئ" />
        {reciters.length ? <>
          <label htmlFor="quran-reciter">القارئ</label>
          <select id="quran-reciter" value={visibleReciterCode} disabled={player.recitationLoading} onChange={(event) => player.chooseReciter(event.target.value)}>
            {!visibleReciterCode && <option value="" disabled>اختر قارئًا</option>}
            {reciters.map((reciter) => <option key={reciter.code} value={reciter.code}>{reciter.name}{reciter.name_latin ? ` — ${reciter.name_latin}` : ""}</option>)}
          </select>
        </> : <p role="status">لا توجد نتائج للبحث عن القراء.</p>}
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
      {player.surahLoading ? <p role="status">جارٍ تحميل أسماء السور...</p> : player.surahError ? <div role="alert" className="placeholder-note">
        <p>{player.surahError}</p><button type="button" onClick={player.reloadSurahs}>إعادة تحميل السور</button>
      </div> : <>
        <label htmlFor="quran-surah-search">البحث عن سورة</label>
        <input id="quran-surah-search" type="search" value={surahSearch} onChange={(event) => setSurahSearch(event.target.value)} placeholder="اسم السورة أو رقمها" />
        {!player.recitationLoaded && <p>اختر قارئًا وتلاوة من القائمة لتشغيل السور.</p>}
        {surahs.length ? <div className="quran-surah-list">
          {surahs.map((item) => {
            const available = player.isSurahAvailable(item.chapter);
            return <button
              key={item.chapter}
              type="button"
              className={player.selectedChapter === item.chapter ? "quran-surah quran-playing" : "quran-surah"}
              onClick={() => void player.playSurah(item.chapter)}
              disabled={!player.recitationLoaded || player.recitationLoading || !available}
            >سورة {item.name} ({item.chapter}){player.recitationLoaded && !available && <span> · غير متاحة</span>}{player.selectedChapter === item.chapter && <span>{player.loading ? " · جارٍ تحميل الصوت" : player.isPlaying ? " · قيد التشغيل" : " · محددة"}</span>}</button>;
          })}
        </div> : <p role="status">لا توجد نتائج للبحث عن السور.</p>}
      </>}
      {player.error && player.selectedChapter !== null && <p role="alert" className="placeholder-note">{player.error}<button type="button" onClick={() => void player.retry()}>إعادة المحاولة</button></p>}
    </section>
    {player.selectedChapter !== null && <section className="content-card"><h2>مشغل التلاوة</h2><QuranPageControls /></section>}
  </main>;
}
