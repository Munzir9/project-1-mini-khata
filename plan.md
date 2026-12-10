# plan.md: HOW we will build it

## Files
- `index.html`: the page structure (add-customer form, add-udhaar form, receive-payment form, message area, customer list area). The udhaar and payment forms choose the customer from a dropdown of existing customers. Loads `logic.js` then `ui.js` with normal `<script>` tags (no `type="module"`). No build step.
- `logic.js`: rules only. No DOM, no `localStorage`, no alerts. Exposes the exact API used by tests: `createKhata(savedData)` returning `addCustomer`, `addUdhaar`, `addPayment`, `getBalance`, `getData`.
- `ui.js`: UI wiring and persistence. Reads form inputs, converts limit/amount input text to numbers before calling `logic.js`, sends today's date as `"YYYY-MM-DD"` to `addUdhaar` and `addPayment`, calls `logic.js`, shows a clear success/error message that resets on each action (R6), re-renders the customer list after every change, and saves/loads data with `localStorage`.
- `tests.html`, `test-tool.js`, `tests.js`: existing test files. Do not change `test-tool.js`, `tests.html`, or given tests T1–T8 in `tests.js`. Own tests may be added only at the bottom of `tests.js` if needed later.

## Data
- `localStorage` key: `"mini-khata"`.
- Saved shape returned by `getData()` and accepted by `createKhata(savedData)`:
  ```js
  {
    customers: [
      {
        name: "Ahmed",
        phone: "0300-1",
        limit: 5000,
        transactions: [
          { type: "udhaar", amount: 1500, date: "2026-12-01" },
          { type: "payment", amount: 500, date: "2026-12-02" }
        ]
      }
    ]
  }
  ```
- `createKhata(savedData)`: if `savedData` is missing, not valid, or broken, start with `{ customers: [] }` (no crash). Restore only safe/valid data needed by the app.
- Balance is not stored separately; it is calculated as total udhaar minus total payments (R3).

## Functions
- `createKhata(savedData)` (R7 support):
  - Creates/loads khata state; handles missing/broken saved data safely.
  - Returns the API object below.
- `addCustomer({ name, phone, limit })` (R1, R6):
  - Trim `name` and `phone`. Refuse empty/whitespace name or phone.
  - Refuse if `limit` is not an integer > 0.
  - Refuse if a customer with the same phone string already exists.
  - On success add customer with `transactions: []`.
  - Return `{ ok: true }` or `{ ok: false, error: "clear message" }`. On refusal, nothing changes.
- `addUdhaar(phone, amount, date)` (R2, R3, R4, R6):
  - Trim `phone` before looking it up.
  - Refuse unknown phone with `"Customer not found"`.
  - Refuse if `amount` is not an integer > 0.
  - Calculate new balance = current balance + amount. Refuse if new balance > limit (exactly equal allowed).
  - On success store `{ type: "udhaar", amount, date }`.
  - Return `{ ok: true }` or `{ ok: false, error: "clear message" }`. On refusal, nothing changes.
- `addPayment(phone, amount, date)` (R2, R3, R5, R6):
  - Trim `phone` before looking it up.
  - Refuse unknown phone with `"Customer not found"`.
  - Refuse if `amount` is not an integer > 0.
  - Refuse if amount > current balance.
  - On success store `{ type: "payment", amount, date }`.
  - Return `{ ok: true }` or `{ ok: false, error: "clear message" }`. On refusal, nothing changes.
- `getBalance(phone)` (R3):
  - Trim `phone` before looking it up.
  - Return current balance as a number: total udhaar minus total payments.
  - If phone is unknown, return `0`.
- `getData()` (R7):
  - Return the full data object in the saved shape for `localStorage`.

Validation notes:
- Integer check in `logic.js`: `Number.isInteger(value) && value > 0` for limit/amount.
- `ui.js` must convert input text to numbers before calling `logic.js` (e.g. `Number(...)`), then pass numbers to logic. `logic.js` still validates.
- `ui.js` sends today's date as `"YYYY-MM-DD"` to `addUdhaar` and `addPayment`.
- `ui.js` uses dropdowns of existing customers for the udhaar and payment forms.
- `ui.js` resets/updates the message area on each action and re-renders the customer list after every change.

## How we will test
- Run given tests T1–T8 in `tests.html` (must pass unchanged).
- Manual checks after each task (see `tasks.md`): valid actions, refusals, clear messages, no change on refusal, refresh persistence.
- If a test fails, report whether the issue is in spec or code; never change a test to make it pass.
