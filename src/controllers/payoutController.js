function createPayoutController(payoutService) {
  return {
    runAdvancePayout(req, res) {
      res.json(payoutService.runAdvancePayout(req.body.userId));
    },

    listAdvancePayouts(req, res) {
      res.json(payoutService.listAdvancePayouts(req.query.userId));
    },
  };
}

module.exports = { createPayoutController };
