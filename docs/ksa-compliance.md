# Saudi Arabia: data protection requirements

The Leadership Compass is offered in Saudi Arabia only. This file lists what Saudi data protection law asks of the product and where the build meets it. It is a working register for the engineering team, written on 2026-12-12 from public sources. It is not legal advice: a Saudi-qualified lawyer must confirm it before go-live, against the official Arabic texts.

## The rules that apply

| Instrument | Status on 2026-12-12 |
|---|---|
| Personal Data Protection Law (PDPL), Royal Decree M/19 of 2021, amended 2023 | In force since 14 September 2023; enforced since 14 September 2024 |
| Implementing Regulation of the PDPL (September 2023 text) | In force |
| Regulation on Personal Data Transfer outside the Kingdom | In force |
| Draft amendments to the Implementing Regulation, published by SDAIA on 6 October 2026 | Not in force. Consultation closed on 5 November 2026. No adoption found as of 27 November 2026. Would take effect 60 days after publication in the Official Gazette |

The regulator is the Saudi Data and AI Authority (SDAIA). The law applies to any processing of personal data that takes place in the Kingdom, and to processing of data of people residing in the Kingdom by a party abroad.

Because the draft amendments may be adopted during the build, the product is designed to meet both the rules in force and the draft where they differ. Those places are marked "draft".

## Requirements and how the product meets them

| # | Requirement | Source | In the product |
|---|---|---|---|
| 1 | Consent is freely given, specific, documented, and separate for each purpose. It is explicit for sensitive data. | PDPL Art. 5; Regulation Art. 11 | Two separate consents: sharing the report with the coach, and inclusion in the benchmark (hard rule 14). Each is stored with time, wording version and language. |
| 2 | Withdrawing consent is as easy as giving it. Processing then stops without undue delay. | PDPL Art. 5; Regulation Art. 12 | Withdrawal in the participant's own screen, per consent. Withdrawal of benchmark consent removes the session from the benchmark. |
| 3 | A privacy policy is published before any data is collected. | PDPL Art. 12 | Shown before registration. Draft: the policy is in the language customarily used with the data subjects, which commentators read as Arabic for most organisations. Plan an Arabic privacy notice even before the Arabic test exists. |
| 4 | At collection the participant is told the legal basis and purpose, which data is mandatory, who receives it, whether it leaves the Kingdom, and their rights. | PDPL Art. 13 | Registration screen and consent texts. To be written; legal review of the wording. |
| 5 | Data is limited to what the purpose needs. | PDPL Art. 11 | Background characteristics from fixed lists only, no free text (hard rule 12). |
| 6 | Sensitive data needs explicit consent and triggers an impact assessment. Sensitive data is data revealing racial or ethnic origin, or religious, intellectual or political belief; security and criminal data; biometric and genetic data used for identification; health data; and data showing that a parent is unknown. | PDPL Art. 1; Regulation Art. 11, 25 | None of these is collected (hard rule 13). **Open legal question:** the law's definition of health data covers a person's physical, mental or psychological condition. The test describes personality and leadership preferences and is not a clinical instrument, but counsel must confirm that its results are not health data. The reports state that the test gives no diagnosis. |
| 7 | Rights of the participant: to be informed, to access, to get a copy, to correct, to have data destroyed. Requests are answered within 30 days, extendable by 30 with notice. Draft: no answer within the period counts as a refusal, and the participant may then complain to SDAIA. | PDPL Art. 4; Regulation Art. 3 to 8 | Participant role: own report, own data, export and deletion. A request log with received and answered dates. |
| 8 | Data is destroyed when the purpose ends, unless it can no longer identify anyone. | PDPL Art. 18; Regulation Art. 8, 9 | Retention periods per table (to be set). Benchmark aggregates hold no identity. Anonymisation must make re-identification impossible; the n ≥ 10 rule (hard rule 15) supports this. |
| 9 | Research and statistics may proceed without consent only if people are not identified. | PDPL Art. 27; Regulation Art. 30 | The benchmark asks for consent anyway and works on pseudonymised data without access to the identity store (hard rule 11). |
| 10 | A breach that may harm the data or the person is reported to SDAIA within 72 hours, and to the people affected without undue delay. Draft: every breach is reported within 72 hours, whether or not harm is likely. | PDPL Art. 20; Regulation Art. 24 | Incident procedure with a 72-hour clock, written to the draft standard. To be written before go-live. |
| 11 | A written record of processing activities is kept during processing and for five years after. | Regulation Art. 33 | To be written before go-live; lives outside this repository. |
| 12 | An impact assessment is needed for, among others, sensitive data, linking of datasets, and new technologies. Draft adds automated decisions and data of minors. | PDPL Art. 22; Regulation Art. 25 | An impact assessment is done before go-live. The test makes no automated decision about a person: the report is material for a conversation with a coach. |
| 13 | Storage inside the Kingdom. In force: no general requirement; transfers abroad are allowed under PDPL Art. 29 and the Transfer Regulation (adequate protection, or safeguards such as standard contractual clauses, with a risk assessment in some cases; remote access from abroad counts as a transfer). Draft Art. 23: personal data is stored within the Kingdom. | PDPL Art. 29; Transfer Regulation; draft Art. 23 | All storage and processing in a cloud region inside the Kingdom. No transfer abroad, including remote access by support staff, without a recorded legal basis. Provider not yet chosen. |
| 14 | Registration in the National Register of Controllers. Draft: mandatory for controllers whose core activity is processing personal data, who process sensitive data, or who transfer data abroad. | SDAIA register rules; draft Art. 34 | **Open legal question:** who registers (the test owner, each coach, or both). |
| 15 | A data protection officer is required for, among others, regular and systematic monitoring and core processing of sensitive data. | Regulation Art. 32; SDAIA rules for appointing a DPO | **Open legal question:** depends on the answer to row 6. Name a responsible person in any case. |
| 16 | A person without full legal capacity cannot consent; a legal guardian acts for them. | Regulation Art. 11, 13 | Adults only. Registration asks for confirmation of age 18 or older; year of birth is checked. |
| 17 | Direct marketing needs prior consent and an opt-out. | PDPL Art. 25, 26; Regulation Art. 28, 29 | No marketing use of participant data. |
| 18 | Penalties: up to two years' imprisonment or a fine of up to SAR 3 million for disclosing sensitive data with intent to harm or for personal gain; a warning or a fine of up to SAR 5 million for other violations, which can be doubled on repetition. | PDPL Art. 35, 36 | For information. |

## Roles

The PDPL uses the terms controller and processor.

- **Coach**: controller for the data of their clients.
- **Test owner, for the coach report**: processor on behalf of the coach, under a written contract in the licence.
- **Test owner, for the benchmark**: controller, with the participant's separate consent.

This allocation needs legal review, together with the question of which entity is the test owner in the Kingdom.

## Background characteristics

Fixed lists that fit Saudi Arabia (hard rule 12):

- Occupation: Saudi Standard Classification of Occupations (SSCO), 2020 edition, published by the General Authority for Statistics and built on ISCO-08.
- Sector: the National Classification for the Economic Activities published by the General Authority for Statistics, built on ISIC Revision 4.
- Education: ISCED 2011.
- Region: ISO 3166-2:SA (the thirteen regions).

Nationality is not collected. **Open question for the owner:** Saudi or non-Saudi is an important distinction in the Saudi labour market and would be useful in the benchmark, but it sits close to origin. Decide with counsel.

## Open legal questions, in order of weight

1. Are the test results health data under the PDPL (row 6)? The answer decides consent wording, the impact assessment, registration and the need for a data protection officer.
2. Which entity is the test owner in the Kingdom, and does it need a commercial registration there to license coaches?
3. Who registers with SDAIA (row 14)?
4. Must the privacy notice and consent texts be in Arabic from day one (row 3)?
5. May nationality (Saudi or non-Saudi) be asked?
6. Do sector rules apply when the client of a coach is a government body or a regulated company (for example, the National Cybersecurity Authority's controls)?

## Sources

- PDPL, English text: https://misa.gov.sa/app/uploads/2025/08/PersonalDataProtectionLaw.pdf
- Implementing Regulation, summary with article numbers, verified by its publisher on 20 October 2026: https://www.wadiraksa.com/instrument/implementing-regulation
- Draft amendments of 6 October 2026, Clyde & Co, 8 October 2026: https://www.clydeco.com/en/insights/2026/10/sdaia-publishes-draft-amendments-to-the-pdpl
- Status of the draft on 27 November 2026: https://www.grcvantage.com/web/blog/pdpl-implementing-regulation-amendments-2026
- Transfers and territorial scope, Chambers Data Protection & Privacy 2026, Saudi Arabia: https://chambers.com/practice-guides/guides/data-protection-privacy-2026/saudi-arabia/law-and-practice
- Classifications, General Authority for Statistics: https://stats.gov.sa/en/classification

Two points in this file rest on the law as generally reported and could not be read in an official text during this review: the full list in the definition of sensitive data, and the wording of the definition of health data. Both are part of legal question 1.
