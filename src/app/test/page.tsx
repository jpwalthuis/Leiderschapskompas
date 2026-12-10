import type { Metadata } from "next";
import { headers } from "next/headers";
import register from "../../../content/item-register.json";
import type { ItemRegister } from "@/content/itemRegister";
import { Session } from "@/components/session/Session";
import { detectLanguage, t } from "@/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const language = detectLanguage((await headers()).get("accept-language"));
  return { title: `${t("app.name", {}, language)} · ${t("start.demoTitle", {}, language)}` };
}

export default function TestPage() {
  return (
    <main className="wrap">
      <Session register={register as unknown as ItemRegister} />
    </main>
  );
}
