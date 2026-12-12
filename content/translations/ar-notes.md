# Leadership Compass: Arabic translation notes

Job: 2026-12-12-leadership-compass-ar · Source: source.json (751 entries, 9,010 EN words, scoring_version 2.1.0, exported 2026-12-12)
Output: leadership-compass-ar.json (only the "ar" field was filled in; 7,407 Arabic words) · Translator: Arabic (xlrAID)
Status: DRAFT. Patrick's native reviewer needs to check it before release. No ALLaM or machine translation was used.

## 1. Locked term sheet

| EN term | Arabic (used everywhere) | Rationale |
|---|---|---|
| agency | الفاعلية | The psychology sense (getting things done, deciding, persevering). Avoids وكالة (agency/proxy) and الإنجاز (too narrow). |
| communion | الترابط | Connecting with others, with no religious meaning. Avoids الشراكة/المشاركة/التواصل, which already have other jobs in the text. |
| ratio | المنطق | Deciding by reasoning and analysis. Short enough for compass labels. Reviewer to check that it is not read as "logic" in a narrow sense. |
| feeling / intuition (compass parts) | الشعور / الحدس | Fixed pair with المنطق / الواقعية. |
| realism | الواقعية | Concrete, factual, proven. |
| self-image | الصورة الذاتية | |
| reflex | الاستجابة السريعة | The quick image choice in phase 1. "Reflex indication" = مؤشر الاستجابة السريعة. Avoids المنعكس (too medical). |
| session | جلسة | "Debrief" is kept distinct as مناقشة النتائج, so جلسة always means one sitting of the test. |
| coach | المدرّب | Masculine generic (see section 3). Alternative: المرشد / الموجّه. |
| interpretation, not measurement | **تفسير لا قياس** | Fixed string, saved in interpretation-term.txt and identical in all 4 occurrences (99, 113, 282, 409). |
| position on the response scale | موقعك على مقياس الإجابة | response scale = مقياس الإجابة throughout. |
| falconer | الصقّار | |
| caravan leader | قائد القافلة | |
| desert guide | دليل الصحراء | |
| pearl diver | غوّاص اللؤلؤ | |
| host | المضيف | |
| elder | كبير القوم | The heritage sense of the respected elder who listens and counsels. Avoids الشيخ (can read as religious or tribal title) and الحكيم (a quality, not a role). Reviewer to confirm. |
| master builder | كبير البنّائين | Alternatives: المعلّم البنّاء / الأستاذ (Gulf usage for master mason). Reviewer to confirm. |
| poet | الشاعر | |

Other recurring choices:
- dilemma = مفاضلة
- judgment (phase 4) = التقدير
- reflection (phase 5) = التأمل
- inward / outward quality = داخلية / خارجية
- satisfied / frustrated (needs) = مُشبَعة / مُحبَطة
- autonomy / competence / relatedness = الاستقلالية / الكفاءة / الانتماء
- conflict styles: forcing = الفرض, problem-solving = حل المشكلة, compromising = التسوية, yielding = التنازل, avoiding = التجنّب
- values: الإسهام في خدمة الآخرين / التأثير والنتائج / الحرية والتجديد / الأمان والتنظيم; Schwartz names تجاوز الذات / تعزيز الذات / الانفتاح على التغيير / المحافظة
- extraversion = الانبساط
- pilot = تجربة أولية (standing SCRI rule)
- item register = سجل البنود; itemset = مجموعة البنود
- scoring version = إصدار احتساب الدرجات
- ipsative = ترتيب ذاتي (Ipsative)
- AI tool = أداة ذكاء اصطناعي (AI) in full sentences, AI in short labels (ملخص AI)

## 2. Glossary and style rules applied
- Western digits only. xlrAID, Leadership Compass, AI and PDF stay in Latin script, as do researcher names and years (Bakan; Abele and Wojciszke; Deci and Ryan; Chen et al., 2015; Jung; Pacini and Epstein; Witteman et al.; Pretz et al., 2014; Blake and Mouton; De Dreu et al.; Schwartz; Merritt et al., 2013; VandeWalle, 1997; Arnold et al., 2000; Frederick, 2005; Parasuraman and Manzey, 2010; Moore and Healy, 2008).
- I also kept these in Latin, by my own choice: Big Five, Rational-Experiential Inventory, Thurstonian IRT, ms.
- المسؤولية, not الملكية: "which decisions are whose" = تحديد المسؤول عن كل قرار.
- No الضمان/التأكيد. "Confirm" = تأكيد, which is a UI verb, not the assurance service.
- Plain MSA with no dialect. Buttons use a masdar (بدء، متابعة، حذف، عرض) to stay gender-neutral and short.
- Instructions use impersonal «المطلوب …» / «يأتي …» rather than masculine imperatives.
- Report text addressed to the participant uses the ك suffix and past-tense forms (اخترت، أجريت), which are gender-neutral unvocalized, wherever natural.
- No borrowed wording: all 209 test items were written fresh. No published Arabic BFI/NEO/REI/Schwartz/SDT item wording was used.
- Item strength and direction were kept. All reverse-keyed items still point the same way (E2, E4, Z9, Z12, E6, T4, T8, O7, O8, A3, L4, G4).
- Judgment tasks: every figure, unit and fact is identical. The intentional errors stay in place:
  - J4: complaints "fell from 180 to 150" (the source says they rose)
  - J5: "This proves…"
  - J7: "one month" notice (the source says three months)
  - J6 has no error ("nearly a quarter" = ونحو الربع)
- Avoided literal idioms: "snowed under" = تضيع; "running aground" = التعثّر; "leave on the table" = تفوّت فرصًا.

## 3. Masculine generic forms (98 entries; full machine list in masc_ids.json)
Most participant-facing UI was written gender-neutral. Arabic forced a masculine form in these places.

**A. Participant report, "what this could mean" (2nd-person masculine present verbs/adjectives: تصف، تفضّل، تشعر، تريد، تبحث، حادًّا، موثوقًا، مضطر…):**
ui:report.meaning.balance.agentic.see, .agentic.pitfall, .communal.see, .communal.pitfall, .communal.question, .integrated.strength, .integrated.pitfall, .integrated.question;
ui:report.meaning.extraversion.high (احرص), .extraversion.low;
ui:report.meaning.leak.autonomy, .leak.competence;
ui:report.meaning.energy.question, .energy.questionLeak;
ui:report.meaning.compass.balanced, .strong.ratio, .strong.feeling, .strong.intuition, .strong.realism, .bothPerceiving, .bothJudging, .question;
ui:report.meaning.value.OC.top, .OC.bottom, .SE.top, .CO.top, .CO.bottom, .ST.top, .ST.bottom, .values.opposites, .values.question;
ui:report.meaning.style.forc.strength, .prob.strength, .comp.strength, .yield.strength, .avoid.strength;
ui:report.meaning.pressure.forc, .pressure.yield, .pressure.avoid, .pressure.same, .conflict.question;
all 16 ui:report.meaning.card.*.prefer / *.reject (تشعر بانجذاب), plus ui:report.meaning.card.shadow;
ui:report.meaning.judgment.trust.high/middle/low, .learning.high/middle/low, .empowering.high/middle/low, .calibration.overconfident/underconfident/calibrated, .judgment.question.

**B. Coach-report questions addressed to the participant (تلاحظ، تجد، تفتقد، تقيّم):**
ui:report.coach.judgment.dilemma.outcomes, ui:report.question.reflex, .frustration, .cardsBalance, .consistent, .compass, .values.

**C. Participant referred to in the third person as المشارك (coach-facing; masculine generic):**
ui:report.ui.tabs.participant, ui:report.coach.cards.note, ui:report.coach.readingGuide.intro, ui:report.coach.readingGuide.scale, ui:report.quality.interrupted, ui:report.question.cards, .overconfident, .underconfident, .acceptedFlawed, .approval, ui:report.explanation.quality, .debriefQuestions, .values, .cards, .judgment.

**D. Test items:**
- item:C4@1:text (موافقًا)
- item:C7@1:text (واثقًا)
- item:C10@1:text (مستعد)
- item:W8@2:option_b (لا تدعمه)
- item:D3@3:text (ترى)

I rephrased all other items to stay gender-neutral, for example "I feel skilled" = أشعر بالتمكّن.

**E. Not counted above, for the owner to decide:**
- المدرّب (coach) is masculine everywhere.
- The eight heritage role names are masculine nouns (الصقّار، المضيف، الشاعر…), as in the heritage itself.
- "manager" in D3 is المدير.

## 4. Flags for Patrick and the native reviewer
1. **Placeholder grammar (developer):**
   - Arabic counted nouns change with the number. These are correct only for some values: {seconds} ثانية (ui:session.welcome.phase1, intro.1.text, vignette.meta); {options} خيارات (vignette.meta/metaNoTime; wrong if 1 or 2, or 11+); {margin}/{difference}/{balance} نقطة (rule.*, question.reflex; نقاط is correct for 3–10); {minimum} مهام (rule.judgment; correct for 3–10 only).
   - Where possible I restructured so no counted noun is needed: start.itemsLoaded, coach.keyFigures.reflex, coach.values.note.
   - The app may need plural rules (ICU) for Arabic.
2. **Inserted labels (developer):** {style}, {value}, {needs}, {parts}, {need}, {weak}, {strong}, {top}, {bottom}, {prefer}, {reject}, {cards}, {group} are assumed to be filled with the Arabic labels (with ال).
   - ui:report.and = «و». Arabic attaches و to the next word with no space, so lists built as "A and B" need joining without a space.
   - ui:report.question.cards uses بوصفها (feminine, refers to the card), which reads fine with masculine role names.
3. **Left/right in RTL:** ui:report.ui.position.note ("further to the right = more communion"), ui:report.energy.needsNote ("satisfied to the right, frustrated to the left"), ui:report.pressure.courseNote ("from left to right"), and the left/right image labels and arrow keys (imageChoice.left/right, intro.1.extra). These are translated literally. If the RTL layout mirrors the charts, these texts must be swapped. Check against the rendered app.
4. **Culturally sensitive:**
   - ui:report.orientation.note and explanation.keyFigures: "masculine and feminine strength" = القوة الذكورية والقوة الأنثوية, with the gender-independence sentence kept.
   - ui:report.explanation.cards: "none is religious".
   - elder = كبير القوم and master builder = كبير البنّائين (see term sheet).
   - K1 card scenes are rendered with local words (دلّة، مجلس، شطرين، الطين اللَّبِن).
5. **ui:report.coach.readingGuide.scale:** the English quotes 'fits me well', which is not an app label (the scale shows only its two ends). I rendered it as «تنطبق عليّ إلى حد كبير».
6. **ratio = المنطق:** the English keeps the Latin-flavoured "Ratio". The Arabic uses a plain word, so the "ratio vs rational" link is lost. This is acceptable for readers.
7. **"Debrief" = مناقشة النتائج, not جلسة,** so it is not confused with session.
8. **D-items:** «أصحّح ذلك فورًا… الفكرة فكرتي» (D1 forc) and «أتحمّل اللوم حفاظًا على الهدوء» (D4 yield). Strength kept, with no softening.
9. **Label length:** ui:session.intro.1.label «المرحلة 1 · الاستجابة السريعة» (29 characters) and ui:report.label.reflex «الاستجابة السريعة: الفاعلية» (27). These are longer than the English because the reflex term has two words. A shorter option is «البديهة», but that would change the locked term everywhere.
10. **Questions phrased neutrally:** «ما صورتك عن نفسك؟» (intro.2.title), «ما تصرّفك عندما يشتد التوتر؟» (intro.3.title) and «ما طريقتك في تقييم ما يُعرض عليك؟» (intro.4.title) avoid masculine "كيف ترى/تفعل/تزن". They are slightly more formal than the English.

## 5. Automated validation (validate.py, run 2026-12-12)
1. Valid JSON; top-level keys and about/how_to_fill_in/terms identical: PASS
2. 751 entries; every field except ar identical: PASS
3. No empty ar: PASS
4. Placeholders exact (en and placeholders array): PASS
5. No Eastern Arabic digits: PASS
6. xlrAID / Leadership Compass / AI / PDF preserved in Latin: PASS
7. item:J* numbers identical: PASS
8. «تفسير لا قياس» identical everywhere: PASS
9. No banned terms (الضمان، التأكيد، الملكية): PASS
10. Label/button length: 1 heuristic flag (ui:session.intro.1.label, 29 characters). I reviewed it by hand and accepted it, see flag 9. All buttons are 1–4 words.
