class LedgerRepository {
  constructor(db) {
    this.db = db;
  }

  nextId() {
    return this.db.nextId("ledger");
  }

  findAllByUserId(userId) {
    return Array.from(this.db.ledgerEntries.values()).filter((entry) => entry.userId === userId);
  }

  save(entry) {
    this.db.ledgerEntries.set(entry.id, entry);
    return entry;
  }
}

module.exports = { LedgerRepository };
