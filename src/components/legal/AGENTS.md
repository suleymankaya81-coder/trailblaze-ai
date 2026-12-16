# Legal pages

- The four legal pages (legal notice, privacy, affiliate disclosure, terms) keep their full text per language in `<Page>En.tsx` / `<Page>De.tsx` here; routes only pick the component and call `legalHead()` (`src/lib/legal/legalPages.ts`). Why: long legal prose must not go through the phrase table, where paragraph matching silently falls back to English.
- Operator details come only from `src/lib/legal/operator.ts` and partner names only from `src/lib/legal/partners.ts`; a change to one language's text is made in the other language in the same edit. Why: both versions must state the same facts (`src/test/legalPages.test.ts`).
- Localized addresses that differ from the prefixed English path are declared once in `RENAMED_PATHS` (`src/lib/i18n/locales.ts`). Why: links, hreflang and the sitemap all read `localizePath`.
- The German notice is "Rechtliche Hinweise", never "Impressum", while the operator shows no name and postal address. Why: owner decision; the page must not claim to be a full German Impressum.
