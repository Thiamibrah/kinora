// Export et suppression des données d'un compte.
const prisma = require("../../config/prisma");

/** Tout ce qui appartient à l'utilisateur, table par table. */
async function exportAll(userId) {
  const id = Number(userId);
  const [user, preferences, categories, activities, reminderEvents, projects, tasks, assignments, interactions, saved] =
    await Promise.all([
      prisma.user.findUnique({ where: { id } }),
      prisma.userPreference.findUnique({ where: { userId: id } }),
      prisma.activityCategory.findMany({ where: { userId: id } }),
      prisma.activity.findMany({ where: { userId: id }, include: { logs: { orderBy: { doneAt: "asc" } } } }),
      prisma.reminderEvent.findMany({ where: { userId: id }, orderBy: { occurredAt: "asc" } }),
      prisma.project.findMany({ where: { userId: id } }),
      prisma.task.findMany({ where: { userId: id }, orderBy: { createdAt: "asc" } }),
      prisma.discoveryAssignment.findMany({
        where: { userId: id },
        include: { discovery: { select: { slug: true, title: true, creator: true, category: true } } },
        orderBy: { day: "asc" },
      }),
      prisma.discoveryInteraction.findMany({ where: { userId: id }, orderBy: { createdAt: "asc" } }),
      prisma.savedDiscovery.findMany({ where: { userId: id }, include: { discovery: { select: { slug: true, title: true } } } }),
    ]);
  return { user, preferences, categories, activities, reminderEvents, projects, tasks, assignments, interactions, saved };
}

/** Supprime le compte : toutes les tables liées suivent (onDelete: Cascade). */
function deleteUser(userId) {
  return prisma.user.delete({ where: { id: Number(userId) } });
}

module.exports = { exportAll, deleteUser };
