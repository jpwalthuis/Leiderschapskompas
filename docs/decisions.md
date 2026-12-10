# Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-10-23 | Target use: development and coaching, not selection | Lower legal requirements; fits the purpose of the test |
| 2026-10-23 | Every question linked to construct, framework, sources and evidence on three levels | Owner requirement: no debate about whether a question measures what it claims to measure |
| 2026-10-23 | Archetypes only as interpretation, not measured | Empirical basis disputed; the validated archetype instrument (PMAI) is protected |
| 2026-10-23 | Masculine/feminine measured as agency/communion | Evidence-based form of the idea, independent of gender |
| 2026-10-23 | Conflict styles based on the dual concern model, own items | TKI items and name are protected |
| 2026-10-23 | Energy measured as need satisfaction and need frustration (self-determination theory) | Demonstrable relationship with vitality |
| 2026-10-23 | All access via licensed coaches | Owner's choice |
| 2026-10-23 | Group figures from n ≥ 10, group comparison only with demonstrated measurement invariance | Prevent re-identification; comparisons must be meaningful. The threshold is a design choice, not a legal standard |
| 2026-10-24 | Technology: web app (PWA) in TypeScript with Next.js, PostgreSQL in an EU region, R for psychometric analysis | Owner approved the proposal in the build plan |
| 2026-10-24 | Only participants in the EU, main market the Netherlands | Owner's choice. One privacy regime (GDPR) and EU storage; no PDPL, no ISIC; the UK and Switzerland are out of scope |
| 2026-10-24 | Versions: Next.js 16.3.8, React 19.2.8, Vitest 3.2.4, Node 22 | Latest non-deprecated versions that are at least two weeks old; Next.js 15.5.4 is flagged by the publisher with a security vulnerability |
| 2026-10-24 | Item register checked in CI against hard rules 1, 2, 8 and 9 | A question without rationale or with a brand name cannot be merged |
| 2026-10-24 | Languages: Dutch, English later; no Arabic | Owner's choice; follows from the restriction to the EU |
| 2026-10-24 | Brand check: abbreviations (TKI, PMAI, MBTI, DUTCH) only in capitals, names regardless of case | Otherwise the ordinary English word "Dutch" would wrongly be blocked in a future English version |
| 2026-10-25 | Storage behind one interface (`SessionStore`, at the time `AfnameOpslag`); phase 1 stores in the browser, phase 4 adds the database | The demo session works without an account and without a server; can be swapped later without touching the test engine |
| 2026-10-25 | Scoring version `ongescoord` (unscored) until phase 2 (replaced by 1.0.0, see below) | Rule 10 requires a scoring version per answer; this makes it recognisable which sessions still need to be scored |
| 2026-10-25 | Option order random per session and per item (dilemmas included), reproducible from a seed; the statement scale stays 1 to 5 | Prevents order effects; the shown order is recorded per answer |
| 2026-10-25 | Response time starts after two animation frames; for timed questions only the first answer counts | The clock only runs once the question is actually visible; double-tapping or tapping after the time-out changes nothing |
| 2026-10-25 | Extra field `interrupted` per answer: the screen lost focus while the question was open | The response time of such an answer is unreliable; needed for the quality indicators in phase 2 |
| 2026-10-25 | End-to-end tests at phone size (Pixel 7) and an approximation of an unfolded foldable phone (900 × 1000) | Hard rule 18; the foldable size is an approximation, not an exact device size |
| 2026-10-25 | Session without time limits possible; the reflex and pressure scores then lapse (hard rule 5 extended) | Owner approved. Accessibility for people who need more time, without showing invalid scores. The coach sets it per invitation (phase 4); a checkbox in the demo |
| 2026-10-25 | Going back to the previous question only within the statements; a revision is a new attempt, the latest counts (hard rule 10 extended) | Owner approved. For timed questions, going back would invalidate the measurement; the raw data stays complete, including the revisions |
| 2026-10-25 | The owner of the test is Ekana; the app follows the house style of ekana.nl | Owner's choice |
| 2026-10-25 | Colours sampled from a screenshot of ekana.nl: orange #D8894E, orange fill #D78236 / #C96B2A, light grey #F2F2F2, text grey #6D6D6D, grey buttons #737373; typeface Cardo | No official style guide available; to be replaced by the official values as soon as Ekana supplies them |
| 2026-10-25 | Brand orange decorative only; for text and controls, darker shades of the same orange (#9F5823 text, #C96B2A bars and focus) | #D8894E reaches 2.5:1 on light grey, below the WCAG requirement of 4.5:1 for text and 3:1 for controls |
| 2026-10-25 | Cardo for headings, question texts and main buttons; system font for small control text | Cardo is the typeface of ekana.nl; on a phone, small text reads better in a sans-serif |
| 2026-10-25 | Cardo is bundled with the app (npm package @fontsource/cardo, OFL licence), not loaded from Google | No request to Google for every participant; fits the app's GDPR approach |
| 2026-10-25 | Ekana is also the licensor: coaches get their licence from Ekana | Confirmed by the owner |
| 2026-10-26 | Item bank v2 after feedback from the owner ("too superficial", "outcome can be inferred from the questions", "too little time to read") | See the rows below; feedback recorded by voice on 2026-10-26 |
| 2026-10-26 | At least three statements per scale (agency, communion and extraversion six); 63 statements in total | One statement per scale does not give a reliable score; resolves the open question from phase 2 |
| 2026-10-26 | New scales thinking style (rational, experiential) and perceiving (openness: intuitive versus factual) | Owner's wish: rational, feeling, factuality and intuition. Measured via evidence-based dimensions (Pacini & Epstein 1999; Witteman et al. 2009; McCrae & Costa 1989), not as Jungian types |
| 2026-10-26 | Statements mixed per session, never two from the same scale in a row, without a fixed pattern | The outcome must not be inferable from order or grouping |
| 2026-10-26 | Time limit for dilemmas and vignettes derived from reading time: words / 238 per minute × reading factor + 3 s | Earlier limits were partly below the pure reading time (vignette 3: 9 s for 16 s of text). 238 wpm: Brysbaert 2019. Reading factor dilemma 1.5; vignettes 1.6 → 1.15 so that the pressure keeps rising |
| 2026-10-26 | Image choice from 2 to 3 seconds | Owner feedback: too fast. Design choice, to be tested in the pilot |
| 2026-10-26 | Vignettes: first the most likely reaction (timed), then the least likely (without time limit) | More information per scenario (best-worst, Louviere et al. 2015); matches the preference-and-rejection method the owner is familiar with |
| 2026-10-26 | Timed items get a new item version (image choice, dilemma, vignette: version 2); scoring version 1.1.0 | Rules 9 and 10: old and new sessions remain distinguishable |
| 2026-10-26 | Prototype: "show rationale" is off by default | With the rationale on, the construct appears under every question, which makes the outcome predictable |
| 2026-10-26 | Standalone demo of the real app (`npm run demo`) | The owner can try the real session while there is no hosting yet |
| 2026-10-26 | Image choice (reflex): 5 seconds instead of 3 (image choice version 3) | Owner's choice: more time to really see the image. New item version under rule 9 |
| 2026-10-26 | Card exercise as test phase 4 (Reflection): eight archetype cards of our own design, first and second preference, first and second rejection, without time limit | Owner's wish (preference and rejection on images). Construct `experimental`, so never scored (rule 2); rule 3 amended so that the exercise may be used as conversation material. Scoring version 1.2.0 passes the choices through unchanged as interpretation |
| 2026-10-26 | No questions or material from ACT in Actie | The questionnaires mentioned measure psychological flexibility (ACT), contain no archetypes and are not free for commercial use |
| 2026-10-26 | Test length roughly 12 to 15 minutes | Owner approved |
| 2026-10-26 | Chosen cards get a thicker border and a label, not a coloured background | On a tinted background, text in the light theme does not reach 4.5:1 (rule 18) |
| 2026-10-26 | Report content in a pure module (`src/report`): sections with blocks, all text as translation keys | Rules 19 and 20; this makes rules 3 to 7 testable on the content, independent of the rendering |
| 2026-10-26 | Interpretation in words: below 35 low, 35 to 65 inclusive middle, above 65 high; reflex mentioned at a difference of more than 20 points; energy source at satisfaction above 65, energy drain at frustration above 50 | Taken over from the prototype; thresholds are constants in the code and appear in the coach report under "Interpretation rules" |
| 2026-10-26 | Debrief question at a difference of 30 points or more between rational and feeling, and for card choices that do not match the measured balance | New components since item bank v2 and the card exercise; conversation material for the coach only, not a score |
| 2026-10-26 | For the interpretation based on the measured balance, the report names our own cards from that pool, not the twelve archetypes from the prototype | One set of images in test and report, our own design (rule 8) |
| 2026-10-26 | Chart colours: orange and blue as separate tokens per theme, validated with the dataviz validator; every value is also shown as a number | The brand orange as UI accent fails the chart checks in the dark theme; colour never carries the meaning alone |
| 2026-10-26 | On a phone, tables become stacked rows with labelled values | Wide tables were cut off or scrolled sideways (rule 18) |
| 2026-10-26 | In the demo, the participant report and coach report are both visible, with an explanation | Roles and consent follow in build phase 4 |
| 2026-10-26 | Item bank v3: rational, feeling, intuition and realism as four separate scales (scoring version 1.3.0). Openness is split: O1, O2 to intuition, O3, O4 to realism (new item versions), plus O5 to O8 new | Owner's choice. Intuition supported by Pretz et al. (2014) and Big Five openness. Realism as a separate scale has less support (construct moderate); the pilot tests whether both scales hold up |
| 2026-10-26 | Card exercise version 2: photos from the owner instead of emblems; Connector replaced by Rebel (agentic pool) | Owner's choice: the eighth photo did not suit Connector. Consequence: one communal card (Caregiver) against five agentic ones |
| 2026-10-26 | Report: a chart per component (position, axis, balance, compass, values circle, pressure curve) and a block "What this could mean" with a reflection question | Owner's wish: more visuals and more interpretation. All interpretation stays cautiously worded ("could") |
| 2026-10-26 | The values circle shows only the place in the person's own rank order, not strength | Rule 7 |
| 2026-10-26 | Coach report: reading guide at the top and, per component, an expandable explanation (what it measures, theory, how to read it) | Owner's wish |
| 2026-10-26 | Test on all translation texts against names of existing instruments | Rule 8 applied only to items; coach texts also name sources |
| 2026-10-26 | Track behind bars lighter (own token), so that both chart colours reach at least 3:1 against it | Rule 18 |
| 2026-10-26 | The coach report shows the same charts as the participant report, always above the table | Owner feedback: no visuals were visible in the coach report. Standard: every component with scores begins with the chart in both reports; tables are detail. Recorded in a test |
| 2026-12-10 | Code, identifiers, documentation and data fields moved to English; English is the default UI language, Dutch is kept and shown for Dutch browsers. Legacy register blocks (values, conflict styles, archetype interpretation from the prototype) removed. | Owner's request to work in English and prepare a KSA version; the legacy blocks were unused and listed outdated archetypes. |
| 2026-12-10 | Scoring version 2.0.0: field names of the score profile in English, scores identical | Rule 10: a session records which scoring produced it. Checked against the output of 1.3.0 for five sample variants: same numbers, same Dutch report text |
| 2026-12-10 | Item register schema 3: English field names, participant texts per language (`{en, nl}`); the itemset version prefix becomes `s3`, the hash stays the same | Item ids and versions did not change, so the hash did not either. Dutch item texts are unchanged and keep their version; the English texts are new (rule 9) |
| 2026-12-10 | A session records the language it was taken in; the reading-time limit of a vignette is computed from the text in that language | English and Dutch texts differ in length. The report is stored as translation keys and is rendered in the reader's language, not the session's |
| 2026-12-10 | The mixing salt for statements stays `stellingen` (Dutch) | Changing it would change the shown order of sessions that already exist |
| 2026-12-10 | The prototype (`prototype/leiderschapskompas.html`) stays in Dutch, as a frozen reference | Throwaway code that is not reused; the app has overtaken it. Open question for the owner: translate it or retire it |
| 2026-12-10 | End-to-end tests run every flow in English and in Dutch and take their expected texts from the message files | Rule 19; a text change does not break the tests, a missing translation does |
