// Point de montage de tous les modules. Chaque sprint ajoute ici son routeur
// (activities, reminders…), monté sous /api/v1.
const { Router } = require("express");
const healthRoutes = require("../modules/health/health.routes");
const authRoutes = require("../modules/auth/auth.routes");
const activitiesRoutes = require("../modules/activities/activities.routes");
const remindersRoutes = require("../modules/reminders/reminders.routes");
const tasksRoutes = require("../modules/tasks/tasks.routes");
const discoverRoutes = require("../modules/discover/discover.routes");
const progressRoutes = require("../modules/progress/progress.routes");
const privacyRoutes = require("../modules/privacy/privacy.routes");

const router = Router();

router.use(healthRoutes);
router.use(authRoutes);
router.use(activitiesRoutes);
router.use(remindersRoutes);
router.use(tasksRoutes);
router.use(discoverRoutes);
router.use(progressRoutes);
router.use(privacyRoutes);

module.exports = router;
