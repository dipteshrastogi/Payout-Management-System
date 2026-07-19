# Low-Level Design

## Problem

This system handles payouts for affiliate sales.

Here, the `user` in `userId` means the affiliate/promoter who earned commission from the sale. It does not mean the customer who bought the product.

Every sale starts as `pending`. For pending sales, the affiliate can get an advance payout of 10% of the earning. Later, an admin reconciles each sale as either `approved` or `rejected`.

The important part is that advance payouts must be adjusted correctly during final payout:

- If the sale is approved, final payout is `earning - advancePaidAmount`.
- If the sale is rejected, the advance amount is deducted from the affiliate's balance.

The system also has to stop affiliates from withdrawing more than once in 24 hours and recover failed withdrawal payouts.

## Main Entities

The system uses five main entities:

- `User`
- `Sale`
- `AdvancePayout`
- `Withdrawal`
- `LedgerEntry`

`User` is kept as the model name because the assignment uses `userId`, but in business terms it represents the affiliate/promoter.

Detailed fields, relationships, indexes, and constraints are written separately in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). I kept the full schema there so this LLD file stays focused on design and flow instead of repeating table details.

## Module Design

The project follows a simple Express backend structure:

```txt
routes -> controllers -> services -> repositories -> db
```

Responsibility of each layer:

- `routes/` defines API paths.
- `controllers/` receives request data and calls the service.
- `services/` contains payout business rules.
- `repositories/` handles database read/write operations.
- `models/` defines the data shape used in the project.
- `db/` contains the current in-memory database setup.
- `middleware/` handles common Express errors.

This keeps the business logic separate from Express and from the database implementation.

## Service Design

The main class is `PayoutService`.

```txt
PayoutService
  createSale()
  runAdvancePayout()
  reconcileSale()
  requestWithdrawal()
  updateWithdrawalStatus()
  listAdvancePayouts()
  listWithdrawals()
  getUserSummary()
```

I kept one service class because the assignment is small. Splitting it into many services would work too, but for this project it would make the code harder to follow without adding much value.

## Repository Design

Repositories are used between the service and database.

```txt
UserRepository
SaleRepository
AdvancePayoutRepository
WithdrawalRepository
LedgerRepository
```

For example, the service calls:

```txt
saleRepository.findById(saleId)
saleRepository.findPendingWithoutAdvance(userId)
advancePayoutRepository.save(advancePayout)
withdrawalRepository.save(withdrawal)
ledgerRepository.findAllByUserId(userId)
```

This means `PayoutService` does not directly depend on `Map` storage. If I later replace the in-memory database with MongoDB or PostgreSQL, most changes should stay inside `db/` and `repositories/`.

## Workflow 1: Advance Payout

1. Find pending sales.
2. Ignore sales where advance payout is already paid.
3. Calculate 10% advance for each eligible sale.
4. Create an `AdvancePayout` record.
5. Mark those sales with `advancePaidAmount` and `advancePayoutId`.

This makes the advance payout job idempotent. If the job runs again, the same sale is skipped because it already has an advance paid.

## Workflow 2: Sale Reconciliation

1. Admin sends a sale ID and final status.
2. Sale must still be `pending`.
3. If status is `approved`, calculate `earning - advancePaidAmount`.
4. If status is `rejected`, calculate `-advancePaidAmount`.
5. Update the affiliate's withdrawable balance.
6. Add a ledger entry for audit/history.

A ledger entry is a record of one balance change. It is useful because payout systems need history. For example, if the affiliate asks why their balance changed, the ledger can show whether it was due to an approved sale, rejected sale adjustment, withdrawal, or failed withdrawal recovery.

Example from the assignment:

```txt
Sale 1 rejected: -4
Sale 2 approved: 36
Sale 3 approved: 36

Final payout = -4 + 36 + 36 = 68
```

## Workflow 3: Withdrawal

1. Affiliate requests a withdrawal amount.
2. Amount must be positive.
3. Amount must not be more than the withdrawable balance.
4. Affiliate must not already have an initiated/successful withdrawal in the last 24 hours.
5. Create a `Withdrawal` record with status `initiated`.
6. Debit the amount from withdrawable balance immediately.

I debit the balance when withdrawal is initiated so the affiliate cannot withdraw the same amount twice while payment is still processing.

## Workflow 4: Failed Payout Recovery

If a withdrawal becomes `failed`, `cancelled`, or `rejected`, the amount is credited back to the affiliate.

The withdrawal also has a `recovered` flag. This prevents the same failed withdrawal from being credited multiple times if the status update is received more than once.

The status update flow is only for withdrawals in this implementation. Advance payouts are marked `success` immediately when the advance payout job runs.

The status update response includes `recoveryApplied`, `recoveryAmount`, and `recoveryMessage` so it is clear whether the current request actually credited money back or whether the withdrawal was already recovered earlier.

## Edge Cases Covered

- Advance payout job can run multiple times without duplicate advance payout.
- Sale cannot be reconciled twice.
- Sale cannot be changed from approved to rejected later.
- Withdrawal amount cannot be more than balance.
- Affiliate cannot withdraw again within 24 hours when a recent withdrawal is initiated or successful.
- Failed withdrawal recovery is idempotent.
- A recovered failed withdrawal cannot later be marked as successful.
- Rejected sales can make balance negative if the affiliate already received an advance.
- Unknown brands are rejected.

## Design Decisions

- I used Express because it is simple and familiar for API projects.
- I used an in-memory database so the project can run without setup.
- I added repositories so the storage layer is not mixed with business logic.
- I split advance payouts and withdrawals because advance payouts are linked to sales, while withdrawals are linked to wallet transfer attempts.
- I used a ledger table because payout systems need a record of balance changes.
- I used pnpm because it installs dependencies faster and keeps dependency storage more efficient than a normal npm install.
- I kept money values rounded to two decimals. In a real finance system, I would store money in paise to avoid floating point issues.
- I kept authentication and real payment gateway integration out of scope because the PDF focuses on payout design and logic.
