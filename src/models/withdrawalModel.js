const withdrawalSchema = {
  id: "string, primary key",
  userId: "string, foreign key -> users.id",
  type: "withdrawal",
  amount: "number, greater than 0",
  status: "initiated | success | failed | cancelled | rejected",
  recovered: "boolean, used for failed withdrawal recovery idempotency",
  createdAt: "ISO date string",
  updatedAt: "ISO date string",
};

function createWithdrawal({ id, userId, amount, status, now }) {
  return {
    id,
    userId,
    type: "withdrawal",
    amount,
    status,
    recovered: false,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  createWithdrawal,
  withdrawalSchema,
};
