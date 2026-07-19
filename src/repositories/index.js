const { AdvancePayoutRepository } = require("./advancePayoutRepository");
const { LedgerRepository } = require("./ledgerRepository");
const { SaleRepository } = require("./saleRepository");
const { UserRepository } = require("./userRepository");
const { WithdrawalRepository } = require("./withdrawalRepository");

function createRepositories(db) {
  return {
    advancePayoutRepository: new AdvancePayoutRepository(db),
    ledgerRepository: new LedgerRepository(db),
    saleRepository: new SaleRepository(db),
    userRepository: new UserRepository(db),
    withdrawalRepository: new WithdrawalRepository(db),
  };
}

module.exports = {
  createRepositories,
  AdvancePayoutRepository,
  LedgerRepository,
  SaleRepository,
  UserRepository,
  WithdrawalRepository,
};
