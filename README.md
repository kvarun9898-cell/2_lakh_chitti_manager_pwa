# 2 Lakhs Chitti Manager PWA — V2

Updated fork with a member-managed, local-first chit ledger. The public repository contains application code, icons and tests only. No real member or payment data is bundled.

## Features
- **Dashboard:** membership, monthly dues, collections and member-level outstanding amounts.
- **Members:** add, edit, search, filter and review individual history. Members with financial records cannot be removed.
- **Payments:** partial/full monthly receipts, receipt dates, references and CSV export. Overpayments are shown separately, not carried forward automatically.
- **Payouts:** one recipient per month and one payout per member; record actual payouts and calculate subsequent dues.
- **Calculator:** compare total contribution, future dues and nominal settlement for every lifting month.
- **Settings:** configure the plan before financial entries exist; export and restore JSON backups; export CSV reports.
- **PWA:** responsive installable application shell with versioned offline caching, icons and cache cleanup.

## Plan and assumptions — check before recording payments
New ledgers have 20 members over January 2027–August 2028. January and February pay ₹1,90,000 each. The payout increases by ₹2,000 monthly from March (₹1,92,000) through August 2028 (₹2,26,000). Members pay ₹10,000 through the lifting month and ₹12,000 starting the following month. One member lifts each month and each member lifts once. Financial settings lock when receipts or payouts exist.

Existing ledgers retain their schedule. Backups missing firstPayoutMonths retain the previous one-month interpretation. Outstanding balances include this calendar month and exclude future dues. Before the plan starts the balance is zero.

Where supported, the app requests persistent storage. It reminds you after seven days or when no backup is recorded. The date tracks the last JSON export request on this device. Verify the file was saved. A restore resets the reminder.

Each member occupies one seat for the entire plan. A payment record represents the total received from a member for a month, not a transaction-by-transaction ledger. Update the total for installments. The tool supports one active plan per browser profile.

## Upgrade from the original tracker
1. Open Settings and confirm the chit terms.
2. Add the member whose payments the old personal tracker represented.
3. In Settings → Import from original tracker, use **Import old on-device payments** if previously using this fork on the same browser. Or export the payment CSV from the original site and use **Import original payment CSV** here.
4. Select the correct member and confirm the import.

Only marked-paid months are imported as ₹10,000 receipts. Unknown receipt dates remain blank. Existing member/month receipts are never overwritten. The old storage key and records are not deleted. Import applies only to the original Jan 2027–Aug 2028, ₹10,000-base plan. The upgraded fork uses a separate storage key from both the original tracker and the standalone V2 repository. To transfer standalone V2 data, export its JSON backup and restore it here.

## Run locally or on GitHub Pages

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. No build or package installation is needed. To publish on GitHub Pages, open Settings → Pages → Deploy from a branch, choose `main` and `/ (root)`, and save. After first successful online load and service-worker install, the app shell can be cached offline. Refresh after updating to the new version.

## Privacy and backup
Data is stored in the current browser's local storage; no sign-in, backend, cloud synchronization or analytics. Anyone with access to that browser profile may read the records. JSON and CSV backups are not encrypted. Export backups regularly before changing devices or clearing browser data. Restore replaces the current ledger only after confirmation. Invalid backups and invalid browser data are handled without silently overwriting existing records. Keep signed agreement and payment proofs separately.

## Tests

```sh
node --test tests/*.test.js
```

Tests cover default and alternate payout schedules, post-lifting dues, partial payment totals, input validation, CSV injection protection, legacy imports, and screen rendering. This is a bookkeeping tool, not a financial service or legal agreement.
