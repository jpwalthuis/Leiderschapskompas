# Leadership Compass

Digital test that maps personality, leadership and drivers, with a report for the participant, an extended report and dashboard for the coach, and an anonymised benchmark. The product name is Leadership Compass, in every language. The owner of the test is xlrAID (xlraid.org; always written xlrAID); the app follows the xlrAID house style. Coaches use the test under a licence from xlrAID. There is no direct access for commissioning organisations or employers. The test is offered in Saudi Arabia only.

Read before you start:
- `docs/build-plan.md`: phases, order and definition of done per phase.
- `docs/data-model.md`: tables, roles and privacy rules.
- `docs/ksa-compliance.md`: what Saudi data protection law (PDPL) asks of the product, where the build meets it, and the open legal questions.
- `docs/glossary.md`: Dutch terms used earlier and their English names in the code.
- `content/item-register.json`: all questions with construct, framework, sources and evidence level. This is the source of truth for the content.
- `prototype/leiderschapskompas.html`: clickable prototype (test flow, reports, coach dashboard). Its behaviour and texts are authoritative; the code is throwaway code and is not reused.

## Hard rules

These rules apply to every change. A change that breaks one of them is not merged.

### Content and measurement
1. Every question is in the item register with construct, theoretical framework, at least one source and an evidence rating on three levels: construct, method, item (`strong`, `moderate`, `experimental`, `new`). A CI test fails if an item lacks any of these fields.
2. A component whose construct is not `strong` or `moderate` is never scored as a measurement. At most it may appear as a flagged interpretation in a report.
3. Archetypes are not measured. They appear only as an interpretation layer, and are labelled as such in the UI. The cards show roles from the heritage of the Arabian Peninsula; they are roles, not virtues, and never religious. Two forms are allowed: derived from the measured agency/communion balance, and the card exercise (the participant's own choice: first and second preference, first and second rejection) as material for the coach's conversation. Card choices are never scored, never converted to a scale and never compared between people or groups.
4. Masculine/feminine is measured as agency/communion and always explained as such: independent of gender.
5. The reflex measurement (phase 1, fast image choice) is `experimental`. Show it only next to the self-image on the same construct, never as a separate result. If a session was taken without time limits (a coach setting, for people who need more time), the reflex and pressure scores lapse and the report shows them as not available.
6. No norm scores or percentiles until there are norm data from the pilot. Until then, 0-100 is the position on the answer scale, and this is stated with every score.
7. Forced-choice blocks are scored with Thurstonian IRT in production. Until that scoring exists, those scores are ipsative and the report may only show the rank order within the person.
8. No items, names or brands of existing instruments: no TKI, Thomas-Kilmann, PMAI, MBTI or DUTCH items. We may use the models, in our own wording.
9. Items are versioned. A changed text is a new item version, never an overwrite: the earlier text goes into `history` in the item register.

### Data and privacy
10. For every answer, always store: item ID, item version, raw value, response time in ms, shown order, and the scoring version. Scores must be recalculable after every scoring change. Only statements may be revised; a revision is a new attempt alongside the earlier ones, which are kept. The latest attempt counts.
11. Identity (name, email) is held in a separate, encrypted store and is linked only via a pseudonym ID. Analysis and benchmark code never gets access to that store. All personal data is stored and processed inside the Kingdom of Saudi Arabia. No transfer abroad, including remote access from abroad, without a recorded legal basis under the PDPL.
12. Background characteristics come from fixed lists (Saudi Standard Classification of Occupations, the Saudi national classification of economic activities, ISCED, ISO 3166-2:SA) with the version of the list. No free text. They belong to the session, not to the person.
13. No sensitive data as defined in the Saudi Personal Data Protection Law (PDPL): no racial or ethnic origin, no religious, intellectual or political belief, no health, criminal, biometric or genetic data. No nationality. Gender is optional and has the option "prefer not to say". The test is not a clinical instrument and no report gives a diagnosis. Adults only: registration requires confirmation of age 18 or older.
14. Two separate consents: sharing the report with the coach, and inclusion in the benchmark. Each consent is explicit and is stored with time, wording version and language. Without benchmark consent, a session does not count there. Withdrawal must always be possible and as easy as giving consent.
15. Group figures only at n ≥ 10, enforced server-side, including for combined filters. The UI does not merely hide it; the API does not deliver it.
16. A group comparison on means only if measurement invariance for that group variable has been demonstrated (status in the `invariance_study` table). Otherwise counts only.
17. No real participant data in this repository, in tests or in development environments. Use synthetic data (see the generator in the prototype).

### Technology
18. Mobile first. The app must work well on a phone and on an unfolded foldable phone. Colours come from the tokens in `src/app/globals.css` (xlrAID house style, taken from the xlrAID web brand kit; no colour outside the kit) and meet WCAG contrast: 4.5:1 for text, 3:1 for controls and graphical elements. Orange is punctuation only, the gradient carries the primary button only, and the wordmark is the supplied bitmap, never set in a typeface. Jade and orange are too light for text or controls on light surfaces.
19. English is the reference language: the default in the UI and the version the scores are pooled to. Arabic (right to left) or Dutch is shown when the browser prefers it, and the participant can switch language on the first screen. The Arabic text was written by the owner's AI translation agent and no native speaker has reviewed it yet (the translator's notes and open points are in `content/translations/ar-notes.md`): it is a draft until that review is recorded in `docs/decisions.md`. All UI text lives in translation files (`src/i18n/messages/`), and every key must exist in every language. Arabic is never edited by hand in those files: change `content/translations/ar.json` and run `node scripts/i18n/import.mjs ar content/translations/ar.json`. Layout uses logical CSS properties (inline-start, inline-end), never left and right, except where a chart must keep its direction. Participant-facing item texts are stored per language in the item register. Every session records the language it was taken in.
20. Scoring is a pure, tested module with no database or UI dependencies.
21. Every phase in the build plan ends with working tests. For scoring and privacy rules, write the test first.

## Working practice
- Work phase by phase from the build plan, in a separate branch, and finish with a pull request.
- When in doubt about a content or legal choice: do not decide it yourself, but put it as an open question in the PR description. Legal questions also go into `docs/ksa-compliance.md`.
- Record new design decisions in `docs/decisions.md` (date, decision, reason).
- Code, identifiers, comments, commit messages and documentation are in English. Dutch appears only as translated content (`nl.json` and the `nl` texts in the item register).

## Next.js
@AGENTS.md
