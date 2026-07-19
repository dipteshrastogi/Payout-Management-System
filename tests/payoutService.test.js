const assert = require("node:assert/strict");
const { PAYOUT_STATUS } = require("../src/constants");
const { InMemoryDb } = require("../src/db/inMemoryDb");
const { createRepositories } = require("../src/repositories");
const { PayoutService } = require("../src/services/payoutService");

function createService(startDate = "2026-07-18T10:00:00.000Z") {
  let currentTime = new Date(startDate).getTime();
  const db = new InMemoryDb();
  return {
    service: new PayoutService(createRepositories(db), () => new Date(currentTime)),
    travelHours(hours) {
      currentTime += hours * 60 * 60 * 1000;
    },
  };
}

function testAssignmentExample() {
  const { service } = createService();
  const sale1 = service.createSale({ userId: "john_doe", brand: "brand_1", earning: 40 });
  const sale2 = service.createSale({ userId: "john_doe", brand: "brand_1", earning: 40 });
  const sale3 = service.createSale({ userId: "john_doe", brand: "brand_1", earning: 40 });

  const advance = service.runAdvancePayout("john_doe");
  assert.equal(advance.totalAdvanceAmount, 12);
  assert.equal(advance.payout.type, "advance");
  assert.deepEqual(advance.payout.saleIds, [sale1.id, sale2.id, sale3.id]);
  assert.equal("recovered" in advance.payout, false);

  const rerun = service.runAdvancePayout("john_doe");
  assert.equal(rerun.totalAdvanceAmount, 0);
  assert.equal(rerun.advancedSales.length, 0);

  assert.equal(service.reconcileSale(sale1.id, "rejected").finalAdjustmentAmount, -4);
  assert.equal(service.reconcileSale(sale2.id, "approved").finalAdjustmentAmount, 36);
  assert.equal(service.reconcileSale(sale3.id, "approved").finalAdjustmentAmount, 36);

  const summary = service.getUserSummary("john_doe");
  assert.equal(summary.user.withdrawableBalance, 68);
}

function testWithdrawalRestrictionAndRecovery() {
  const time = createService();
  const service = time.service;

  const sale = service.createSale({ userId: "john_doe", brand: "brand_1", earning: 100 });
  service.reconcileSale(sale.id, "approved");

  const withdrawal = service.requestWithdrawal({ userId: "john_doe", amount: 50 });
  assert.equal(withdrawal.type, "withdrawal");
  assert.equal("saleIds" in withdrawal, false);
  assert.equal(withdrawal.recovered, false);
  assert.equal(service.getUserSummary("john_doe").user.withdrawableBalance, 50);
  assert.throws(
    () => service.requestWithdrawal({ userId: "john_doe", amount: 10 }),
    /only one withdrawal is allowed/
  );

  const successResult = service.updateWithdrawalStatus(withdrawal.id, PAYOUT_STATUS.SUCCESS);
  assert.equal(successResult.recoveryApplied, false);
  assert.equal(successResult.recoveryAmount, 0);
  assert.equal(successResult.recoveryMessage, "No recovery needed for this status");
  assert.throws(
    () => service.requestWithdrawal({ userId: "john_doe", amount: 10 }),
    /only one withdrawal is allowed/
  );

  time.travelHours(25);
  const failedWithdrawal = service.requestWithdrawal({ userId: "john_doe", amount: 20 });
  assert.equal(service.getUserSummary("john_doe").user.withdrawableBalance, 30);

  const firstFailureResult = service.updateWithdrawalStatus(failedWithdrawal.id, PAYOUT_STATUS.FAILED);
  assert.equal(firstFailureResult.recoveryApplied, true);
  assert.equal(firstFailureResult.recoveryAmount, 20);
  assert.equal(firstFailureResult.recoveryMessage, "Failed withdrawal amount credited back");
  assert.equal(service.getUserSummary("john_doe").user.withdrawableBalance, 50);
  assert.equal(service.getPayout(failedWithdrawal.id).recovered, true);

  const repeatedFailureResult = service.updateWithdrawalStatus(failedWithdrawal.id, PAYOUT_STATUS.FAILED);
  assert.equal(repeatedFailureResult.recoveryApplied, false);
  assert.equal(repeatedFailureResult.recoveryAmount, 0);
  assert.equal(repeatedFailureResult.recoveryMessage, "Withdrawal was already recovered earlier");
  assert.equal(service.getUserSummary("john_doe").user.withdrawableBalance, 50);
  assert.throws(
    () => service.updateWithdrawalStatus(failedWithdrawal.id, PAYOUT_STATUS.SUCCESS),
    /recovered withdrawal cannot be marked success/
  );
}

function testCannotReconcileTwice() {
  const { service } = createService();
  const sale = service.createSale({ userId: "john_doe", brand: "brand_1", earning: 25 });
  service.reconcileSale(sale.id, "approved");

  assert.throws(() => service.reconcileSale(sale.id, "rejected"), /already been reconciled/);
}

function testAdvanceRunWithoutUserCreatesUserSpecificPayouts() {
  const { service } = createService();
  service.createSale({ userId: "john_doe", brand: "brand_1", earning: 100 });
  service.createSale({ userId: "jane_doe", brand: "brand_2", earning: 50 });

  const result = service.runAdvancePayout();
  assert.equal(result.totalAdvanceAmount, 15);
  assert.equal(result.payouts.length, 2);
  assert.deepEqual(
    result.payouts.map((payout) => payout.userId).sort(),
    ["jane_doe", "john_doe"]
  );
}

function testAdvancePayoutStatusCannotBeUpdatedThroughWithdrawalStatusApi() {
  const { service } = createService();
  service.createSale({ userId: "john_doe", brand: "brand_1", earning: 100 });

  const advance = service.runAdvancePayout("john_doe").payout;

  assert.throws(
    () => service.updateWithdrawalStatus(advance.id, PAYOUT_STATUS.FAILED),
    /withdrawal not found/
  );
}

function testSummaryReturnsAdvancePayoutsAndWithdrawalsTogether() {
  const { service } = createService();
  const sale = service.createSale({ userId: "john_doe", brand: "brand_1", earning: 100 });

  const advance = service.runAdvancePayout("john_doe").payout;
  service.reconcileSale(sale.id, "approved");
  const withdrawal = service.requestWithdrawal({ userId: "john_doe", amount: 50 });

  const summary = service.getUserSummary("john_doe");
  assert.deepEqual(summary.advancePayouts.map((payout) => payout.id), [advance.id]);
  assert.deepEqual(summary.withdrawals.map((item) => item.id), [withdrawal.id]);
  assert.equal(summary.advancePayouts[0].type, "advance");
  assert.equal(summary.withdrawals[0].type, "withdrawal");
  assert.deepEqual(summary.advancePayouts[0].saleIds, [sale.id]);
  assert.equal("saleIds" in summary.withdrawals[0], false);

  assert.deepEqual(service.listAdvancePayouts("john_doe").map((payout) => payout.id), [advance.id]);
  assert.deepEqual(service.listWithdrawals("john_doe").map((item) => item.id), [withdrawal.id]);
}

testAssignmentExample();
testWithdrawalRestrictionAndRecovery();
testCannotReconcileTwice();
testAdvanceRunWithoutUserCreatesUserSpecificPayouts();
testAdvancePayoutStatusCannotBeUpdatedThroughWithdrawalStatusApi();
testSummaryReturnsAdvancePayoutsAndWithdrawalsTogether();

console.log("All payout service tests passed");
