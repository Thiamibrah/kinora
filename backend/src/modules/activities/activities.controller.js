const service = require("./activities.service");

// req.user = { id, timezone } (posé par requireAuth).
module.exports = {
  listTypes: (req, res) => res.json({ types: service.listTypes() }),
  listCategories: async (req, res) => res.json({ categories: await service.listCategories(req.user) }),
  createCategory: async (req, res) => res.status(201).json({ category: await service.createCategory(req.user, req.valid.body) }),

  list: async (req, res) => res.json({ activities: await service.listActivities(req.user, req.valid.query.status) }),
  get: async (req, res) => res.json({ activity: await service.getActivity(req.user, req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ activity: await service.createActivity(req.user, req.valid.body) }),
  update: async (req, res) => res.json({ activity: await service.updateActivity(req.user, req.valid.params.id, req.valid.body) }),
  remove: async (req, res) => {
    await service.deleteActivity(req.user, req.valid.params.id);
    res.status(204).end();
  },

  listLogs: async (req, res) => res.json({ logs: await service.listLogs(req.user, req.valid.params.id, req.valid.query.limit) }),
  createLog: async (req, res) => res.status(201).json({ log: await service.createLog(req.user, req.valid.params.id, req.valid.body) }),
  removeLog: async (req, res) => {
    await service.deleteLog(req.user, req.valid.params.id, req.valid.params.logId);
    res.status(204).end();
  },

  home: async (req, res) => res.json(await service.home(req.user)),
};
