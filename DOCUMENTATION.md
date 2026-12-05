# ShopLedger Invoice Ticket

## 1. Ticket Requirement

The ticket asked for the printable invoice to show the same tax and totals as checkout. It also asked us to reuse the checkout pricing function instead of maintaining a second calculation.

The workshop required these safety steps:

- Extract an isolated copy of the project ZIP without carrying over `node_modules`.
- Add a test for the correct behavior and run it before the fix to show that it fails.
- Record and compare the `data/db.json` checksum and check whether `package-lock.json` exists before and after verification.
- Run and verify the corrected project in the isolated copy.

## 2. Problem

The invoice could show a different GST amount and total from checkout. For order #1002, checkout recorded **₹963.90 total / ₹45.90 GST**, while the invoice showed **₹1,083.24 total / ₹183.60 GST**.

## 3. Root Cause

The invoice calculated GST and coupon discounts separately from checkout. It defaulted to 18% GST when the stored line had no `gstRate`, rather than resolving the product’s HSN slab. It also applied percentage coupons to a different amount. Those differences caused invoice and checkout figures to diverge.

## 4. Solution

`lib/invoice.js` now calls the shared `pricing.computeTotals()` function from checkout and uses its results for invoice totals and line GST.

That shared calculation resolves GST from each item’s HSN, apportions a cart coupon across the lines, and applies the discount before calculating GST. The invoice and checkout therefore use the same calculation and rounding rules.

## 5. Files Changed

- `lib/invoice.js`: Replaced the invoice’s separate totals calculation with `pricing.computeTotals()`. Invoice rows now use the shared calculation’s GST rates and line tax. The reconciliation difference uses the shared `pricing.round2()` helper.
- `test/invoice.test.js`: Added two tests. One checks mixed 5% and 18% HSN slabs without a coupon. The other checks a `FLAT50` coupon, discount-before-tax totals, line tax, and rendered invoice output.

## 6. Test Evidence
![Tests passing after the fix](images/tests-passing.png)
Before the fix, the tests failed against the original invoice calculation:

```text
not ok 1 - invoice uses checkout HSN slab calculations
Expected: 69
Actual:   108

not ok 2 - invoice matches checkout after a flat coupon is apportioned before GST
Expected: 63.25
Actual:   108

# tests 2
# pass 0
# fail 2
```

After the fix, both tests passed:

```text
ok 1 - invoice uses checkout HSN slab calculations
ok 2 - invoice matches checkout after a flat coupon is apportioned before GST

# tests 2
# pass 2
# fail 0
```

Run the tests from the project root:

```bash
node --test
```

## 7. Safety Checks

The working project database checksum was unchanged during workshop verification:

```text
Before: d26565f8520154273184431d88810908e5415e1272d14c3d19ebe6ac05ab4759
After:  d26565f8520154273184431d88810908e5415e1272d14c3d19ebe6ac05ab4759
```

The isolated copy was extracted from the ZIP without `node_modules`. Its database checksum also stayed unchanged. The ZIP’s original database differs from the working project’s existing data:

```text
Isolated copy before: 5eb8a81a552ca87e4d0a1a5c78ae0312af93e45cb70f490470a761460c141b09
Isolated copy after:  5eb8a81a552ca87e4d0a1a5c78ae0312af93e45cb70f490470a761460c141b09
```

Dependencies were installed into the isolated copy after extraction so its server could be checked. No `package-lock.json` was present in either the working project or the isolated copy, and none was created.

## 8. Follow-up Risks (not part of this ticket)

- `data/db.json` is a whole-file JSON store and has concurrency and backup/recovery risks.
- The admin export key is in source code. Move it to an environment variable and rotate the key.

## 9. How to Run the Project

Use Node.js 22 or newer. From the project root, install the dependencies without generating a lockfile:

```bash
npm install --no-package-lock
```

Start the app:

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in a browser. Run the tests in another terminal from the project root:

```bash
node --test
```
