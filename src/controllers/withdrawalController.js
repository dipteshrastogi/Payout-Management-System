function createWithdrawalController(payoutService) {
  return {
    requestWithdrawal(req, res) {
      res.json(payoutService.requestWithdrawal(req.body));
    },

    listWithdrawals(req, res) {
      res.json(payoutService.listWithdrawals(req.query.userId));
    },

    updateWithdrawalStatus(req, res) {
      res.json(payoutService.updateWithdrawalStatus(req.params.withdrawalId, req.body.status));
    },
  };
}

module.exports = { createWithdrawalController };
