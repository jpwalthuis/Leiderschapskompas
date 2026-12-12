/**
 * Entry point for the standalone demo (npm run demo): the real session component, without a Next.js server.
 * Meant for trying the test while there is no hosting yet. Answers stay in the browser.
 * The language follows the browser, as in the app: Dutch if the browser prefers Dutch, otherwise English.
 */
import { createRoot } from "react-dom/client";
import register from "../../content/item-register.json";
import type { ItemRegister } from "@/content/itemRegister";
import { Session } from "@/components/session/Session";
import { DIRECTION, detectLanguage, t } from "@/i18n";
import { LanguageProvider } from "@/i18n/context";
import { setPrintHandler } from "@/components/report/print";
import { saveReportPdf } from "./pdf";

// The demo runs in a sandboxed frame, where the print dialog does not open: build the PDF in the page instead.
setPrintHandler(saveReportPdf);

const language = detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
document.documentElement.lang = language;
document.documentElement.dir = DIRECTION[language];
document.title = `${t("app.name", {}, language)} · ${t("start.demoTitle", {}, language)}`;

const root = document.getElementById("app");
if (root) {
  createRoot(root).render(
    <LanguageProvider language={language}>
      <main className="wrap">
        <Session register={register as unknown as ItemRegister} />
      </main>
    </LanguageProvider>,
  );
}
