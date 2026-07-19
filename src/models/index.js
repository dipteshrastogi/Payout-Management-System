const { ledgerEntrySchema } = require("./ledgerEntryModel");
const { advancePayoutSchema } = require("./advancePayoutModel");
const { saleSchema } = require("./saleModel");
const { userSchema } = require("./userModel");
const { withdrawalSchema } = require("./withdrawalModel");

const schemas = {
  users: userSchema,
  sales: saleSchema,
  advancePayouts: advancePayoutSchema,
  withdrawals: withdrawalSchema,
  ledgerEntries: ledgerEntrySchema,
};

module.exports = { schemas };
