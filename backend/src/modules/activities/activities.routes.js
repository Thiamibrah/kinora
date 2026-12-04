const { Router } = require("express");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const s = require("./activities.schema");
const c = require("./activities.controller");

const router = Router();
router.use(["/activity-types", "/activity-categories", "/activities", "/home"], requireAuth);

router.get("/activity-types", c.listTypes);
router.get("/activity-categories", c.listCategories);
router.post("/activity-categories", validate({ body: s.createCategory }), c.createCategory);

router.get("/activities", validate({ query: s.listQuery }), c.list);
router.post("/activities", validate({ body: s.createActivity }), c.create);
router.get("/activities/:id", validate({ params: s.idParams }), c.get);
router.patch("/activities/:id", validate({ params: s.idParams, body: s.updateActivity }), c.update);
router.delete("/activities/:id", validate({ params: s.idParams }), c.remove);

router.get("/activities/:id/logs", validate({ params: s.idParams, query: s.logsQuery }), c.listLogs);
router.post("/activities/:id/logs", validate({ params: s.idParams, body: s.createLog }), c.createLog);
router.delete("/activities/:id/logs/:logId", validate({ params: s.logParams }), c.removeLog);

// Tableau de bord de l'Accueil (un seul appel pour tout l'écran).
router.get("/home", c.home);

module.exports = router;
