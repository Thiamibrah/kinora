// Colle HTTP : lit req.valid (données validées), appelle le service, répond.
const service = require("./auth.service");

async function register(req, res) {
  res.status(201).json(await service.register(req.valid.body));
}

async function login(req, res) {
  res.json(await service.login(req.valid.body));
}

async function logoutAll(req, res) {
  await service.logoutAll(req.user.id);
  res.status(204).end();
}

async function forgotPassword(req, res) {
  await service.forgotPassword(req.valid.body);
  res.json({ message: "Si un compte existe avec cette adresse, un code vient d'être envoyé." });
}

async function resetPassword(req, res) {
  res.json(await service.resetPassword(req.valid.body));
}

async function getMe(req, res) {
  res.json({ user: await service.getMe(req.user.id) });
}

async function updateMe(req, res) {
  res.json({ user: await service.updateMe(req.user.id, req.valid.body) });
}

async function changePassword(req, res) {
  res.json(await service.changePassword(req.user.id, req.valid.body));
}

async function changeEmail(req, res) {
  res.json({ user: await service.changeEmail(req.user.id, req.valid.body) });
}

module.exports = { register, login, logoutAll, forgotPassword, resetPassword, getMe, updateMe, changePassword, changeEmail };
