const express = require("express");
const { createWithdrawalController } = require("../controllers/withdrawalController");

function createWithdrawalRoutes(payoutService) {
  const router = express.Router();
  const withdrawalController = createWithdrawalController(payoutService);

  router.post("/", withdrawalController.requestWithdrawal);
  router.get("/", withdrawalController.listWithdrawals);
  router.post("/:withdrawalId/status", withdrawalController.updateWithdrawalStatus);

  return router;
}

module.exports = { createWithdrawalRoutes };
