# Leadership Compass

Personality test for coaches: personality, leadership and drivers, measured with evidence-based frameworks and an experimental reflex measurement.

- `CLAUDE.md`: hard rules and working practice for development.
- `docs/build-plan.md`: phases and order.
- `docs/data-model.md`: tables, roles and privacy.
- `docs/decisions.md`: decisions taken.
- `docs/glossary.md`: the Dutch terms used earlier and their English names in the code.
- `content/item-register.json`: all questions with their rationale, in English and Dutch.
- `prototype/leiderschapskompas.html`: clickable prototype (Dutch), open in a browser.

Translation: `npm run translation:export ar` writes every English text that needs translating, with context, to `dist/translation`.

Printed cards: `npm run cards` builds print-ready PDFs of the card set in `dist/cards`.

The test is offered in Saudi Arabia only; `docs/ksa-compliance.md` lists what Saudi data protection law asks of it. The interface is in English, Arabic (draft translation, right to left) and Dutch. It follows the browser's language and can be switched on the first screen.

Status: prototype. The questions have not yet been psychometrically tested.

## Running locally

```bash
npm ci
npm run dev      # development server on http://localhost:3000
npm run check    # lint, types and tests
npm run e2e      # full session in a browser (after npm run build)
npm run demo     # dist/demo.html: the session as a single standalone file, for others to try
npm run build    # production build
```

CI runs the same checks on every pull request.
