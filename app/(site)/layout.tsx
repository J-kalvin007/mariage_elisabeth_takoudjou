import { BrandDefs } from "@/components/brand/brand-defs";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { coupleNames, formatDotDate } from "@/lib/format";
import { getEventSettings } from "@/lib/server/content";

/**
 * Runs before first paint: the opening animation plays only on the first visit
 * of the session, and only when that visit starts on the home page.
 */
const INTRO_GATE = `try{var d=document.documentElement;if(sessionStorage.getItem('wed-intro')||location.pathname!=='/')d.dataset.intro='seen';sessionStorage.setItem('wed-intro','1')}catch(e){}`;

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getEventSettings();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: INTRO_GATE }} />
      <BrandDefs />
      <a href="#contenu" className="sr-only-focusable fixed top-3 left-3 z-[60] bg-nuit px-4 py-2 text-sm text-ivoire">
        Aller au contenu
      </a>
      <Header names={coupleNames(settings)} date={formatDotDate(settings.date)} />
      <main id="contenu" className="flex-1">
        {children}
      </main>
      <Footer settings={settings} />
    </>
  );
}
