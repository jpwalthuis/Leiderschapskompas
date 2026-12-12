import { Wordmark } from "@/components/Wordmark";
import Link from "next/link";
import { headers } from "next/headers";
import register from "../../content/item-register.json";
import { detectLanguage, t } from "@/i18n";

export default async function Start() {
  const language = detectLanguage((await headers()).get("accept-language"));
  const tr = (key: string, values?: Record<string, string | number>) => t(key, values, language);
  return (
    <main className="wrap">
      <span className="eyebrow">{tr("start.status")}</span>
      <h1>{tr("app.name")}</h1>
      <p className="publisher">{tr("app.publisher", { owner: "" })}<Wordmark /></p>
      <p className="muted">{tr("app.description")}</p>
      <p>{tr("start.note")}</p>
      <div><Link className="button primary" href="/test">{tr("start.toTest")}</Link></div>
      <p className="muted">{tr("start.itemsLoaded", { count: register.items.length })}</p>
    </main>
  );
}
