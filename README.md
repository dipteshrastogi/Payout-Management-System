# User Payout Management System

This is my JavaScript solution for the Assignment on **affiliate payout management**.

The project handles a common affiliate-commerce flow:

1. A customer buys a product through an affiliate/promoter.
2. The affiliate earns commission, but the sale starts as `pending`.
3. The system can give the affiliate a 10% advance payout on pending earnings.
4. Later, an admin reconciles the sale as `approved` or `rejected`.
5. Final payout is calculated after adjusting any advance already paid.
6. Affiliates can withdraw their available balance, with a 24-hour withdrawal restriction.
7. If a withdrawal fails, the amount is credited back.

In the code, the field `userId` represents the **affiliate/promoter**, not the customer.

## Tech Stack

- JavaScript
- Node.js
- Express.js
- In-memory database
- Repository pattern for data access
- `node:assert` for tests
- pnpm for dependency management

I kept the implementation dependency-light on purpose. Express is the only external runtime dependency.

## Why This Design

The assignment mainly asks for low-level design, payout rules, schema design, API design, and a working implementation. I focused on keeping the project simple enough to understand, while still separating the important layers clearly.

```txt
Express routes -> controllers -> services -> repositories -> in-memory DB
```

The service layer contains business logic. Repositories handle data access. This means if the in-memory database is replaced later with PostgreSQL, MySQL, or MongoDB, most changes should stay inside `src/db/` and `src/repositories/`.

## Project Structure

```txt
src/
  app.js
  server.js
  constants.js
  errors.js
  controllers/
  db/
  middleware/
  models/
  repositories/
  routes/
  services/

docs/
  API.md
  DATABASE_SCHEMA.md
  LLD.md

tests/
  payoutService.test.js
```

## Main Features

- Create affiliate sale records with `pending` status.
- Run advance payout for eligible pending sales.
- Prevent duplicate advance payout for the same sale.
- Reconcile sales as `approved` or `rejected`.
- Calculate final payout after deducting advance already paid.
- Maintain affiliate withdrawable balance.
- Support withdrawal requests.
- Enforce one withdrawal every 24 hours.
- Recover failed/cancelled/rejected withdrawal payouts.
- Keep ledger entries for balance history and audit.

## Business Rules Covered

### Advance Payout

Every eligible pending sale can receive an advance payout of 10% of its earning.

Example:

```txt
earning = 40
advance = 10% of 40 = 4
```

Once advance is paid for a sale, the same sale is skipped in future advance payout runs.

### Final Payout

If the sale is approved:

```txt
final payout = earning - advancePaidAmount
```

If the sale is rejected:

```txt
final adjustment = -advancePaidAmount
```

This handles cases where the affiliate already received an advance but the customer later returned/cancelled the product.

### Withdrawal

The affiliate can withdraw from the available platform balance, but only once every 24 hours.

If a withdrawal fails, is cancelled, or is rejected, the withdrawal amount is credited back to the affiliate balance.

## Schema Design

I separated advance payouts and withdrawals because they represent different things:

- `advance_payouts` are linked to pending sales through `saleIds`.
- `withdrawals` are linked to wallet/balance transfer attempts and do not need sale IDs.

Main entities:

- `User` - affiliate/promoter balance and withdrawal timing
- `Sale` - affiliate sale and reconciliation status
- `AdvancePayout` - advance payout against pending sales
- `Withdrawal` - affiliate withdrawal request
- `LedgerEntry` - balance history/audit record

Full schema is documented here:

- [Database Schema](docs/DATABASE_SCHEMA.md)

## API Documentation

Detailed endpoint documentation is available here:

- [API Reference](docs/API.md)

Some important endpoints:

```txt
GET  /health
POST /sales
GET  /sales
POST /payouts/advance/run
GET  /payouts/advance
POST /sales/:saleId/reconcile
POST /withdrawals
GET  /withdrawals
POST /withdrawals/:withdrawalId/status
GET  /users/:userId/summary
```

There is no UI route at `/`, because this is a backend API project.

## Low-Level Design

The LLD includes module design, repository flow, payout workflows, edge cases, and design decisions:

- [Low-Level Design](docs/LLD.md)

## Run Locally

Install dependencies:

```bash
pnpm install
```

Run tests:

```bash
pnpm test
```

Start the server:

```bash
pnpm start
```

The API runs on:

```txt
http://localhost:3000
```

Health check:

```txt
http://localhost:3000/health
```

Expected response:

```json
{
  "status": "ok"
}
```

To use a different port:

```bash
PORT=4000 pnpm start
```

On Windows PowerShell:

```powershell
$env:PORT=4000; pnpm start
```

## Example Flow

Create three pending sales:

```bash
curl -X POST http://localhost:3000/sales -H "Content-Type: application/json" -d "{\"userId\":\"john_doe\",\"brand\":\"brand_1\",\"earning\":40}"
curl -X POST http://localhost:3000/sales -H "Content-Type: application/json" -d "{\"userId\":\"john_doe\",\"brand\":\"brand_1\",\"earning\":40}"
curl -X POST http://localhost:3000/sales -H "Content-Type: application/json" -d "{\"userId\":\"john_doe\",\"brand\":\"brand_1\",\"earning\":40}"
```

Run advance payout:

```bash
curl -X POST http://localhost:3000/payouts/advance/run -H "Content-Type: application/json" -d "{\"userId\":\"john_doe\"}"
```

Total pending earning:

```txt
40 + 40 + 40 = 120
```

Advance payout:

```txt
10% of 120 = 12
```

Reconcile the sales:

```bash
curl -X POST http://localhost:3000/sales/sale_1/reconcile -H "Content-Type: application/json" -d "{\"status\":\"rejected\"}"
curl -X POST http://localhost:3000/sales/sale_2/reconcile -H "Content-Type: application/json" -d "{\"status\":\"approved\"}"
curl -X POST http://localhost:3000/sales/sale_3/reconcile -H "Content-Type: application/json" -d "{\"status\":\"approved\"}"
```

Final calculation:

```txt
Sale 1 rejected: -4
Sale 2 approved: 40 - 4 = 36
Sale 3 approved: 40 - 4 = 36

Final payout = -4 + 36 + 36 = 68
```

Check affiliate summary:

```bash
curl http://localhost:3000/users/john_doe/summary
```

The affiliate's `withdrawableBalance` should be `68`.

## Tests

The test suite checks:

- advance payout calculation
- idempotent advance payout
- final payout after approved/rejected reconciliation
- withdrawal restriction
- failed withdrawal recovery
- prevention of double recovery
- separate shape of `AdvancePayout` and `Withdrawal`
- combined payout summary response
- separate advance payout and withdrawal summary response

Run:

```bash
pnpm test
```

Expected:

```txt
All payout service tests passed
```

## Deliverables Checklist

- Low-Level Design: [docs/LLD.md](docs/LLD.md)
- Database schemas and relationships: [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- Class/service design: [src/services/payoutService.js](src/services/payoutService.js)
- APIs/endpoints: [docs/API.md](docs/API.md)
- Edge cases and failure scenarios: [docs/LLD.md](docs/LLD.md)
- Working JavaScript implementation: `src/`
- Tests: [tests/payoutService.test.js](tests/payoutService.test.js)

## Notes

- I did not add customer/order tables because the assignment focuses on affiliate payout management, not full order management.
- I used an in-memory database to keep the project easy to run and review.
- I used pnpm because it is faster and more storage-efficient for dependency management.
- In a production system, money should be stored in the smallest currency unit, like paise, instead of decimal values.
- Authentication, real payment gateway integration, and real database setup are intentionally kept out of scope.
