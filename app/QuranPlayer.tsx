"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { content } from "./content";
import { person } from "./config";

const API = "https://api.mp3quran.net/v4";
const positionsKey = "sadaqa-quran-positions";
const preferencesKey = "sadaqa-quran-selection";

type Reciter = { code: string; name: string; name_latin?: string };
type Recitation = {
  code: string;
  style?: string;
  riwayahs?: Array<{ code?: string; name?: string }>;
  coverage?: { surahs?: number[]; complete?: boolean };
};
type PlayerValue = {
  reciters: Reciter[]; recitations: Recitation[]; reciterCode: string; recitationCode: string;
  reciterLoading: boolean; recitationLoading: boolean; recitationLoaded: boolean;
  selectedChapter: number | null; loading: boolean; error: string; reciterError: string;
  currentTime: number; duration: number; isPlaying: boolean;
  chooseReciter: (code: string) => void; chooseRecitation: (code: string) => void;
  reloadReciters: () => void; playSurah: (chapter: number) => Promise<void>; retry: () => Promise<void>;
  toggle: () => Promise<void>; seek: (delta: number) => void; seekTo: (time: number) => void;
  previous: () => Promise<void>; next: () => Promise<void>;
};
const PlayerContext = createContext<PlayerValue | null>(null);
export function useQuranPlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("useQuranPlayer must be used within QuranPlayerProvider");
  return value;
}

function storedPositions(): Record<string, number> {
  try { const value = JSON.parse(localStorage.getItem(positionsKey) ?? "{}"); return value && typeof value === "object" ? value : {}; }
  catch { return {}; }
}
function savePosition(chapter: number, time: number) {
  try { localStorage.setItem(positionsKey, JSON.stringify({ ...storedPositions(), [chapter]: time })); }
  catch { /* playback continues when storage is unavailable */ }
}
function storedSelection(): { reciter?: string; recitation?: string } {
  try { return JSON.parse(localStorage.getItem(preferencesKey) ?? "{}"); }
  catch { return {}; }
}
function saveSelection(reciter: string, recitation: string) {
  try { localStorage.setItem(preferencesKey, JSON.stringify({ reciter, recitation })); }
  catch { /* playback continues when storage is unavailable */ }
}
async function getJson(url: string) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    let payload: unknown;
    try { payload = await response.json(); }
    catch { throw new Error("استجابة خدمة الصوت غير مفهومة."); }
    if (!response.ok) {
      const body = payload as { error?: { code?: string; message?: string } };
      if (response.status === 404 || body?.error?.code === "audio_missing") throw new Error("لا يتوفر تسجيل لهذه السورة ضمن هذه التلاوة.");
      if (response.status === 429) throw new Error("الطلبات كثيرة الآن. انتظر قليلًا ثم أعد المحاولة.");
      throw new Error("تعذر الاتصال بخدمة MP3Quran. حاول مرة أخرى.");
    }
    return payload;
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === "AbortError") throw new Error("انتهت مهلة الاتصال بخدمة الصوت. تحقق من الإنترنت وأعد المحاولة.");
    if (reason instanceof TypeError) throw new Error("تعذر الاتصال بالإنترنت أو بخدمة الصوت.");
    throw reason;
  } finally { window.clearTimeout(timer); }
}
function asList<T>(payload: unknown): T[] {
  const data = (payload as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) throw new Error("استجابة قائمة القراء أو التلاوات غير متوقعة.");
  return data as T[];
}
function styleName(style?: string) {
  return ({ murattal: "مرتل", mujawwad: "مجود", muallim: "تعليمي", featured: "مختار", archival: "أرشيفي" } as Record<string, string>)[style ?? ""] ?? style ?? "نوع التلاوة غير محدد";
}
function recitationName(item: Recitation) {
  const riwayah = item.riwayahs?.map((entry) => entry.name || entry.code).filter(Boolean).join("، ") || "رواية غير محددة";
  return `${riwayah} · ${styleName(item.style)}`;
}
export function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const value = Math.floor(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function QuranPlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const requestRef = useRef(0);
  const selectionRequestRef = useRef(0);
  const initialRecitationsStartedRef = useRef(false);
  const autoplayRef = useRef(false);
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [recitations, setRecitations] = useState<Recitation[]>([]);
  const [reciterCode, setReciterCode] = useState("");
  const [recitationCode, setRecitationCode] = useState("");
  const [reciterLoading, setReciterLoading] = useState(true);
  const [recitationLoading, setRecitationLoading] = useState(false);
  const [reciterError, setReciterError] = useState("");
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("has-quran-player", selectedChapter !== null);
    return () => document.body.classList.remove("has-quran-player");
  }, [selectedChapter]);

  const stopAudio = useCallback(() => {
    requestRef.current += 1;
    autoplayRef.current = false;
    const audio = audioRef.current;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    setAudioUrl(""); setLoading(false); setIsPlaying(false); setDuration(0); setCurrentTime(0);
  }, []);

  const loadReciters = useCallback(async () => {
    setReciterLoading(true); setReciterError("");
    try {
      const result = await getJson(`${API}/reciters?all=true&locale=ar`);
      const rows = asList<Reciter>(result).filter((item) => typeof item.code === "string" && typeof item.name === "string");
      if (!rows.length) throw new Error("لم تُرجع الخدمة أي قارئ متاح.");
      setReciters(rows);
      const saved = storedSelection();
      const initial = rows.find((item) => item.code === saved.reciter) ?? rows[0];
      setReciterCode(initial.code);
    } catch (reason) {
      setReciterError(reason instanceof Error ? reason.message : "تعذر تحميل قائمة القراء.");
    } finally { setReciterLoading(false); }
  }, []);
  useEffect(() => { void loadReciters(); }, [loadReciters]);

  const chooseReciter = useCallback((code: string) => {
    const reciter = reciters.find((item) => item.code === code);
    if (!reciter || code === reciterCode) return;
    const sequence = ++selectionRequestRef.current;
    initialRecitationsStartedRef.current = true;
    stopAudio();
    setSelectedChapter(null); setError(""); setRecitations([]); setRecitationCode(""); setReciterCode(code);
    setRecitationLoading(true);
    void (async () => {
      try {
        const rows = asList<Recitation>(await getJson(`${API}/recitations?reciter=${encodeURIComponent(code)}&all=true&locale=ar`))
          .filter((item) => typeof item.code === "string");
        if (!rows.length) throw new Error("لا توجد تلاوات مسجلة لهذا القارئ في الخدمة.");
        if (sequence !== selectionRequestRef.current) return;
        setRecitations(rows);
        const saved = storedSelection();
        const hafs = rows.find((item) => item.riwayahs?.some((entry) => entry.code === "hafs_an_asim"));
        const preferred = rows.find((item) => item.code === saved.recitation);
        const initial = preferred && preferred.code.startsWith(`${code}/`) ? preferred : hafs ?? rows[0];
        setRecitationCode(initial.code); saveSelection(code, initial.code);
      } catch (reason) {
        if (sequence === selectionRequestRef.current) setError(reason instanceof Error ? reason.message : "تعذر تحميل تلاوات هذا القارئ.");
      } finally { if (sequence === selectionRequestRef.current) setRecitationLoading(false); }
    })();
  }, [reciterCode, reciters, stopAudio]);

  useEffect(() => {
    if (!reciterCode || recitationCode || recitationLoading || reciterLoading || reciterError || initialRecitationsStartedRef.current) return;
    const sequence = ++selectionRequestRef.current;
    initialRecitationsStartedRef.current = true;
    setRecitationLoading(true); setError("");
    void (async () => {
      try {
        const rows = asList<Recitation>(await getJson(`${API}/recitations?reciter=${encodeURIComponent(reciterCode)}&all=true&locale=ar`))
          .filter((item) => typeof item.code === "string");
        if (!rows.length) throw new Error("لا توجد تلاوات مسجلة لهذا القارئ في الخدمة.");
        if (sequence !== selectionRequestRef.current) return;
        setRecitations(rows);
        const saved = storedSelection();
        const preferred = rows.find((item) => item.code === saved.recitation);
        const hafs = rows.find((item) => item.riwayahs?.some((entry) => entry.code === "hafs_an_asim"));
        const initial = preferred ?? hafs ?? rows[0];
        setRecitationCode(initial.code); saveSelection(reciterCode, initial.code);
      } catch (reason) { if (sequence === selectionRequestRef.current) setError(reason instanceof Error ? reason.message : "تعذر تحميل تلاوات هذا القارئ."); }
      finally { if (sequence === selectionRequestRef.current) setRecitationLoading(false); }
    })();
  }, [reciterCode, recitationCode, recitationLoading, reciterLoading, reciterError]);

  const chooseRecitation = useCallback((code: string) => {
    const recitation = recitations.find((item) => item.code === code);
    if (!recitation || code === recitationCode) return;
    selectionRequestRef.current += 1;
    stopAudio(); setSelectedChapter(null); setError(""); setRecitationCode(code); saveSelection(reciterCode, code);
  }, [recitationCode, recitations, reciterCode, stopAudio]);

  const playSurah = useCallback(async (chapter: number) => {
    if (!recitationCode) return;
    const selectedRecitation = recitations.find((item) => item.code === recitationCode);
    if (selectedRecitation?.coverage?.surahs && !selectedRecitation.coverage.surahs.includes(chapter)) {
      stopAudio(); setSelectedChapter(chapter); setError("هذه السورة غير متوفرة في تسجيل التلاوة المحددة. اختر تلاوة أخرى."); return;
    }
    const audio = audioRef.current;
    const request = ++requestRef.current;
    if (audio) {
      if (selectedChapter !== null && selectedChapter !== chapter) savePosition(selectedChapter, audio.currentTime || 0);
      audio.pause(); audio.removeAttribute("src"); audio.load();
    }
    setIsPlaying(false); setSelectedChapter(chapter); setCurrentTime(0); setDuration(0); setAudioUrl(""); setLoading(true); setError("");
    autoplayRef.current = true;
    try {
      const result = await getJson(`${API}/recitations/${recitationCode}/surahs/${chapter}`) as { data?: { files?: { original?: { url?: string }; mp3_64?: { url?: string } } } };
      const url = result?.data?.files?.original?.url || result?.data?.files?.mp3_64?.url;
      if (typeof url !== "string" || !/^https:\/\//i.test(url)) throw new Error("استجابة الصوت لا تحتوي رابطًا صالحًا لهذه السورة.");
      if (request === requestRef.current && recitationCode === recitationCodeRef.current) setAudioUrl(url);
    } catch (reason) {
      if (request === requestRef.current) { setError(reason instanceof Error ? reason.message : "تعذر تحميل تسجيل هذه السورة."); autoplayRef.current = false; }
    } finally { if (request === requestRef.current) setLoading(false); }
  }, [recitationCode, recitations, selectedChapter, stopAudio]);

  const recitationCodeRef = useRef(recitationCode);
  useEffect(() => { recitationCodeRef.current = recitationCode; }, [recitationCode]);

  const seekTo = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = Math.max(0, Math.min(time, Number.isFinite(audio.duration) ? audio.duration : time));
    audio.currentTime = next; setCurrentTime(next);
    if (selectedChapter !== null) savePosition(selectedChapter, next);
  }, [selectedChapter]);
  const seek = useCallback((delta: number) => { if (audioRef.current) seekTo(audioRef.current.currentTime + delta); }, [seekTo]);
  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (audio.paused) { try { await audio.play(); } catch { setError("تعذر تشغيل الصوت. تحقق من الاتصال ثم أعد المحاولة."); } }
    else audio.pause();
  }, [audioUrl]);
  const move = useCallback(async (offset: number) => {
    if (selectedChapter === null) return;
    const index = content.quran.items.findIndex((item) => item.chapter === selectedChapter);
    const target = content.quran.items[index + offset];
    if (target) await playSurah(target.chapter);
  }, [playSurah, selectedChapter]);
  const previous = useCallback(() => move(-1), [move]);
  const next = useCallback(() => move(1), [move]);
  const retry = useCallback(async () => {
    if (selectedChapter !== null) await playSurah(selectedChapter);
    else if (reciterCode) { initialRecitationsStartedRef.current = false; setRecitations([]); setRecitationCode(""); setRecitationLoading(false); setError(""); }
    else if (reciters.length === 0) await loadReciters();
  }, [selectedChapter, playSurah, reciterCode, reciters.length, loadReciters]);

  function onLoadedMetadata() {
    const audio = audioRef.current;
    if (!audio) return;
    setDuration(audio.duration);
    if (selectedChapter !== null) {
      const position = Number(storedPositions()[String(selectedChapter)] ?? 0);
      if (position > 0 && position < audio.duration) { audio.currentTime = position; setCurrentTime(position); }
    }
    if (autoplayRef.current) {
      autoplayRef.current = false;
      void audio.play().catch(() => setError("تعذر تشغيل الصوت. تحقق من الاتصال ثم أعد المحاولة."));
    }
  }
  function onTimeUpdate() {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
    if (selectedChapter !== null) savePosition(selectedChapter, audio.currentTime);
  }

  useEffect(() => {
    if (selectedChapter === null || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    const item = content.quran.items.find((surah) => surah.chapter === selectedChapter);
    if (!item) return;
    try {
      if (typeof MediaMetadata !== "undefined") session.metadata = new MediaMetadata({
        title: item.name,
        artist: `صدقة جارية على روح ${person.name}`,
        album: `${reciters.find((item) => item.code === reciterCode)?.name ?? ""} · ${recitations.find((item) => item.code === recitationCode) ? recitationName(recitations.find((item) => item.code === recitationCode)!) : ""}`,
        artwork: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
      });
      session.setActionHandler("play", () => { void audioRef.current?.play(); });
      session.setActionHandler("pause", () => audioRef.current?.pause());
      session.setActionHandler("seekbackward", (event) => seek(-(event.seekOffset ?? 10)));
      session.setActionHandler("seekforward", (event) => seek(event.seekOffset ?? 10));
      session.setActionHandler("previoustrack", () => { void previous(); });
      session.setActionHandler("nexttrack", () => { void next(); });
    } catch { /* Media Session is optional */ }
  }, [selectedChapter, next, previous, seek, reciters, reciterCode, recitations, recitationCode]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || typeof navigator.mediaSession.setPositionState !== "function" || duration <= 0) return;
    try { navigator.mediaSession.setPositionState({ duration, playbackRate: audioRef.current?.playbackRate ?? 1, position: Math.min(currentTime, duration) }); }
    catch { /* Some browsers reject transient position values */ }
  }, [currentTime, duration, isPlaying]);

  const value = useMemo<PlayerValue>(() => ({
    reciters, recitations, reciterCode, recitationCode, reciterLoading, recitationLoading, recitationLoaded: !!recitationCode,
    selectedChapter, loading, error, reciterError, currentTime, duration, isPlaying, chooseReciter, chooseRecitation,
    reloadReciters: () => { initialRecitationsStartedRef.current = false; setReciterCode(""); setRecitationCode(""); setRecitations([]); void loadReciters(); },
    playSurah, retry, toggle, seek, seekTo, previous, next,
  }), [reciters, recitations, reciterCode, recitationCode, reciterLoading, recitationLoading, selectedChapter, loading, error, reciterError, currentTime, duration, isPlaying, chooseReciter, chooseRecitation, loadReciters, playSurah, retry, toggle, seek, seekTo, previous, next]);
  return <PlayerContext.Provider value={value}>
    {children}
    <audio ref={audioRef} src={audioUrl || undefined} preload="none" className="quran-audio-element" onLoadedMetadata={onLoadedMetadata} onDurationChange={() => setDuration(audioRef.current?.duration ?? 0)} onTimeUpdate={onTimeUpdate} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onError={() => { if (audioUrl) setError("فشل تحميل ملف الصوت. تحقق من الاتصال ثم أعد المحاولة."); }} onEnded={() => setIsPlaying(false)} />
    {selectedChapter !== null && <QuranStickyBar />}
  </PlayerContext.Provider>;
}

function QuranControls({ sticky = false }: { sticky?: boolean }) {
  const player = useQuranPlayer();
  const title = content.quran.items.find((item) => item.chapter === player.selectedChapter)?.name ?? "القرآن الكريم";
  const remain = Math.max(0, player.duration - player.currentTime);
  return <div className={sticky ? "quran-controls quran-sticky-controls" : "quran-controls"}>
    <strong>{title}</strong>
    <small>{player.reciters.find((item) => item.code === player.reciterCode)?.name ?? ""} · {player.recitations.find((item) => item.code === player.recitationCode) ? recitationName(player.recitations.find((item) => item.code === player.recitationCode)!) : ""}</small>
    <div className="quran-control-buttons">
      <button type="button" aria-label="السورة السابقة" onClick={() => void player.previous()}>السابق</button>
      <button type="button" onClick={() => player.seek(-10)}>−10</button>
      <button type="button" className="share" onClick={() => void player.toggle()}>{player.isPlaying ? "إيقاف مؤقت" : "تشغيل"}</button>
      <button type="button" onClick={() => player.seek(10)}>+10</button>
      <button type="button" aria-label="السورة التالية" onClick={() => void player.next()}>التالي</button>
    </div>
    <input type="range" min={0} max={player.duration || 0} step="0.1" value={Math.min(player.currentTime, player.duration || 0)} aria-label="موضع التشغيل" disabled={!player.duration} onChange={(event) => player.seekTo(Number(event.target.value))} />
    <div className="quran-times"><span>{formatAudioTime(player.currentTime)}</span><span>−{formatAudioTime(remain)}</span></div>
    {player.error && <small role="status">{player.error}</small>}
    {player.error && <button type="button" onClick={() => void player.retry()}>إعادة المحاولة</button>}
  </div>;
}
export function QuranStickyBar() { return <aside className="quran-sticky" aria-label="مشغل القرآن"><QuranControls sticky /></aside>; }
export function QuranPageControls() { return <QuranControls />; }
