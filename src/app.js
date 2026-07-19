const express = require("express");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const { createPayoutRoutes } = require("./routes/payoutRoutes");
const { createSaleRoutes } = require("./routes/saleRoutes");
const { createUserRoutes } = require("./routes/userRoutes");
const { createWithdrawalRoutes } = require("./routes/withdrawalRoutes");

function createApp(service) {
  const app = express();

  app.use(express.json());

  app.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/sales", createSaleRoutes(service));
  app.use("/payouts", createPayoutRoutes(service));
  app.use("/withdrawals", createWithdrawalRoutes(service));
  app.use("/users", createUserRoutes(service));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
