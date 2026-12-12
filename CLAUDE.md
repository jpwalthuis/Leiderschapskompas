# Leiderschapskompas

Digital test that maps personality, leadership and drivers, with a report for the participant, an extended report and dashboard for the coach, and an anonymised benchmark. The owner of the test is Ekana (ekana.nl); the app follows Ekana's house style. Coaches use the test under a licence from Ekana. There is no direct access for commissioning organisations or employers. The test is only for participants in the EU, with the Netherlands as the main market.

Read before you start:
- `docs/build-plan.md`: phases, order and definition of done per phase.
- `docs/data-model.md`: tables, roles and privacy rules.
- `docs/glossary.md`: Dutch terms used earlier and their English names in the code.
- `content/item-register.json`: all questions with construct, framework, sources and evidence level. This is the source of truth for the content.
- `prototype/leiderschapskompas.html`: clickable prototype (test flow, reports, coach dashboard). Its behaviour and texts are authoritative; the code is throwaway code and is not reused.

## Hard rules

These rules apply to every change. A change that breaks one of them is not merged.

### Content and measurement
1. Every question is in the item register with construct, theoretical framework, at least one source and an evidence rating on three levels: construct, method, item (`strong`, `moderate`, `experimental`, `new`). A CI test fails if an item lacks any of these fields.
2. A component whose construct is not `strong` or `moderate` is never scored as a measurement. At most it may appear as a flagged interpretation in a report.
3. Archetypes are not measured. They appear only as an interpretation layer, and are labelled as such in the UI. Two forms are allowed: derived from the measured agency/communion balance, and the card exercise (the participant's own choice: first and second preference, first and second rejection) as material for the coach's conversation. Card choices are never scored, never converted to a scale and never compared between people or groups.
4. Masculine/feminine is measured as agency/communion and always explained as such: independent of gender.
5. The reflex measurement (phase 1, fast image choice) is `experimental`. Show it only next to the self-image on the same construct, never as a separate result. If a session was taken without time limits (a coach setting, for people who need more time), the reflex and pressure scores lapse and the report shows them as not available.
6. No norm scores or percentiles until there are norm data from the pilot. Until then, 0-100 is the position on the answer scale, and this is stated with every score.
7. Forced-choice blocks are scored with Thurstonian IRT in production. Until that scoring exists, those scores are ipsative and the report may only show the rank order within the person.
8. No items, names or brands of existing instruments: no TKI, Thomas-Kilmann, PMAI, MBTI or DUTCH items. We may use the models, in our own wording.
9. Items are versioned. A changed text is a new item version, never an overwrite.

### Data and privacy
10. For every answer, always store: item ID, item version, raw value, response time in ms, shown order, and the scoring version. Scores must be recalculable after every scoring change. Only statements may be revised; a revision is a new attempt alongside the earlier ones, which are kept. The latest attempt counts.
11. Identity (name, email) is held in a separate, encrypted store and is linked only via a pseudonym ID. Analysis and benchmark code never gets access to that store.
12. Background characteristics come from fixed lists (ISCO-08, NACE Rev. 2.1, ISCED, ISO 3166-2) with the version of the list. No free text. They belong to the session, not to the person.
13. No special categories of personal data (Article 9 GDPR): no ethnicity, religion, health. Gender is optional and has the option "prefer not to say".
14. Two separate consents: sharing the report with the coach, and inclusion in the benchmark. Without benchmark consent, a session does not count there. Withdrawal must always be possible.
15. Group figures only at n ≥ 10, enforced server-side, including for combined filters. The UI does not merely hide it; the API does not deliver it.
16. A group comparison on means only if measurement invariance for that group variable has been demonstrated (status in the `invariance_study` table). Otherwise counts only.
17. No real participant data in this repository, in tests or in development environments. Use synthetic data (see the generator in the prototype).

### Technology
18. Mobile first. The app must work well on a phone and on an unfolded foldable phone. Colours come from the tokens in `src/app/globals.css` (Ekana house style) and meet WCAG contrast: 4.5:1 for text, 3:1 for controls and graphical elements. The brand orange itself is too light for text and is decorative only.
19. The UI is available in English and Dutch. English is the default; Dutch is shown when the browser's preferred language is Dutch. All UI text lives in translation files (`src/i18n/messages/en.json` and `src/i18n/messages/nl.json`), and every key must exist in both. Participant-facing item texts are stored per language in the item register.
20. Scoring is a pure, tested module with no database or UI dependencies.
21. Every phase in the build plan ends with working tests. For scoring and privacy rules, write the test first.

## Working practice
- Work phase by phase from the build plan, in a separate branch, and finish with a pull request.
- When in doubt about a content or legal choice: do not decide it yourself, but put it as an open question in the PR description.
- Record new design decisions in `docs/decisions.md` (date, decision, reason).
- Code, identifiers, comments, commit messages and documentation are in English. Dutch appears only as translated content (`nl.json` and the `nl` texts in the item register).

## Next.js
@AGENTS.md
