# Data model

Status: proposal, derived from the prototype (tab "Data model and roles" in the coach dashboard).

## Tables

| Table | Fields (core) | Note |
|---|---|---|
| licensee | id, practice_name, licence_type, term, country | |
| coach | id, licensee_id, certification_date, certification_version | |
| engagement | id, coach_id, commissioning_organisation, sector_code, sector_list_version, start_date | The commissioning organisation gets no access |
| participant | pseudonym_id, coach_id | No name or email |
| identity | pseudonym_id, name, email | Separate, encrypted store; only the participant and their own coach |
| session | id, pseudonym_id, engagement_id, date, itemset_version, scoring_version, seed, time_limits (on/off) | Time limits off: reflex and pressure scores lapse |
| profile_snapshot | session_id, isco_code, isco_version, sector_code, sector_list_version, leadership_level, employee_count, birth_year, country, region (ISO 3166-2), isced, gender (optional) | Per session, not per person |
| answer | session_id, item_id, item_version, attempt, response_format (single, most_least, sort, confidence), value, confidence (judgment tasks only: 25, 50, 75 or 100), confidence_response_time_ms, least, sort (prefer[2], reject[2]; card exercise only), response_time_ms, least_response_time_ms, time_limit_ms, shown_order, chosen_position, timed_out, interrupted, scoring_version, recorded_at | Raw data, never overwritten |
| score | session_id, construct, value, margin, scoring_version | Recalculable from `answer` |
| item | id, version, texts per language, construct, framework, sources, evidence_construct, evidence_method, evidence_item | Populated from `content/item-register.json` |
| consent | session_id, purpose (coach_report, benchmark), given_at, withdrawn_at | |
| invariance_study | group_variable, construct, level (configural, metric, scalar, partial), n, date | Determines what the benchmark shows |
| benchmark_aggregate | group_variable, group_value, construct, n, mean, interval, computed_at | Only n ≥ 10 and only with benchmark consent |

## Roles under the Saudi Personal Data Protection Law (PDPL)

- **Coach**: controller for the data of their clients (test, report, debrief).
- **Us, for the coach report**: processor on behalf of the coach. Written processing contract included in the licence.
- **Us, for the benchmark**: controller, because the data is used for our own purpose. Legal basis: separate, explicit consent from the participant.
- Pseudonymised data remains personal data. The benchmark never gets access to `identity`.
- Participants in Saudi Arabia only, adults only; storage and processing inside the Kingdom. One privacy regime: the PDPL and its regulations. See `docs/ksa-compliance.md`.

A legal review of this allocation of roles is required before go-live.

## Access per role

| Role | Sees |
|---|---|
| Participant | Own report, own data, export and deletion |
| Coach | Own clients individually (after consent), group profile per engagement from n ≥ 10, benchmark |
| Licensee | Coaches and licence usage, no client data |
| Administrator (us) | Licences, item register, aggregates; no identity store |
