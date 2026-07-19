const { AppError } = require("../errors");

function notFoundHandler(req, res) {
  res.status(404).json({ error: "route not found" });
}

function errorHandler(error, req, res, next) {
  const statusCode = error instanceof AppError ? error.statusCode : 500;
  res.status(statusCode).json({
    error: error.message || "Internal server error",
  });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
