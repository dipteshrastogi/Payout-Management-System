# API Reference

Base URL:

```txt
http://localhost:3000
```

There is no homepage route at `/`. Since this is a backend API, use the endpoints below with Postman, Thunder Client, or curl.

In request examples, `userId` means the affiliate/promoter ID. It is not the customer ID.

## Health Check

```http
GET /health
```

Expected response:

```json
{
  "status": "ok"
}
```

## Create Sale

```http
POST /sales
Content-Type: application/json

{
  "userId": "john_doe",
  "brand": "brand_1",
  "earning": 40
}
```

Creates a sale with `pending` status.

## List Sales

```http
GET /sales
GET /sales?userId=john_doe
```

Returns all sales, or sales for one affiliate if `userId` is passed.

## Run Advance Payout

```http
POST /payouts/advance/run
Content-Type: application/json

{
  "userId": "john_doe"
}
```

`userId` is optional. If it is not passed, the job checks all affiliates.

## Reconcile Sale

```http
POST /sales/:saleId/reconcile
Content-Type: application/json

{
  "status": "approved"
}
```

Allowed values:

- `approved`
- `rejected`

## Request Withdrawal

```http
POST /withdrawals
Content-Type: application/json

{
  "userId": "john_doe",
  "amount": 50
}
```

The request fails if the amount is more than the affiliate's withdrawable balance or if the affiliate already has a recent withdrawal within 24 hours.

## List Withdrawals

```http
GET /withdrawals
GET /withdrawals?userId=john_doe
```

Returns withdrawal records only.

## Update Withdrawal Status

```http
POST /withdrawals/:withdrawalId/status
Content-Type: application/json

{
  "status": "failed"
}
```

Here `withdrawalId` should be a withdrawal ID, for example `withdrawal_1`.

This endpoint represents an internal/admin/payment-provider update after a withdrawal was initiated. It is not called when the affiliate first requests withdrawal.

If a withdrawal becomes `failed`, `cancelled`, or `rejected`, the amount is added back to the affiliate's withdrawable balance. Advance payouts are marked `success` when the advance payout job runs, so this endpoint is not used for advance payout records.

The response also tells whether recovery happened in that request:

```json
{
  "recoveryApplied": true,
  "recoveryAmount": 50,
  "recoveryMessage": "Failed withdrawal amount credited back"
}
```

If the same failed status is sent again, the amount is not credited again:

```json
{
  "recoveryApplied": false,
  "recoveryAmount": 0,
  "recoveryMessage": "Withdrawal was already recovered earlier"
}
```

## List Advance Payouts

```http
GET /payouts/advance
GET /payouts/advance?userId=john_doe
```

Returns advance payout records only.

## User Summary

```http
GET /users/:userId/summary
```

Returns the affiliate record, sales, advance payouts, withdrawals, and ledger entries for that affiliate.
