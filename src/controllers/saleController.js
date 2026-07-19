function createSaleController(payoutService) {
  return {
    createSale(req, res) {
      res.json(payoutService.createSale(req.body));
    },

    listSales(req, res) {
      res.json(payoutService.listSales(req.query.userId));
    },

    reconcileSale(req, res) {
      res.json(payoutService.reconcileSale(req.params.saleId, req.body.status));
    },
  };
}

module.exports = { createSaleController };
