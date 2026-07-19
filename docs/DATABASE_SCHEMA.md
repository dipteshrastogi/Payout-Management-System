# Database Schema

The project currently uses an in-memory database. I still designed the schema like normal database tables so it is clear how this can be moved to PostgreSQL, MySQL, or MongoDB later.

## users

Stores the affiliate's payout balance and withdrawal timing. The table is named `users` because the assignment uses `userId`, but this user is the affiliate/promoter, not the customer.

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Primary key. Example: `john_doe` |
| withdrawable_balance | decimal | Current amount affiliate can withdraw |
| last_successful_withdrawal_at | timestamp nullable | Used to track successful withdrawals |
| created_at | timestamp | User creation time |
| updated_at | timestamp | Last update time |

Index:

- `id`

## sales

Stores affiliate sale records.

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Primary key |
| user_id | string | References `users.id` |
| brand | string | Allowed values: `brand_1`, `brand_2`, `brand_3` |
| status | enum | `pending`, `approved`, `rejected` |
| earning | decimal | Sale earning, must be greater than 0 |
| advance_paid_amount | decimal | Advance amount already paid for this sale |
| advance_payout_id | string nullable | References `advance_payouts.id` |
| final_adjustment_amount | decimal nullable | Final amount added/deducted after reconciliation |
| reconciled_at | timestamp nullable | Set after admin reconciliation |
| created_at | timestamp | Sale creation time |
| updated_at | timestamp | Last update time |

Indexes:

- `user_id, status`
- `advance_payout_id`

Important rules:

- New sale always starts as `pending`.
- A sale can receive advance payout only once.
- A sale can be reconciled only once.

## advance_payouts

Stores advance payouts given against pending sales.

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Primary key |
| user_id | string | References `users.id` |
| type | string | Always `advance` in the implementation response |
| amount | decimal | Total advance payout amount |
| status | enum | `initiated`, `success`, `failed`, `cancelled`, `rejected` |
| sale_ids | array/json | Sale IDs included in an advance payout |
| created_at | timestamp | Advance payout creation time |
| updated_at | timestamp | Last update time |

Indexes:

- `user_id, status`
- `sale_ids`
- `created_at`

## withdrawals

Stores withdrawal requests made by affiliates.

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Primary key |
| user_id | string | References `users.id` |
| type | string | Always `withdrawal` in the implementation response |
| amount | decimal | Withdrawal amount requested by affiliate |
| status | enum | `initiated`, `success`, `failed`, `cancelled`, `rejected` |
| recovered | boolean | Used so a failed withdrawal is credited back only once |
| created_at | timestamp | Withdrawal creation time |
| updated_at | timestamp | Last update time |

Indexes:

- `user_id, status`
- `created_at`

## ledger_entries

Stores balance changes. This makes it easier to explain why an affiliate's balance changed.

For example, a ledger entry can show:

- final payout from an approved sale
- deduction due to a rejected sale
- withdrawal debit
- failed withdrawal recovery credit

| Field | Type | Notes |
| --- | --- | --- |
| id | string | Primary key |
| user_id | string | References `users.id` |
| amount | decimal | Positive for credit, negative for debit |
| reason | string | Example: `approved_sale_final_payout` |
| reference_id | string | Related sale ID or payout ID |
| created_at | timestamp | Entry creation time |

Index:

- `user_id, created_at`

## Relationships

```txt
User 1 -> many Sales
User 1 -> many AdvancePayouts
User 1 -> many Withdrawals
User 1 -> many LedgerEntries
AdvancePayout 1 -> many Sales for advance payout batches
Sale 1 -> 0/1 final ledger adjustment
Withdrawal 1 -> 0/1 recovery ledger entry
```

## Code Mapping

Model files:

- `src/models/userModel.js`
- `src/models/saleModel.js`
- `src/models/advancePayoutModel.js`
- `src/models/withdrawalModel.js`
- `src/models/ledgerEntryModel.js`

Repository files:

- `src/repositories/userRepository.js`
- `src/repositories/saleRepository.js`
- `src/repositories/advancePayoutRepository.js`
- `src/repositories/withdrawalRepository.js`
- `src/repositories/ledgerRepository.js`

The model files define object shape. The repository files contain data access methods.
