# plan.md: HOW we will build it

## Files
- `index.html`: the page structure (add-customer form, add-udhaar form, receive-payment form, message area, customer list area). The udhaar and payment forms choose the customer from a dropdown of existing customers. Loads `logic.js` then `ui.js` with normal `<script>` tags (no `type="module"`). No build step.
- `logic.js`: rules only. No DOM, no `localStorage`, no alerts. Exposes the exact API used by tests: `createKhata(savedData)` returning `addCustomer`, `addUdhaar`, `addPayment`, `getBalance`, `getData`.
- `ui.js`: UI wiring and persistence. Reads form inputs, converts limit/amount input text to numbers before calling `logic.js`, sends today's date as `"YYYY-MM-DD"` to `addUdhaar` and `addPayment`, calls `logic.js`, shows a clear success/error message that resets on each action (R6), re-renders the customer list after every change, and saves/loads data with `localStorage`. Loading only reads; `ui.js` writes to `localStorage` only after a successful action, so a page load (even with invalid saved data) and a refused action never overwrite the stored value.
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
- `createKhata(savedData)`: strict all-or-nothing load. If `savedData` is missing or ANY part of it is invalid (see "Saved data validity"), ignore all of it and start with `{ customers: [] }` (no crash).
- Balance is not stored separately; it is calculated as total udhaar minus total payments (R3).

## Functions
- `createKhata(savedData)` (R7 support):
  - Creates/loads khata state with a strict all-or-nothing load; handles missing/broken saved data safely.
  - Returns the API object below.
- `addCustomer({ name, phone, limit })` (R1, R6, R9):
  - Trim `name` and `phone`. Refuse empty/whitespace name or phone.
  - Refuse if `name` contains anything other than letters and spaces (R9). `"Muhammad Ali"` is allowed.
  - Refuse if `phone` contains anything other than digits (0-9) and `"-"`, or has no digit at all (R9). `"0300-1"` is allowed; `"+"`, spaces inside the phone, and a phone that is only `"-"` are refused.
  - Refuse if `limit` is not an integer > 0.
  - Refuse if a customer with the same phone string already exists.
  - On success add customer with `transactions: []`.
  - Return `{ ok: true }` or `{ ok: false, error: "clear message" }`. On refusal, nothing changes.
- `addUdhaar(phone, amount, date)` (R2, R3, R4, R6, R8):
  - Trim `phone` before looking it up.
  - Refuse unknown phone with `"Customer not found"`.
  - Refuse if `amount` is not an integer > 0.
  - Refuse if `amount` > 10000, with a clear message (R8: the cap is per udhaar entry, not on the total balance; exactly 10000 is allowed).
  - Calculate new balance = current balance + amount. Refuse if new balance > limit (exactly equal allowed) (R4). An udhaar must pass both R8 and R4.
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

## Saved data validity (strict, all-or-nothing)
`createKhata(savedData)` keeps the saved customers only when ALL of these hold. If any check fails, it returns `{ customers: [] }` and keeps nothing:
- `savedData` is an object (not `null`, not an array) with a `customers` array.
- Every customer is an object with a `name` that is not empty after trimming and a `phone` that is not empty after trimming.
- Every customer `limit` is an integer above 0.
- No two saved customers have the same phone after trimming.
- Every customer `transactions` is an array.
- Every transaction is an object whose `type` is exactly `"udhaar"` or `"payment"` and whose `amount` is an integer above 0. `date` is kept as given, never validated.
- Extra fields are ignored, not a reason to reject. Saved transactions are not replayed against the limit/payment rules (R4/R5/R8).

Validation notes:
- Integer check in `logic.js`: `Number.isInteger(value) && value > 0` for limit/amount.
- Strict saved-data check in `logic.js`: validate the whole saved object first and return the list only if every part is valid; otherwise return an empty list. Never keep part of invalid saved data.
- R8 check in `logic.js`: refuse when `amount > 10000` for a single udhaar entry (exactly 10000 is allowed), in addition to the R4 balance-limit check. `ui.js` needs no R8 change; it keeps passing the amount as a number.
- R9 check in `logic.js`: in `addCustomer` only, after trimming, refuse a name that contains anything other than letters and spaces, and refuse a phone that contains anything other than digits (0-9) and `"-"` or that has no digit at all. Do not re-check R9 when loading saved data. `ui.js` needs no R9 change.
- Letters means English letters a-z and A-Z.
- `ui.js` must convert input text to numbers before calling `logic.js` (e.g. `Number(...)`), then pass numbers to logic. `logic.js` still validates.
- `ui.js` sends today's date as `"YYYY-MM-DD"` to `addUdhaar` and `addPayment`.
- `ui.js` uses dropdowns of existing customers for the udhaar and payment forms.
- `ui.js` resets/updates the message area on each action and re-renders the customer list after every change.

## How we will test
- Run given tests T1–T8 in `tests.html` (must pass unchanged).
- Manual checks after each task (see `tasks.md`): valid actions, refusals, clear messages, no change on refusal, refresh persistence, strict all-or-nothing loading of saved data, no `localStorage` write on page load or refusal, the R8 single-udhaar cap (10,000 accepted, 10,001 refused) alongside R4, and the R9 name/phone character rules (only at `addCustomer`, after trimming).
- If a test fails, report whether the issue is in spec or code; never change a test to make it pass.
