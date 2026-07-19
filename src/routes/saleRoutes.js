const express = require("express");
const { createSaleController } = require("../controllers/saleController");

function createSaleRoutes(payoutService) {
  const router = express.Router();
  const saleController = createSaleController(payoutService);

  router.post("/", saleController.createSale);
  router.get("/", saleController.listSales);
  router.post("/:saleId/reconcile", saleController.reconcileSale);

  return router;
}

module.exports = { createSaleRoutes };
