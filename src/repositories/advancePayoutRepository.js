class AdvancePayoutRepository {
  constructor(db) {
    this.db = db;
  }

  nextId() {
    return this.db.nextId("advance_payout");
  }

  findById(advancePayoutId) {
    return this.db.advancePayouts.get(advancePayoutId) || null;
  }

  findAll(userId) {
    return Array.from(this.db.advancePayouts.values()).filter(
      (advancePayout) => !userId || advancePayout.userId === userId
    );
  }

  save(advancePayout) {
    this.db.advancePayouts.set(advancePayout.id, advancePayout);
    return advancePayout;
  }
}

module.exports = { AdvancePayoutRepository };
