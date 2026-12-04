const service = require("./tasks.service");

// req.user = { id, timezone } (posé par requireAuth).
module.exports = {
  listProjects: async (req, res) => res.json({ projects: await service.listProjects(req.user) }),
  createProject: async (req, res) => res.status(201).json({ project: await service.createProject(req.user, req.valid.body) }),
  renameProject: async (req, res) =>
    res.json({ project: await service.renameProject(req.user, req.valid.params.id, req.valid.body) }),
  deleteProject: async (req, res) => {
    await service.deleteProject(req.user, req.valid.params.id);
    res.status(204).end();
  },

  list: async (req, res) => res.json({ tasks: await service.listTasks(req.user, req.valid.query) }),
  upcoming: async (req, res) => res.json({ tasks: await service.upcoming(req.user) }),
  get: async (req, res) => res.json({ task: await service.getTask(req.user, req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ task: await service.createTask(req.user, req.valid.body) }),
  update: async (req, res) => res.json({ task: await service.updateTask(req.user, req.valid.params.id, req.valid.body) }),
  remove: async (req, res) => {
    await service.deleteTask(req.user, req.valid.params.id);
    res.status(204).end();
  },
};
