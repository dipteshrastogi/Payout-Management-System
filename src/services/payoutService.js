const { BRANDS, PAYOUT_STATUS, PAYOUT_TYPE, SALE_STATUS } = require("../constants");
const { AppError } = require("../errors");
const { createAdvancePayout } = require("../models/advancePayoutModel");
const { createLedgerEntry } = require("../models/ledgerEntryModel");
const { createSale } = require("../models/saleModel");
const { createUser } = require("../models/userModel");
const { createWithdrawal } = require("../models/withdrawalModel");

const ADVANCE_RATE = 0.1;
const WITHDRAWAL_WAIT_MS = 24 * 60 * 60 * 1000;

class PayoutService {
  constructor(repositories, clock = () => new Date()) {
    this.advancePayoutRepository = repositories.advancePayoutRepository;
    this.ledgerRepository = repositories.ledgerRepository;
    this.saleRepository = repositories.saleRepository;
    this.userRepository = repositories.userRepository;
    this.withdrawalRepository = repositories.withdrawalRepository;
    this.clock = clock;
  }

  createSale({ userId, brand, earning }) {
    this.validateUserId(userId);
    if (!BRANDS.includes(brand)) {
      throw new AppError(`Unknown brand: ${brand}`);
    }
    if (!Number.isFinite(earning) || earning <= 0) {
      throw new AppError("earning must be a positive number");
    }

    this.getOrCreateUser(userId);
    const now = this.now();
    const sale = createSale({
      id: this.saleRepository.nextId(),
      userId,
      brand,
      earning: money(earning),
      now,
    });

    return this.saleRepository.save(sale);
  }

  listSales(userId) {
    return this.saleRepository.findAll(userId);
  }

  runAdvancePayout(userId) {
    if (userId) {
      this.validateUserId(userId);
      return this.runAdvancePayoutForUser(userId);
    }

    const userIds = this.saleRepository.findUserIdsWithPendingAdvanceSales();
    const batches = userIds.map((id) => this.runAdvancePayoutForUser(id));
    const advancedSales = batches.flatMap((batch) => batch.advancedSales);
    const totalAdvanceAmount = money(batches.reduce((sum, batch) => sum + batch.totalAdvanceAmount, 0));

    return {
      payouts: batches.map((batch) => batch.payout).filter(Boolean),
      advancedSales,
      totalAdvanceAmount,
    };
  }

  runAdvancePayoutForUser(userId) {
    const eligibleSales = this.saleRepository.findPendingWithoutAdvance(userId);

    if (eligibleSales.length === 0) {
      return {
        payout: null,
        advancedSales: [],
        totalAdvanceAmount: 0,
      };
    }

    const totalAdvanceAmount = money(
      eligibleSales.reduce((sum, sale) => sum + this.calculateAdvanceAmount(sale), 0)
    );
    const now = this.now();
    const payout = createAdvancePayout({
      id: this.advancePayoutRepository.nextId(),
      userId,
      amount: totalAdvanceAmount,
      status: PAYOUT_STATUS.SUCCESS,
      saleIds: eligibleSales.map((sale) => sale.id),
      now,
    });

    this.advancePayoutRepository.save(payout);

    for (const sale of eligibleSales) {
      this.markAdvancePaid(sale, payout.id, now);
      this.saleRepository.save(sale);
    }

    return {
      payout,
      advancedSales: eligibleSales,
      totalAdvanceAmount,
    };
  }

  reconcileSale(saleId, status) {
    const sale = this.getSale(saleId);
    if (![SALE_STATUS.APPROVED, SALE_STATUS.REJECTED].includes(status)) {
      throw new AppError("status must be approved or rejected");
    }
    if (sale.status !== SALE_STATUS.PENDING) {
      throw new AppError("sale has already been reconciled");
    }

    const now = this.now();
    const finalAdjustmentAmount = this.calculateFinalAdjustment(sale, status);
    this.markReconciled(sale, status, finalAdjustmentAmount, now);
    this.saleRepository.save(sale);

    const reason =
      status === SALE_STATUS.APPROVED ? "approved_sale_final_payout" : "rejected_sale_advance_adjustment";
    this.addToUserBalance(sale.userId, finalAdjustmentAmount, reason, sale.id);

    return {
      sale,
      finalAdjustmentAmount,
      user: this.getOrCreateUser(sale.userId),
    };
  }

  requestWithdrawal({ userId, amount }) {
    this.validateUserId(userId);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AppError("amount must be a positive number");
    }

    const user = this.getOrCreateUser(userId);
    const withdrawalAmount = money(amount);
    if (withdrawalAmount > user.withdrawableBalance) {
      throw new AppError("withdrawal amount exceeds withdrawable balance");
    }

    const nowDate = this.clock();
    const recentBlockingWithdrawal = this.findRecentBlockingWithdrawal(userId, nowDate);
    if (recentBlockingWithdrawal) {
      throw new AppError("only one withdrawal is allowed every 24 hours");
    }

    const now = nowDate.toISOString();
    const withdrawal = createWithdrawal({
      id: this.withdrawalRepository.nextId(),
      userId,
      amount: withdrawalAmount,
      status: PAYOUT_STATUS.INITIATED,
      now,
    });

    this.withdrawalRepository.save(withdrawal);
    this.addToUserBalance(userId, -withdrawalAmount, "withdrawal_initiated", withdrawal.id);
    return withdrawal;
  }

  updateWithdrawalStatus(withdrawalId, status) {
    const withdrawal = this.withdrawalRepository.findById(withdrawalId);
    if (!withdrawal) {
      throw new AppError("withdrawal not found", 404);
    }
    if (!Object.values(PAYOUT_STATUS).includes(status)) {
      throw new AppError("invalid payout status");
    }
    if (withdrawal.recovered && status === PAYOUT_STATUS.SUCCESS) {
      throw new AppError("recovered withdrawal cannot be marked success");
    }

    withdrawal.status = status;
    withdrawal.updatedAt = this.now();

    const isFailureStatus = [PAYOUT_STATUS.FAILED, PAYOUT_STATUS.CANCELLED, PAYOUT_STATUS.REJECTED].includes(status);
    const shouldRecover =
      isFailureStatus &&
      !withdrawal.recovered;
    const wasAlreadyRecovered = isFailureStatus && withdrawal.recovered;

    if (shouldRecover) {
      withdrawal.recovered = true;
      this.addToUserBalance(withdrawal.userId, withdrawal.amount, "withdrawal_failure_recovery", withdrawal.id);
    }

    if (status === PAYOUT_STATUS.SUCCESS) {
      const user = this.getOrCreateUser(withdrawal.userId);
      user.lastSuccessfulWithdrawalAt = withdrawal.updatedAt;
      user.updatedAt = withdrawal.updatedAt;
      this.userRepository.save(user);
    }

    this.withdrawalRepository.save(withdrawal);

    return {
      payout: withdrawal,
      recoveryApplied: shouldRecover,
      recoveryAmount: shouldRecover ? withdrawal.amount : 0,
      recoveryMessage: getRecoveryMessage({ isFailureStatus, shouldRecover, wasAlreadyRecovered }),
      user: this.getOrCreateUser(withdrawal.userId),
    };
  }

  listAdvancePayouts(userId) {
    return this.advancePayoutRepository.findAll(userId);
  }

  listWithdrawals(userId) {
    return this.withdrawalRepository.findAll(userId);
  }

  findRecentBlockingWithdrawal(userId, nowDate) {
    return this.withdrawalRepository.findAll(userId).find((withdrawal) => {
      const blocksRetry = [PAYOUT_STATUS.INITIATED, PAYOUT_STATUS.SUCCESS].includes(withdrawal.status);
      const createdAt = new Date(withdrawal.createdAt);
      return (
        blocksRetry &&
        nowDate.getTime() - createdAt.getTime() < WITHDRAWAL_WAIT_MS
      );
    });
  }

  calculateAdvanceAmount(sale) {
    return money(sale.earning * ADVANCE_RATE);
  }

  calculateFinalAdjustment(sale, status) {
    if (status === SALE_STATUS.APPROVED) {
      return money(sale.earning - sale.advancePaidAmount);
    }
    return money(-sale.advancePaidAmount);
  }

  markAdvancePaid(sale, payoutId, now) {
    sale.advancePaidAmount = this.calculateAdvanceAmount(sale);
    sale.advancePayoutId = payoutId;
    sale.updatedAt = now;
  }

  markReconciled(sale, status, finalAdjustmentAmount, now) {
    sale.status = status;
    sale.finalAdjustmentAmount = finalAdjustmentAmount;
    sale.reconciledAt = now;
    sale.updatedAt = now;
  }

  getUserSummary(userId) {
    const user = this.getOrCreateUser(userId);
    return {
      user,
      sales: this.listSales(userId),
      advancePayouts: this.listAdvancePayouts(userId),
      withdrawals: this.listWithdrawals(userId),
      ledgerEntries: this.ledgerRepository.findAllByUserId(userId),
    };
  }

  getSale(saleId) {
    const sale = this.saleRepository.findById(saleId);
    if (!sale) {
      throw new AppError("sale not found", 404);
    }
    return sale;
  }

  getPayout(payoutId) {
    const payout =
      this.withdrawalRepository.findById(payoutId) ||
      this.advancePayoutRepository.findById(payoutId);
    if (!payout) {
      throw new AppError("payout not found", 404);
    }
    return payout;
  }

  savePayout(payout) {
    if (this.isWithdrawal(payout)) {
      return this.withdrawalRepository.save(payout);
    }
    return this.advancePayoutRepository.save(payout);
  }

  isWithdrawal(payout) {
    return payout.type === PAYOUT_TYPE.WITHDRAWAL;
  }

  getOrCreateUser(userId) {
    this.validateUserId(userId);
    if (!this.userRepository.exists(userId)) {
      const now = this.now();
      this.userRepository.save(createUser({
        id: userId,
        now,
      }));
    }
    return this.userRepository.findById(userId);
  }

  addToUserBalance(userId, amount, reason, referenceId) {
    const user = this.getOrCreateUser(userId);
    const now = this.now();
    user.withdrawableBalance = money(user.withdrawableBalance + amount);
    user.updatedAt = now;
    this.userRepository.save(user);

    const entry = createLedgerEntry({
      id: this.ledgerRepository.nextId(),
      userId,
      amount: money(amount),
      reason,
      referenceId,
      now,
    });
    return this.ledgerRepository.save(entry);
  }

  validateUserId(userId) {
    if (!userId || typeof userId !== "string") {
      throw new AppError("userId is required");
    }
  }

  now() {
    return this.clock().toISOString();
  }
}

function money(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getRecoveryMessage({ isFailureStatus, shouldRecover, wasAlreadyRecovered }) {
  if (!isFailureStatus) {
    return "No recovery needed for this status";
  }
  if (shouldRecover) {
    return "Failed withdrawal amount credited back";
  }
  if (wasAlreadyRecovered) {
    return "Withdrawal was already recovered earlier";
  }
  return "No recovery applied";
}

module.exports = {
  ADVANCE_RATE,
  PayoutService,
  WITHDRAWAL_WAIT_MS,
  money,
};
