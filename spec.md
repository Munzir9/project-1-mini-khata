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

## Edge cases
- Empty or whitespace values: name, phone, limit, or amount that is empty or only spaces is refused. Name and phone are trimmed before checking/saving. Refused actions return `{ ok: false, error: "..." }`.
- Duplicate phone: two customers cannot have the same phone string after trimming. Adding a duplicate phone is refused (R1).
- Invalid numbers (only integers above 0): limit and amount are valid only when they are integers above 0. `0`, negative numbers, `100.5`, `"500"`, `NaN`, and other non-integer/invalid values are refused (R1, R2).
- Limit and payment boundaries: udhaar that makes balance exactly equal to the limit is allowed; udhaar that would take balance even Rs 1 above the limit is refused (R4). A payment equal to the current balance is allowed; a payment bigger than the balance is refused (R5).
- Unknown phone: `addUdhaar`, `addPayment`, and `getBalance` trim the phone before looking it up. `addUdhaar` or `addPayment` for an unknown phone is refused with `{ ok: false, error: "Customer not found" }` and nothing changes (R6). `getBalance(unknownPhone)` returns `0` (a number, not `null`/error).
- No change on refusal: any refused action changes nothing (no customer added, no transaction added, no balance changed) (R6).
- Separate balances: each customer has their own transactions and balance; one customer's udhaar/payment never affects another customer (R3).
- Missing or broken saved data: if saved data is missing or broken/invalid, start with an empty customer list instead of crashing (R7).
- Clear messages that reset on each action: the UI shows a clear success or error message for every action, and the message area is updated/reset on each new action so old messages do not linger (R6).
- List re-rendering after every change: after every successful or refused action, the customer list display is re-rendered from current data so the UI always matches the real state.
- Date handling: date is stored as given (e.g. `"2026-12-09"`). No date validation; past or future is fine.
- Rejected idea: phone format check (digits only or fixed length). Reason: the brief only requires a phone number with no duplicates, and the given tests use phones like `"0300-1"`.
- Very large numbers: not handled, out of scope.

## Not included
- Login, online payment, SMS.
- Transaction history view.
- Edit/delete customer or transaction.
- Phone format validation beyond non-empty trimmed string and uniqueness.
- Extra features beyond the brief.

## Change log
- Version 1: first version (spec filled from client brief and clarified decisions).
