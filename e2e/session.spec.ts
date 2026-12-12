import { expect, test, type Page } from "@playwright/test";
import register from "../content/item-register.json";
import { LOCALES, messages, noHorizontalScroll, STORAGE_PREFIX } from "./helpers";

const items = register.items;
const count = (format: string) => items.filter((i) => i.format === format).length;

/**
 * Wait until the question heading changes: then the next question is on screen.
 * Longer than the default 5 s wait, because a time-out on the image choice itself takes 5 s.
 */
async function afterNextQuestion(page: Page, previous: string) {
  await expect(page.locator(".question-head span").first()).not.toHaveText(previous, { timeout: 10_000 });
}

async function heading(page: Page) {
  return (await page.locator(".question-head span").first().textContent()) ?? "";
}

async function storedSession(page: Page) {
  return page.evaluate((prefix) => {
    const k = Object.keys(localStorage).find((x) => x.startsWith(prefix))!;
    return JSON.parse(localStorage.getItem(k)!);
  }, STORAGE_PREFIX);
}

type Answer = {
  item_id: string; item_version: number; format: string; value: string | null; attempt: number; timed_out: boolean;
  response_time_ms: number | null; time_limit_ms: number | null; shown_order: string[]; chosen_position: number | null;
  response_format: string; confidence?: number; least?: string; sort?: { prefer: string[]; reject: string[] }; scoring_version: string;
};

for (const { locale, language } of LOCALES) {
  test.describe(`session (${language})`, () => {
    test.use({ locale });
    const { m, prefix } = messages(language);

    test("full session: all answers stored with response time and versions", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      await expect(page.locator("html")).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
      await noHorizontalScroll(page);
      await page.getByRole("link", { name: m("start.toTest") }).click();

      await page.getByRole("button", { name: m("session.welcome.start"), exact: true }).click();
      // The session records the language it was taken in.
      expect((await storedSession(page)).language).toBe(language);

      // Phase 1: intro, practice round, image choice
      await page.getByRole("button", { name: m("session.intro.1.button") }).click();
      await noHorizontalScroll(page);
      await page.getByRole("button", { name: m("session.imageChoice.left") }).click();

      // Let the first item expire on purpose: the time-out must be recorded.
      let label = await heading(page);
      expect(label).toContain(prefix("session.imageChoice.label", { number: 1 }));
      await afterNextQuestion(page, label); // after 5 seconds without an answer

      for (let i = 1; i < count("image_choice"); i++) {
        label = await heading(page);
        await page.getByRole("button", { name: m(i % 2 ? "session.imageChoice.left" : "session.imageChoice.right") }).click();
        await afterNextQuestion(page, label);
      }

      // Phase 2: statements and dilemmas
      await page.getByRole("button", { name: m("session.intro.2.button") }).click();
      const scale = () => page.getByRole("group", { name: m("session.statement.scale") });
      const previous = () => page.getByRole("button", { name: m("session.statement.previous") });
      for (let i = 0; i < count("likert"); i++) {
        label = await heading(page);
        if (i === 0) {
          await noHorizontalScroll(page);
          await expect(previous()).toHaveCount(0); // not back to the intro
        }
        if (i === 2) {
          // Back to statement 2: the earlier answer (2) is marked; change it to 5.
          await previous().click();
          await expect(page.locator(".question-head span").first()).toContainText(prefix("session.statement.label", { number: 2 }));
          await expect(scale().getByRole("button", { name: "2", exact: true })).toHaveAttribute("aria-pressed", "true");
          await scale().getByRole("button", { name: "5", exact: true }).click();
          await expect(page.locator(".question-head span").first()).toContainText(prefix("session.statement.label", { number: 3 }));
          // Back once more, and continue without a change this time.
          await previous().click();
          await expect(scale().getByRole("button", { name: "5", exact: true })).toHaveAttribute("aria-pressed", "true");
          await page.getByRole("button", { name: m("session.statement.next") }).click();
          await expect(page.locator(".question-head span").first()).toContainText(prefix("session.statement.label", { number: 3 }));
        }
        await scale().getByRole("button", { name: String((i % 5) + 1), exact: true }).click();
        await afterNextQuestion(page, label);
      }
      for (let i = 0; i < count("dilemma"); i++) {
        label = await heading(page);
        await page.locator(".option").first().click();
        await afterNextQuestion(page, label);
      }

      // Phase 3: vignettes under pressure
      await page.getByRole("button", { name: m("session.intro.3.button") }).click();
      for (let i = 0; i < count("vignette"); i++) {
        label = await heading(page);
        if (i === 0) await noHorizontalScroll(page);
        await page.locator(".option").last().click(); // most likely, timed
        await expect(page.getByText(m("session.vignette.leastQuestion"))).toBeVisible();
        await page.locator(".option").first().click(); // least likely, without a time limit
        await afterNextQuestion(page, label);
      }

      // Phase 4: judgment tasks, without a time limit; after each answer a confidence rating
      await page.getByRole("button", { name: m("session.intro.4.button") }).click();
      for (let i = 0; i < count("judgment"); i++) {
        label = await heading(page);
        expect(label).toContain(prefix("session.judgment.label", { number: i + 1 }));
        if (i === 0) await noHorizontalScroll(page);
        await expect(page.getByRole("progressbar")).toHaveCount(0);
        await page.locator(".option").last().click();
        await expect(page.getByText(m("session.judgment.confidenceQuestion"))).toBeVisible();
        await page.locator(`.option[data-confidence="${[25, 50, 75, 100][i % 4]}"]`).click();
        await afterNextQuestion(page, label);
      }

      // Phase 5: card exercise, without a time limit
      await expect(page.getByText(m("session.intro.5.extra").split(".")[0] + ".")).toBeVisible();
      await page.getByRole("button", { name: m("session.intro.5.button") }).click();
      await noHorizontalScroll(page);
      await expect(page.getByRole("progressbar")).toHaveCount(0);
      const card = (id: string) => page.locator(`.card[data-card="${id}"]`);
      await expect(page.locator(".card")).toHaveCount(8);
      await card("elder").click();
      await card("elder").click({ force: true }); // tapping a chosen card again does nothing
      await expect(card("elder")).toHaveAttribute("data-choice", "prefer1");
      await card("poet").click();
      await page.getByRole("button", { name: m("session.cards.undo") }).click();
      await expect(card("poet")).toHaveAttribute("aria-pressed", "false");
      await card("builder").click();
      await card("caravan_leader").click();
      await card("falconer").click();
      await expect(card("falconer")).toHaveAttribute("data-choice", "reject2");
      await card("host").click({ force: true }); // after four choices no more can be chosen
      await expect(card("host")).toHaveAttribute("aria-pressed", "false");
      await noHorizontalScroll(page);
      await page.getByRole("button", { name: m("session.cards.confirm") }).click();

      // End screen
      await expect(page.getByRole("heading", { name: m("session.end.title") })).toBeVisible();
      await expect(page.getByTestId("count")).toHaveText(String(items.length));
      await expect(page.getByTestId("revised")).toHaveText("1");
      await noHorizontalScroll(page);

      // The participant's own report opens straight away.
      await page.getByRole("button", { name: m("session.end.report") }).click();
      await expect(page.getByRole("heading", { name: m("report.ui.title") })).toBeVisible();
      await expect(page.getByText(m("report.ui.sample"))).toHaveCount(0);
      await expect(page.locator('[data-section="archetypes"] [data-card="elder"]')).toBeVisible();
      await expect(page.getByRole("heading", { name: m("report.judgment.title"), exact: true })).toBeVisible();
      await noHorizontalScroll(page);

      // Check the stored data (hard rule 10), also after a reload
      await page.reload();
      const sessions = await page.evaluate(
        (prefix) => Object.keys(localStorage).filter((k) => k.startsWith(prefix)).map((k) => JSON.parse(localStorage.getItem(k)!)),
        STORAGE_PREFIX,
      );
      expect(sessions).toHaveLength(1);
      const s = sessions[0];
      expect(s.status).toBe("completed");
      expect(s.completed_at).toBeTruthy();
      expect(s.itemset_version).toMatch(/^s3-[0-9a-f]{8}$/);
      expect(s.time_limits).toBe(true);
      expect(s.language).toBe(language);
      const answers: Answer[] = s.answers;
      // All attempts are kept: one statement was revised, so one raw answer extra.
      expect(answers).toHaveLength(items.length + 1);
      // Statements are mixed; find the revised statement via the second attempt.
      const revised = answers.find((x) => x.attempt === 2)!;
      const both = answers.filter((x) => x.item_id === revised.item_id);
      expect(both.map((x) => [x.value, x.attempt])).toEqual([["2", 1], ["5", 2]]);

      // Vignettes: most and least recorded, different from each other.
      for (const v of answers.filter((x) => x.format === "vignette")) {
        expect(v.response_format).toBe("most_least");
        expect(v.least).toBeTruthy();
        expect(v.least).not.toBe(v.value);
      }

      // Judgment tasks: the answer with its confidence, no time limit; "everything matches" was shown last.
      const judged = answers.filter((x) => x.format === "judgment");
      expect(judged).toHaveLength(count("judgment"));
      judged.forEach((x, i) => {
        expect(x.response_format).toBe("confidence");
        expect(x.confidence).toBe([25, 50, 75, 100][i % 4]);
        expect(x.time_limit_ms).toBeNull();
        expect(x.chosen_position).toBe(3);
      });
      expect(judged.filter((x) => x.value === "none")).toHaveLength(items.filter((i) => "task" in i && i.task === "ai_check").length);

      // Card exercise: two preferences and two rejections, without a time limit.
      const k = answers.find((x) => x.format === "card_sort")!;
      expect(k.response_format).toBe("sort");
      expect(k.sort).toEqual({ prefer: ["elder", "builder"], reject: ["caravan_leader", "falconer"] });
      expect(k.value).toBe("elder");
      expect(k.time_limit_ms).toBeNull();
      expect([...k.shown_order].sort()).toEqual(["builder", "caravan_leader", "diver", "elder", "falconer", "guide", "host", "poet"]);

      // The valid answer per item is the latest attempt.
      const latest = new Map<string, Answer>();
      for (const x of answers) latest.set(x.item_id, x);
      const valid = [...latest.values()];
      expect(valid).toHaveLength(items.length);

      for (const a of answers) {
        const item = items.find((i) => i.id === a.item_id)!;
        expect(item, `unknown item ${a.item_id}`).toBeTruthy();
        expect(a.item_version).toBe(item.version);
        expect(a.scoring_version).toBe("2.1.0");
        expect(a.shown_order.length).toBeGreaterThanOrEqual(2);
        if (a.timed_out) {
          expect(a.value).toBeNull();
          expect(a.response_time_ms).toBeNull();
        } else {
          expect(a.shown_order).toContain(a.value);
          expect(a.chosen_position).toBe(a.shown_order.indexOf(a.value!));
          expect(a.response_time_ms).toBeGreaterThan(0);
          if (a.time_limit_ms) expect(a.response_time_ms).toBeLessThan(a.time_limit_ms);
        }
      }

      // The first reflex item expired; the others did not.
      expect(answers.find((x) => x.item_id === items[0].id)!.timed_out).toBe(true);
      expect(answers.filter((x) => x.timed_out)).toHaveLength(1);

      // All items answered; timed items in register order, statements mixed.
      expect(valid.map((x) => x.item_id).sort()).toEqual(items.map((i) => i.id).sort());
      const timed = (ids: string[]) => ids.filter((id) => items.find((i) => i.id === id)!.format !== "likert");
      expect(timed(valid.map((x) => x.item_id))).toEqual(timed(items.map((i) => i.id)));
      const statements = valid.map((x) => x.item_id).filter((id) => items.find((i) => i.id === id)!.format === "likert");
      expect(statements).not.toEqual(items.filter((i) => i.format === "likert").map((i) => i.id));
    });

    test("session without time limits: no time-out and no time limit in the data", async ({ page }) => {
      await page.goto("/test");
      await page.getByLabel(m("session.welcome.noTime")).check();
      await expect(page.getByText(prefix("session.welcome.phase1"))).toHaveCount(0);
      await expect(page.getByText(m("session.welcome.phase1NoTime"))).toBeVisible();
      await page.getByRole("button", { name: m("session.welcome.start"), exact: true }).click();
      await page.getByRole("button", { name: m("session.intro.1.button") }).click();
      await expect(page.getByRole("progressbar")).toHaveCount(0);
      await page.getByRole("button", { name: m("session.imageChoice.left") }).click();

      // Wait longer than the normal limit of 5 seconds: the question stays.
      const label = await heading(page);
      await page.waitForTimeout(5500);
      await expect(page.locator(".question-head span").first()).toHaveText(label);
      await page.getByRole("button", { name: m("session.imageChoice.right") }).click();
      await afterNextQuestion(page, label);

      const s = await storedSession(page);
      expect(s.time_limits).toBe(false);
      expect(s.answers[0].timed_out).toBe(false);
      expect(s.answers[0].time_limit_ms).toBeNull();
      expect(s.answers[0].response_time_ms).toBeGreaterThan(5000);
    });
  });
}

test("tapping after the time has run out does not overwrite the time-out", async ({ page }) => {
  const { m } = messages("en");
  await page.goto("/test");
  await page.getByRole("button", { name: m("session.welcome.start"), exact: true }).click();
  await page.getByRole("button", { name: m("session.intro.1.button") }).click();
  await page.getByRole("button", { name: m("session.imageChoice.left") }).click();
  const label = await heading(page);
  await afterNextQuestion(page, label);
  // Right after the time-out, tap twice quickly on the next item
  await page.getByRole("button", { name: m("session.imageChoice.left") }).click();
  await page.getByRole("button", { name: m("session.imageChoice.left") }).click({ trial: true }).catch(() => {});
  const s = await storedSession(page);
  expect(s.answers[0].timed_out).toBe(true);
  expect(new Set(s.answers.map((x: { item_id: string }) => x.item_id)).size).toBe(s.answers.length);
});
