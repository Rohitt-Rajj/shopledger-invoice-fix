# ShopLedger Invoice Fix

Fixes the invoice ticket: invoice totals now match checkout totals.

**Fix:** `lib/invoice.js` now reuses checkout's `pricing.computeTotals()`, so HSN GST slabs, coupon allocation and discount-before-tax are calculated the same way.

**Result (order #1002):** invoice now shows ₹963.90 total and ₹45.90 GST, matching checkout.

## Run the tests

```bash
node --test
```

Expected: 2 tests, 2 pass, 0 fail.

## Run the app

```bash
npm install --no-package-lock
node server.js
```

Open http://localhost:3000

## Full details

Root cause, test evidence, safety checks and follow-up risks are in [DOCUMENTATION.md](DOCUMENTATION.md).