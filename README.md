# Willow Bakery cover quote

A prototype of a small business insurance journey for Willow Bakery, from the first question to a confirmed purchase. Rating and payment are simulated: no real money is taken and no real policy is issued.

Live link: [https://willow-bakery-quote.vercel.app](https://willow-bakery-quote.vercel.app)

## How to run

```sh
npm install
npm run dev      # start the dev server
npm test         # run the tests
npm run build    # type check and build
```

## Stack

- React and TypeScript, built with Vite
- Tailwind CSS, with every colour, space, radius and text size from the tokens in `src/index.css`
- Vitest for tests, oxlint for lint
- One page with no router: the steps swap in place and the browser Back button still works
- Every fact (prices, dates, names, policy reference) comes from `src/data/facts.ts`

## Replay instructions

### What this is

A prototype of the Willow Bakery quote-to-purchase journey, from the first question to the purchase confirmation. Rating and payment are simulated. The date in the story is 7 December 2026.

### The story to follow

Alex Morgan enters 2 employees and gets £65 a month, then notices the mistake, corrects it to 4 employees and gets £82 a month, accepts and pays.

### Details to enter

All of them are in `src/data/facts.ts`: business name, activity, premises, address, contact, trading since, turnover, employees, previous claims, covers, equipment cover and cover start date. The Replay instructions link in the page footer lists them with their values.

### How to reset

Open Demo controls and press Reset demo, or use Start a new quote.

### Test payment details

Card 4242 4242 4242 4242, expiry 12/30, CVC 123, name Alex Morgan. The checkout is prefilled with them. No real money is taken.

### How to trigger each failure

Open Demo controls first.

- Quote fails: switch on "Fail the next quote", then press Get my quote.
- New price fails: switch on "Fail the next price update", then change employees from 2 to 4 in Edit answers and save.
- Payment fails: switch on "Fail the next payment", then press Pay.

Each switch fails once and turns itself off, then Try again works.

### Other things to try

- Leave a field empty or type a bad value to see inline errors.
- Press Save and finish later, close the tab and reopen it in the same browser to resume.
- Use the browser Back button.
- Cancel the edit panel and see nothing change.
- Edit after accepting to see the acceptance cleared.

### Assumptions

The brief gives prices for 2 and 4 employees only, so the app quotes only those two. Any other number shows a message with the next step. Answers are saved in this browser only, with no sign-in.

### What I noticed

- The mistake is the main moment. The customer enters 2 employees, then corrects it to 4, so the price changes after they already trusted it. I spent the most care on that moment, with both prices side by side and a plain reason.
- Failures matter as much as the happy path. Every wait and every failure keeps the customer's answers and says what happens next.
- The brief gives prices for 2 and 4 employees only, so the app quotes only those. For any other headcount it says no online price is available and tells the customer to enter 2 or 4.

### What I would improve next

- Show the new price inside the edit panel as the customer types, so they never leave the panel. This needs a pricing service that answers instantly.
- Let a customer resume on another device with an emailed link. Saving is in this browser only today.
- Replace the simulated rating and payment with real services, and add a way to quote other headcounts, such as a manual quote request.

## Design decisions

- **Dark text on orange buttons.** Dark text reaches a contrast of 5.8 to 1 on the brand orange; white text only reaches 3.1 to 1.
- **Darker input borders.** Field borders reach 3.8 to 1 against the page, up from 1.4 to 1, so every field is easy to find.
- **Errors never rely on colour alone.** Each field error has an icon, words and a red border, and screen readers hear "Error:" first.
- **The edit panel is a drawer on wide screens and a bottom sheet on phones.** The quote stays in view behind it, and nothing changes until you save.
- **One answers store, entered once.** Every screen, the edit panel and the saved draft read the same answers, so nothing is typed twice.
