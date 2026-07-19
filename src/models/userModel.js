const userSchema = {
  id: "string, primary key",
  withdrawableBalance: "number, default 0",
  lastSuccessfulWithdrawalAt: "ISO date string or null",
  createdAt: "ISO date string",
  updatedAt: "ISO date string",
};

function createUser({ id, now }) {
  return {
    id,
    withdrawableBalance: 0,
    lastSuccessfulWithdrawalAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  createUser,
  userSchema,
};
