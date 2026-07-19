const { SALE_STATUS } = require("../constants");

const saleSchema = {
  id: "string, primary key",
  userId: "string, foreign key -> users.id",
  brand: "string",
  status: "pending | approved | rejected",
  earning: "number, greater than 0",
  advancePaidAmount: "number, default 0",
  advancePayoutId: "string or null, foreign key -> advance_payouts.id",
  finalAdjustmentAmount: "number or null",
  reconciledAt: "ISO date string or null",
  createdAt: "ISO date string",
  updatedAt: "ISO date string",
};

function createSale({ id, userId, brand, earning, now }) {
  return {
    id,
    userId,
    brand,
    status: SALE_STATUS.PENDING,
    earning,
    advancePaidAmount: 0,
    advancePayoutId: null,
    finalAdjustmentAmount: null,
    reconciledAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  createSale,
  saleSchema,
};
