const { createApp } = require("./app");
const { connectDb } = require("./db/connection");
const { createRepositories } = require("./repositories");
const { PayoutService } = require("./services/payoutService");

const port = Number(process.env.PORT || 3000);
const db = connectDb();
const repositories = createRepositories(db);
const service = new PayoutService(repositories);
const app = createApp(service);

app.listen(port, () => {
  console.log(`Payout API running on http://localhost:${port}`);
});
