const { InMemoryDb } = require("./inMemoryDb");

function connectDb() {
  return new InMemoryDb();
}

module.exports = { connectDb };
