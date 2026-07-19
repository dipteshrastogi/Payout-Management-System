class WithdrawalRepository {
  constructor(db) {
    this.db = db;
  }

  nextId() {
    return this.db.nextId("withdrawal");
  }

  findById(withdrawalId) {
    return this.db.withdrawals.get(withdrawalId) || null;
  }

  findAll(userId) {
    return Array.from(this.db.withdrawals.values()).filter(
      (withdrawal) => !userId || withdrawal.userId === userId
    );
  }

  save(withdrawal) {
    this.db.withdrawals.set(withdrawal.id, withdrawal);
    return withdrawal;
  }
}

module.exports = { WithdrawalRepository };
