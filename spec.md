# spec.md: WHAT we are building

## Goal
Build a simple Mini Khata web page for a small shop owner in Karachi to replace a paper udhaar ledger. It shows who owes money and how much, with clear error messages and saved data after refresh.

## Features
- Add a customer (name, phone, udhaar limit).
- Add udhaar (credit) for a customer.
- Receive a payment from a customer.
- Show every customer with their balance.

## Rules
- R1: A customer needs a name, a phone number and an udhaar limit (whole rupees, above 0). Two customers cannot have the same phone number.
- R2: Udhaar and payment amounts are whole rupees, more than 0.
- R3: Balance = all udhaar minus all payments. Each customer has a separate balance.
- R4: New udhaar cannot take the balance above the limit. Exactly at the limit is allowed.
- R5: A payment cannot be more than the balance.
- R6: If something is refused, nothing changes and the page shows a clear message.
- R7: The data is still there after refreshing the page.
- R8: A single udhaar cannot be more than Rs 10,000. Exactly Rs 10,000 is allowed. Rs 10,001 is refused. This limit is for one udhaar entry, not for the total balance. The customer's udhaar limit (R4) still applies as before, so an udhaar must pass both R8 and R4. Payments are not affected.
- R9: A customer name can only have letters and spaces. A phone number can only have digits (0-9) and the "-" sign, and must have at least one digit. This is checked when adding a customer, after trimming. A refused customer shows a clear message and nothing changes (R6). This rule only applies to addCustomer. It is not re-checked when saved data is loaded.

## Edge cases
- Empty or whitespace values: name, phone, limit, or amount that is empty or only spaces is refused. Name and phone are trimmed before checking/saving. Refused actions return `{ ok: false, error: "..." }`.
- Duplicate phone: two customers cannot have the same phone string after trimming. Adding a duplicate phone is refused (R1).
- Name and phone character rules (R9): a name with digits or symbols is refused; a name like `"Muhammad Ali"` (letters and spaces) is accepted. A phone with letters or symbols is refused, including `"+"` and spaces inside the phone; a phone with only `"-"` (no digit) is refused. A phone like `"0300-1"` (digits and `"-"`, and at least one digit) is accepted. Refusals show a clear message and nothing changes (R6). R9 is checked only when adding a customer, after trimming. It is not re-checked when saved data is loaded.
- Invalid numbers (only integers above 0): limit and amount are valid only when they are integers above 0. `0`, negative numbers, `100.5`, `"500"`, `NaN`, and other non-integer/invalid values are refused (R1, R2).
- Limit and payment boundaries: udhaar that makes balance exactly equal to the limit is allowed; udhaar that would take balance even Rs 1 above the limit is refused (R4). A payment equal to the current balance is allowed; a payment bigger than the balance is refused (R5).
- Single udhaar cap (R8): a single udhaar above Rs 10,000 is refused with a clear message and nothing changes (R6, R8).
- Single udhaar cap boundary (R8): exactly Rs 10,000 is accepted if R4 also passes. Two udhaar entries of Rs 10,000 each are both allowed if the limit allows, because the cap is per entry, not on the total balance.
- Saved data and R8: saved data is not re-checked against R8 when loading (same as R4/R5).
- Unknown phone: `addUdhaar`, `addPayment`, and `getBalance` trim the phone before looking it up. `addUdhaar` or `addPayment` for an unknown phone is refused with `{ ok: false, error: "Customer not found" }` and nothing changes (R6). `getBalance(unknownPhone)` returns `0` (a number, not `null`/error).
- No change on refusal: any refused action changes nothing (no customer added, no transaction added, no balance changed) and does not rewrite the saved data (R6).
- Separate balances: each customer has their own transactions and balance; one customer's udhaar/payment never affects another customer (R3).
- Missing or invalid saved data (strict, all-or-nothing): saved data is loaded only when every part of it is valid. If saved data is missing, or ANY part of it is invalid, the whole saved data is ignored and the app starts with an empty customer list instead of crashing (R7).
- What makes saved data invalid: it is not an object with a `customers` array; a customer entry is not an object; a customer name or phone is empty after trimming; a customer limit is not an integer above 0; two saved customers have the same phone after trimming; a customer's `transactions` is not an array; a transaction is not an object; a transaction type is not exactly `"udhaar"` or `"payment"`; a transaction amount is not an integer above 0.
- Saved data that is not re-checked: saved transactions are not replayed against R4/R5, so a saved balance above the limit (or below 0) is accepted exactly as saved. Extra fields in saved data are ignored, not treated as invalid.
- Loading never overwrites: opening the page only reads saved data from `localStorage`. `ui.js` writes to `localStorage` only after a successful action. A page load (even one that ignores invalid saved data) and a refused action leave the stored value untouched (R6, R7).
- Clear messages that reset on each action: the UI shows a clear success or error message for every action, and the message area is updated/reset on each new action so old messages do not linger (R6).
- List re-rendering after every change: after every successful or refused action, the customer list display is re-rendered from current data so the UI always matches the real state.
- Date handling: date is stored as given (e.g. `"2026-12-09"`). No date validation; past or future is fine.
- Rejected idea (Version 1), later added (Version 3): phone format check (digits only or fixed length). Reason at Version 1: the brief only required a phone number with no duplicates, and the given tests use phones like `"0300-1"`. The client asked for phone and name character rules in Version 3 as R9.
- Very large numbers: not handled, out of scope.

## Not included
- Login, online payment, SMS.
- Transaction history view.
- Edit/delete customer or transaction.
- Extra features beyond the brief.

## Change log
- Version 1: first version (spec filled from client brief and clarified decisions).
- Version 1.1 (2026-12-11): saved data is loaded strictly, all-or-nothing (one invalid part discards all saved data); opening the page and refused actions never overwrite saved data; `ui.js` writes only after a successful action.
- Version 2: added R8 (single udhaar cannot be more than Rs 10,000).
- Version 3: added R9 (name and phone character rules).
