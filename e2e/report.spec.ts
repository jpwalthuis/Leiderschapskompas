import { expect, test, type Page } from "@playwright/test";
import { LOCALES, messages, noHorizontalScroll } from "./helpers";

for (const { locale, language } of LOCALES) {
  const { m } = messages(language);

  async function openSample(page: Page) {
    await page.goto("/test");
    await page.getByRole("button", { name: m("session.welcome.sample") }).click();
    await expect(page.getByRole("heading", { name: m("report.ui.title") })).toBeVisible();
  }

  for (const scheme of ["light", "dark"] as const) {
    test.describe(`report (${language}), ${scheme} theme`, () => {
      test.use({ locale, colorScheme: scheme });

      test("participant report shows all components", async ({ page }) => {
        await openSample(page);
        await expect(page.getByText(m("report.ui.sample"))).toBeVisible();
        for (const id of ["summary", "orientation", "energy", "thinking", "drivers", "conflict", "judgment", "archetypes", "doesNotSay"]) {
          await expect(page.getByRole("heading", { name: m(`report.${id}.title`), exact: true })).toBeVisible();
        }
        // Rule 5: the reflex sits next to agency, marked experimental.
        const orientation = page.locator('[data-section="orientation"]');
        await expect(orientation.getByRole("meter", { name: m("report.label.agency"), exact: true })).toHaveAttribute("aria-valuenow", "75");
        await expect(orientation.getByRole("meter", { name: `${m("report.label.reflex")}, ${m("report.ui.level.experimental")}` })).toBeVisible();
        // Rule 3: archetypes as interpretation.
        const archetypes = page.locator('[data-section="archetypes"]');
        await expect(archetypes.getByText(m("report.interpretation")).first()).toBeVisible();
        await expect(archetypes.locator("[data-card]")).toHaveCount(4);
        // Card illustrations really load, each with a description for screen readers.
        const loaded = await archetypes.locator("img").evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0 && !!(i as HTMLImageElement).alt));
        expect(loaded).toEqual([true, true, true, true]);
        // Charts.
        const compass = ["ratio", "intuition", "feeling", "realism"].map((p, i) => `${m(`report.label.${p}`)} ${[75, 75, 50, 25][i]}`).join(", ");
        await expect(page.locator('[data-section="thinking"] .chart-compass svg')).toHaveAttribute("aria-label", new RegExp(compass));
        await expect(page.locator('[data-section="orientation"] .chart-position')).toBeVisible();
        await expect(page.locator('[data-section="drivers"] .value-cell[data-first]')).toContainText(m("report.value.OC.name"));
        await expect(page.locator('[data-section="conflict"] .pressure-course .pressure-dot.most')).toHaveCount(4);
        await expect(page.getByRole("heading", { name: m("report.ui.meaning") }).first()).toBeVisible();
        await noHorizontalScroll(page);
      });

      test("coach report shows key figures, quality, debrief questions and evidence levels", async ({ page }) => {
        await openSample(page);
        const coach = page.getByRole("tab", { name: m("report.ui.tabs.coach") });
        await coach.click();
        await expect(coach).toHaveAttribute("aria-selected", "true");
        for (const id of ["readingGuide", "compass", "keyFigures", "quality", "debriefQuestions", "judgment", "evidence", "rules", "provenance"]) {
          await expect(page.getByRole("heading", { name: m(`report.coach.${id}.title`), exact: true })).toBeVisible();
        }
        // The same charts as the participant sees, above the tables.
        for (const [section, chart] of [["keyFigures", ".chart-position"], ["compass", ".chart-compass"], ["needs", ".chart-balance"], ["pressure", ".pressure-course"], ["values", ".value-circle"]]) {
          await expect(page.locator(`[data-section="${section}"] ${chart}`), section).toBeVisible();
        }
        // Judgment module: three scales as bars, the task outcome as counts.
        const judgment = page.locator('[data-section="judgment"]');
        await expect(judgment.getByRole("meter", { name: m("report.label.trustInAutomation"), exact: true })).toHaveAttribute("aria-valuenow", "75");
        await expect(judgment.getByText(m("report.coach.judgment.dilemmasTitle"))).toBeVisible();
        const evidence = page.locator('[data-section="evidence"]');
        await expect(evidence.locator('tr[data-use="interpretation"]')).toContainText(m("report.component.cards"));
        await expect(evidence.locator('tr[data-use="indication"]').first()).toContainText(m("report.component.reflex"));
        // An explanation per component, collapsible.
        // The first words of the explanation, taken from the message file so that the test holds in every language.
        const term = m("report.explanation.needs").split("\n")[0].split(" ").slice(0, 6).join(" ");
        const explanation = page.locator('[data-section="needs"] details.explanation');
        await expect(explanation.getByText(term)).toBeHidden();
        await explanation.getByText(m("report.ui.explanation")).click();
        await expect(explanation.getByText(term)).toBeVisible();
        await noHorizontalScroll(page);
      });
    });
  }

  test.describe(`navigation (${language})`, () => {
    test.use({ locale });
    test("back from the sample report to the welcome screen", async ({ page }) => {
      await openSample(page);
      await page.getByRole("button", { name: m("report.ui.back") }).click();
      await expect(page.getByRole("button", { name: m("session.welcome.start"), exact: true })).toBeVisible();
    });
  });
}
