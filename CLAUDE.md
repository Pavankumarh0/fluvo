@AGENTS.md

# Project notes
- Product name is configurable via NEXT_PUBLIC_APP_NAME (src/config/brand.ts); see docs/NAMING.md.
- Browser uses Firebase for Auth only; all data access goes through src/app/api (Admin SDK). Rules deny client access.
- AI vendors sit behind src/server/providers/{llm,stt,tts}; model IDs come from env only.
- Run `npm test`, `npm run typecheck`, `npm run lint` before finishing changes.
