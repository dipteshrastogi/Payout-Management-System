const SALE_STATUS = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});

const PAYOUT_TYPE = Object.freeze({
  ADVANCE: "advance",
  WITHDRAWAL: "withdrawal",
});

const PAYOUT_STATUS = Object.freeze({
  INITIATED: "initiated",
  SUCCESS: "success",
  FAILED: "failed",
  CANCELLED: "cancelled",
  REJECTED: "rejected",
});

const BRANDS = Object.freeze(["brand_1", "brand_2", "brand_3"]);

module.exports = {
  SALE_STATUS,
  PAYOUT_TYPE,
  PAYOUT_STATUS,
  BRANDS,
};
