# Build plan

Status: adopted on 2026-10-24. One pull request per phase.

## Technology

Approved by the owner on 2026-10-24.

| Component | Choice | Reason |
|---|---|---|
| App | Web app (PWA) in TypeScript, Next.js | One codebase for phone and laptop, no app store needed |
| Database | PostgreSQL in a cloud region inside Saudi Arabia | A relational model fits this data model; in-Kingdom storage for the PDPL (see `docs/ksa-compliance.md`, row 13) |
| Identity store | Separate database or schema with its own key | Hard rule 11 |
| Scoring | Pure TypeScript module with unit tests | Hard rule 20 |
| Psychometric analysis | R scripts in `analyse/` (lavaan for CFA and invariance, thurstonianIRT for forced choice) | Common, verifiable packages |
| Hosting | Open: a provider with a region inside Saudi Arabia. The earlier proposal (Scalingo, Paris) lapsed with the move to Saudi Arabia | In-Kingdom storage and processing, ISO 27001, written processing contract, preview version per pull request |

Participants in Saudi Arabia only. All storage and processing inside the Kingdom; registration accepts residents of Saudi Arabia aged 18 or older.

## Phases

### Phase 0: Foundation
- Project structure, linting, test runner, CI.
- CI test on the item register (hard rule 1): every item has construct, framework, source and evidence on three levels.
- Done when: CI runs green on an empty app with the validated item register.

### Phase 1: Item bank and test engine
- Item register as versioned data, loaded into the app.
- Test flow in three phases as in the prototype: practice round, timed image choice (2 s), statements, dilemmas (8 s), pressure vignettes (15, 12, 9, 7 s, with options dropping out).
- Random left/right position and option order, recorded per answer.
- Storage per answer: hard rule 10.
- Works without an account for a demo session, with synthetic storage.
- Done when: a complete session on a phone succeeds and all answers are stored with response time and versions.

### Phase 2: Scoring
Status: built (PR fase-2/scoring), scoring version 1.0.0.
- Pure module: agency, communion, extraversion (with reversed items), basic needs (satisfaction and frustration separately), conflict strategies at rest and under pressure, values rank order, reflex indication.
- Scoring uses the valid answers: per item, the latest attempt.
- Session without time limits: reflex indication and conflict under pressure get the status "not available" (hard rule 5).
- Quality indicators: time-outs, responses under 300 ms, straight-line answer pattern, too few valid reflex choices, interrupted questions, number of revisions.
- Scoring version in every result.
- Done when: unit tests cover every scale, including missing answers and time-outs, and results match the prototype on the sample answers.

### Phase 3: Reports
Status: built (PR rapporten).
- Participant report and coach report as in the prototype, including the section "what this report does not say".
- Evidence levels visible in the coach report.
- Card exercise (test phase 4) in the coach report as conversation material, labelled as interpretation: the chosen cards with their qualities, next to the measured agency/communion balance. No score, no comparison.
- Done when: both reports render at phone width and in light and dark themes.

### Phase 4: Accounts, roles and consent
- Roles: administrator (us), licensee, coach, participant.
- The coach invites a participant via a link and can switch off the time limits per invitation; the participant always sees their own report.
- Two consents (hard rule 14), with withdrawal.
- Identity store kept separate (hard rule 11).
- Done when: tests prove that a coach sees only their own clients and that nothing is shared without consent.

### Phase 5: Registration and background characteristics
- Registration form with fixed lists (hard rule 12): occupation (Saudi Standard Classification of Occupations 2020), sector (Saudi national classification of economic activities), leadership level, number of employees, year of birth with confirmation of age 18 or older, region (ISO 3166-2:SA), education (ISCED), gender optional. No nationality until the owner and counsel decide.
- Profile snapshot per session.
- Done when: no free-text field for background characteristics exists.

### Phase 6: Dashboard
- Coach view: own clients, filters, group profile per engagement from n ≥ 10.
- Benchmark across all licensees, only with benchmark consent, from pre-computed aggregates.
- Threshold and invariance status enforced server-side (hard rules 15 and 16).
- Done when: tests prove that no API route returns a group below 10, not even via combined filters.

### Phase 7: Privacy functions and licence
- Access, export and deletion by the participant.
- Retention periods and automatic clean-up.
- Audit log of who viewed which data.
- Licence management: term, number of sessions.
- Input for the DPIA and the data processing agreement (legal text is outside the code).

### Phase 8: Pilot and validation
- Export of pseudonymised answer data for analysis.
- R scripts: item analysis, reliability, CFA, measurement invariance per group variable, Thurstonian IRT scoring.
- Update results in the item register (evidence level `item`) and the `invariance_study` table.
- Done when: the analysis runs reproducibly on a synthetic dataset.

## Outside the code
- Psychologist or psychometrician for item revision and pilot design.
- Design and licensing of the images for phase 1.
- Legal review by Saudi-qualified counsel: the open questions in `docs/ksa-compliance.md`, roles under the PDPL, impact assessment, licence terms.
- Arabic: translation with review, right-to-left layout, Arabic privacy notice and consent texts.
