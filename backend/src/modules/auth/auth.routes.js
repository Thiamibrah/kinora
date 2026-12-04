const { Router } = require("express");
const validate = require("../../middlewares/validate");
const requireAuth = require("../../middlewares/requireAuth");
const { authLimiter } = require("../../middlewares/rateLimit");
const schema = require("./auth.schema");
const controller = require("./auth.controller");

const router = Router();

// Routes publiques, limitées en nombre d'essais (anti force brute).
router.post("/auth/register", authLimiter, validate({ body: schema.register }), controller.register);
router.post("/auth/login", authLimiter, validate({ body: schema.login }), controller.login);
router.post("/auth/password/forgot", authLimiter, validate({ body: schema.forgotPassword }), controller.forgotPassword);
router.post("/auth/password/reset", authLimiter, validate({ body: schema.resetPassword }), controller.resetPassword);

// Routes réservées à un utilisateur connecté.
router.post("/auth/logout-all", requireAuth, controller.logoutAll);
router.get("/me", requireAuth, controller.getMe);
router.patch("/me", requireAuth, validate({ body: schema.updateMe }), controller.updateMe);
// Changements sensibles : mot de passe actuel exigé, essais limités.
router.post("/me/password", requireAuth, authLimiter, validate({ body: schema.changePassword }), controller.changePassword);
router.post("/me/email", requireAuth, authLimiter, validate({ body: schema.changeEmail }), controller.changeEmail);

module.exports = router;
