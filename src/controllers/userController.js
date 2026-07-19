function createUserController(payoutService) {
  return {
    getUserSummary(req, res) {
      res.json(payoutService.getUserSummary(req.params.userId));
    },
  };
}

module.exports = { createUserController };
