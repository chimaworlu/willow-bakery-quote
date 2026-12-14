# Willow Bakery cover quote: build plan

- [x] **1. Foundation**: Vite + React + TypeScript + Tailwind v4, Geist font, design tokens (`src/index.css`), base HTML and meta tags, favicons, focus ring, skip link, header, typed facts file (`src/data/facts.ts`) with a totals test.
- [x] **2. Shell + step state**: header (logo, Save), form column + side panel layout from the design, 13 steps in `src/data/steps.ts`, one `step` state with browser Back support and focus on each new h1, placeholder view per step, `editOpen` flag (unused yet).
- [x] **3a. Get a price, screens 1 to 3**: reusable parts (Progress, ChoiceCard, TextField, CoverCard, Alert, Link, Button tertiary/loading), shared answers store, Business activity, Business details and Choose cover screens with their errors (P1, P2) and side panels, validator tests.
- [x] **3b. Get a price, screens 4 and 5 + saving**: A few more questions and Check your answers screens (Edit links return straight to Check answers), drafts saved in this browser (`willow-quote-v1`) with Save and finish later, Welcome back resume and Start a new quote, `resetDraft()` helper, tests for validators, resume and storage.
- [x] **3c. Get a price, screen 6 + failure + demo controls**: fake rating service (`src/services/pricing.ts`, about 2.5 seconds, prices from facts.ts: 2 employees £65, 3 £73.50 (our midpoint assumption), 4 £82, any other count rejected) that never makes a duplicate quote. Working out your quote (design 6) with a ticking checklist and polite announcements, and Quote failed (P5) with Try again and Check my answers. The quote is saved with the draft and resumes at step 7, and changed answers discard it. Demo controls in the footer: Fail the next quote (one-shot) and Reset demo. Step 7 shows the monthly price; steps 7 to 13 are otherwise placeholders.
- [ ] **4. Fix the mistake**: correct employees from 2 to 4 and show the new price (£65 to £82 a month).
  - [x] **4a. Your quote + edit panel**: screen 7 (designs 7, M7) with the monthly price from the saved quote, the cover in plain words and a "Based on your answers" side panel. Reusable Drawer and Edit your answers panel (designs 8, P3, M8, MP3): a drawer on wide screens and a bottom sheet on phone, focus kept inside, Escape, X and Cancel discard, the scrim does not close it, page scroll locked. Saving a real change keeps the old quote as `previousQuote` and goes to step 9. A failed quote request clears the saved quote.
  - [x] **4b. Updated price**: Updating your price (design 9) works out the new price after an edit; Your price has been updated (designs 10, M10) shows it beside the previous one (£65 to £82 a month) with an explanation built from the two quotes. If the update fails, the quote screen shows the price as out of date (P6) with Try again and Review and buy disabled. Demo switch "Fail the next price update". Resume opens at step 10 or P6, and rebuilt history skips the loading steps.
- [ ] **5. Pay**: 12 monthly payments of £82 (£984), first £82 at checkout, test card.
  - [x] **5a. Review and accept**: screen 11 (designs 11, 11b, M11) with the cover, cover dates (start to a year less a day), 12 monthly payments, total, due today and no extra fees, all from the current quote and facts.ts. An explicit accept box: Continue is unavailable until it is ticked, with a hint saying why. The acceptance is saved as { quoteId } and counts only for that quote; a saved change clears it. Resume opens at step 11 when the quote is accepted.
  - [x] **5b. Checkout**: pay the first monthly payment with the test card, then processing and confirmation.
- [x] **6. Polish and review notes**: receipt number on the confirmation, Review notes in the footer (the shared Drawer), README, a tab title for every step and problem state, and an axe scan of every step and state at 1440 and 390 (plus 320 with 200% text) with every finding fixed. The problem states themselves (P1 to P7) were built with their screens.
- [ ] **7. Deploy + replay notes**: deploy, make the Open Graph image URLs absolute, write notes for replaying the journey.

## Commands

- `npm run dev`: start the dev server
- `npm run build`: type check and build
- `npm test`: run the tests
- `npm run icons`: rebuild the favicons and social image from `src/assets/corgi-logo.svg`
