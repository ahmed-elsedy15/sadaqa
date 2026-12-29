import "./globals.css";
import { person } from "./config";
import Nav from "./Nav";
import VisitTracker from "./VisitTracker";
import { QuranPlayerProvider } from "./QuranPlayer";
import InstallPrompt from "./InstallPrompt";

const title = `صدقة جارية على روح ${person.name}`;
export const metadata = { title, description: "ادع له وسبّح، ولك مثل أجره بإذن الله", openGraph: { title } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `window.addEventListener('beforeinstallprompt',function(event){event.preventDefault();window.__sadaqaInstallPrompt=event;window.dispatchEvent(new Event('sadaqa:beforeinstallprompt'));});` }} />
        <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Tajawal:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body><VisitTracker /><QuranPlayerProvider><Nav />{children}</QuranPlayerProvider><InstallPrompt /></body>
    </html>
  );
}
