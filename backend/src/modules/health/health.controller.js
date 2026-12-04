const healthService = require("./health.service");

async function getHealth(req, res) {
  const status = await healthService.getStatus();
  res.status(status.status === "ok" ? 200 : 503).json(status);
}

module.exports = { getHealth };
