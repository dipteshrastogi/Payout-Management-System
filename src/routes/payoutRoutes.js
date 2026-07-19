const express = require("express");
const { createPayoutController } = require("../controllers/payoutController");

function createPayoutRoutes(payoutService) {
  const router = express.Router();
  const payoutController = createPayoutController(payoutService);

  router.get("/advance", payoutController.listAdvancePayouts);
  router.post("/advance/run", payoutController.runAdvancePayout);

  return router;
}

module.exports = { createPayoutRoutes };
