const { Router } = require("express");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const s = require("./tasks.schema");
const c = require("./tasks.controller");

const router = Router();
router.use(["/projects", "/tasks"], requireAuth);

router.get("/projects", c.listProjects);
router.post("/projects", validate({ body: s.projectBody }), c.createProject);
router.patch("/projects/:id", validate({ params: s.idParams, body: s.projectBody }), c.renameProject);
router.delete("/projects/:id", validate({ params: s.idParams }), c.deleteProject);

router.get("/tasks", validate({ query: s.listQuery }), c.list);
// Avant /tasks/:id, sinon « upcoming » serait pris pour un identifiant.
router.get("/tasks/upcoming", c.upcoming);
router.post("/tasks", validate({ body: s.createTask }), c.create);
router.get("/tasks/:id", validate({ params: s.idParams }), c.get);
router.patch("/tasks/:id", validate({ params: s.idParams, body: s.updateTask }), c.update);
router.delete("/tasks/:id", validate({ params: s.idParams }), c.remove);

module.exports = router;
