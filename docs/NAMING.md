# Naming review

Research date: 2026-12-05. Method: web and App Store searches. **This is not a legal
trademark clearance.** Before launch, run an official search (IP India public search
for Indian marks; USPTO/EUIPO if you plan to go abroad) and check domain availability
with a registrar.

## Finding: "Fling" has a meaningful conflict

- **Fling: Dating, Meet & Play** is an active dating app on the Apple App Store.
- **Fling AI Character & Roleplay** is an AI companion app on the App Store.
- Fling was also a known photo-sharing and messaging app that was covered by TechCrunch.
- Several adult-dating products use "fling", for example FlingsRus, xFling and the
  "Fling" personals site.
- In English, a "fling" means a short, casual romantic affair. For a career-readiness
  product aimed at students, and possibly marketed through colleges, that meaning
  works against trust.

Conclusion: the name collides with established apps in a sensitive category, and its
everyday meaning is off-brand. We recommend renaming before any public launch.

## Alternatives (none showed up as an app in our searches)

| Name | Idea | Keeps the F monogram? | Notes |
|---|---|---|---|
| **Forthspeak** | "Speak forth": speaking up with confidence | Yes | No app or product found. Distinctive and easy to say. |
| Pitchwise | Wise about your pitch | No | No app found. Close to existing "pitch" tools. |
| Hirevoice | Your voice, hired | No | No app found. Descriptive, so it may be harder to protect as a trademark. |
| Vocaro | Coined from *vocal* | No | No app found. Abstract and needs brand-building. |
| Saylo | "Say it" + flow | No | No app found. Short and friendly. |

Names we checked and ruled out: **Orato** (an existing AI speech coach that already
offers interview practice) and **Fraze** (too close to *Fraza AI*, a
language-learning app).

## Superseded: **Fluvo** (chosen and dropped 2026-12-05)

**Fluvo** combines *FLUent* and *VOice*. It was dropped the same day because
fluvo.com, fluvo.app, fluvo.ai and fluvo.in are all already registered.

## Superseded: **Fluvoca** (chosen 2026-12-05, dropped 2026-12-06)

The owner didn't like it: it was too long and hard to say and hear clearly. The
original notes are kept below for reference.

**Fluvoca** combines *FLUent* and *VOCAl*.

- It starts with F-L like "Fling" and keeps the F monogram.
- It extends "Fluvo", so the brand carries over.
- It is easy to say in Indian English: *floo-VO-ka*.

### Domain check (RDAP, 2026-12-05)

We queried the official registry servers. A 404 means not registered. Domains that
are known to be registered returned 200 as a control.

| Domain | Status |
|---|---|
| fluvoca.com | not registered |
| fluvoca.app | not registered |
| fluvoca.ai | not registered |
| fluvoca.in | not registered |

`.io` has no RDAP server, so it was not checked. RDAP shows whether a domain is
registered, not what a registrar charges or whether it holds a premium price.
Confirm at a registrar, and register soon: availability can change at any time.

### Web and app check

Web searches for "Fluvoca" found no product, app or company using the name. The
nearest results were unrelated: *Fluvicola* (a bird genus) and *Fluvastatin* (a drug).
**This is not a trademark clearance.** Search IP India, in class 9 (software) and
class 41 (education), before launch.

### Runners-up

Each of these has .com, .app, .ai and .in unregistered as of 2026-12-05.

| Name | Idea | Notes |
|---|---|---|
| Flivoca | fly + vocal | Close to Fluvoca. Fluvoca reads more clearly as "fluent". |
| Fluvori | fluent + oratory | Softer and abstract. |
| Fluvocal | fluent + vocal | Descriptive, so it is weaker as a trademark. |
| Fluvoice | fluent + voice | Descriptive, and close to "Influvoice" (an existing product). |

Rejected: **Fluvenza** sounds like *influenza*. More than 45 short coinages
(fluvi, flyvo, fluzo, frelo and others) all have their .com already taken.

## Decision: **Bolra** (chosen 2026-12-06)

**Bolra** (BOL-ra) comes from *bol*, Hindi for "speak", which most Indian students
understand. It has two syllables, hard and clear consonants, and an open vowel at the
end. That makes it easy to say, to hear over a phone call, and to spell after hearing
it once.

- **Brief:** crisp, easy to pronounce, and easy to recognise when spoken aloud.
- **Mark:** a forward-leaning **B** whose stem ends in a speech-bubble tail.

### Domain check (RDAP, 2026-12-06)

As above, 404 means not registered. The controls `google.in` and `character.ai`
returned 200.

| Domain | Status |
|---|---|
| bolra.in | not registered |
| bolra.app | not registered |
| bolra.ai | not registered |
| trybolra.com | not registered |
| getbolra.com | not registered |
| bolra.com | registered since 2005 by an unrelated Chinese industrial company |

Suggested setup: **bolra.in** as the main domain, because it suits an Indian
audience, plus bolra.app. Add trybolra.com if you want a .com.

### Web check

Searching for "Bolra" found no app, product or company. The nearest names were
*Bolkar* (a Bengaluru app), *Bolo* (a Hindi Q&A app) and *Bolpatra* (a Nepal
tenders app), all different words. **This is not a trademark clearance.** Search IP
India in classes 9 and 41 before launch.

### Ruled out in this round

| Name | Reason |
|---|---|
| Bolup ("speak up") | Too close to **BoloUp**, a live voice-chat app with about 24k Play reviews. |
| Hirebol | One sound away from **Hirebolt**, a YC-backed hiring company. |
| Bolvo | Sounds like *Volvo*. |
| Mikvo | Has an unintended association (*mikvah*). |
| Saybly | Hard to spell after hearing it. |
| More than 60 others (speakly, mockly, voxa, tello, talko, prepto, vakta, kaho, mockcall, hirecall, talkready and so on) | .com, and usually .app, .in and .ai as well, are already taken. |

We searched the skills.sh registry for a naming skill. The only matches had fewer
than 20 installs and came from unverified authors, so none was installed.

## Changing the name

The product name is configurable through `NEXT_PUBLIC_APP_NAME`, which defaults to
`Bolra`. The custom lettering in `public/brand/logo-*.svg` is generated by
`scripts/generate-brand.mjs`. Run `npm run brand` after changing the letters.
