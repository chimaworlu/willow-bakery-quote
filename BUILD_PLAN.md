# Willow Bakery cover quote: build plan

- [x] **1. Foundation**: Vite + React + TypeScript + Tailwind v4, Geist font, design tokens (`src/index.css`), base HTML and meta tags, favicons, focus ring, skip link, header, typed facts file (`src/data/facts.ts`) with a totals test.
- [x] **2. Shell + step state**: header (logo, Save), form column + side panel layout from the design, 13 steps in `src/data/steps.ts`, one `step` state with browser Back support and focus on each new h1, placeholder view per step, `editOpen` flag (unused yet).
- [x] **3a. Get a price, screens 1 to 3**: reusable parts (Progress, ChoiceCard, TextField, CoverCard, Alert, Link, Button tertiary/loading), shared answers store, Business activity, Business details and Choose cover screens with their errors (P1, P2) and side panels, validator tests.
- [x] **3b. Get a price, screens 4 and 5 + saving**: A few more questions and Check your answers screens (Edit links return straight to Check answers), drafts saved in this browser (`willow-quote-v1`) with Save and finish later, Welcome back resume and Start a new quote, `resetDraft()` helper, tests for validators, resume and storage. Screen 6 (getting your price) is still a placeholder.
- [ ] **4. Fix the mistake**: correct employees from 2 to 4 and show the new price (£65 to £82 a month).
- [ ] **5. Pay**: 12 monthly payments of £82 (£984), first £82 at checkout, test card.
- [ ] **6. Problem states**: errors, declines and other unhappy paths.
- [ ] **7. Deploy + replay notes**: deploy, make the Open Graph image URLs absolute, write notes for replaying the journey.

## Commands

- `npm run dev`: start the dev server
- `npm run build`: type check and build
- `npm test`: run the tests
- `npm run icons`: rebuild the favicons and social image from `src/assets/corgi-logo.svg`
