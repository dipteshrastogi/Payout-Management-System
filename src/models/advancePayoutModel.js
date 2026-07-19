const advancePayoutSchema = {
  id: "string, primary key",
  userId: "string, foreign key -> users.id",
  type: "advance",
  amount: "number, greater than 0",
  status: "initiated | success | failed | cancelled | rejected",
  saleIds: "array of sale IDs included in this advance payout",
  createdAt: "ISO date string",
  updatedAt: "ISO date string",
};

function createAdvancePayout({ id, userId, amount, status, saleIds, now }) {
  return {
    id,
    userId,
    type: "advance",
    amount,
    status,
    saleIds,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  advancePayoutSchema,
  createAdvancePayout,
};
