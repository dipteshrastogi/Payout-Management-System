const express = require("express");
const { createUserController } = require("../controllers/userController");

function createUserRoutes(payoutService) {
  const router = express.Router();
  const userController = createUserController(payoutService);

  router.get("/:userId/summary", userController.getUserSummary);

  return router;
}

module.exports = { createUserRoutes };
