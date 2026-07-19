class InMemoryDb {
  constructor() {
    this.users = new Map();
    this.sales = new Map();
    this.advancePayouts = new Map();
    this.withdrawals = new Map();
    this.ledgerEntries = new Map();
    this.counters = {
      sale: 0,
      advance_payout: 0,
      withdrawal: 0,
      ledger: 0,
    };
  }

  nextId(prefix) {
    this.counters[prefix] += 1;
    return `${prefix}_${this.counters[prefix]}`;
  }
}

module.exports = { InMemoryDb };
