const ledgerEntrySchema = {
  id: "string, primary key",
  userId: "string, foreign key -> users.id",
  amount: "number, positive credit or negative debit",
  reason: "string",
  referenceId: "string, sale ID or payout ID",
  createdAt: "ISO date string",
};

function createLedgerEntry({ id, userId, amount, reason, referenceId, now }) {
  return {
    id,
    userId,
    amount,
    reason,
    referenceId,
    createdAt: now,
  };
}

module.exports = {
  createLedgerEntry,
  ledgerEntrySchema,
};
