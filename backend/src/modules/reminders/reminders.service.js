const AppError = require("../../utils/AppError");
const { DAY_MS } = require("../../utils/days");
const repo = require("./reminders.repository");
const { planReminders } = require("./reminderPlan");

function toPrefsView(p) {
  return {
    remindersEnabled: p.remindersEnabled,
    defaultReminderTime: p.defaultReminderTime,
    quietStart: p.quietStart,
    quietEnd: p.quietEnd,
    maxRemindersPerDay: p.maxRemindersPerDay,
  };
}

async function getPreferences(user) {
  return toPrefsView(await repo.getOrCreatePreferences(user.id));
}

async function updatePreferences(user, changes) {
  return toPrefsView(await repo.updatePreferences(user.id, changes));
}

/** Plan des notifications des 14 prochains jours (le téléphone les programme). */
async function getPlan(user, now = new Date()) {
  const [prefs, activities] = await Promise.all([
    repo.getOrCreatePreferences(user.id),
    repo.activeActivities(user.id),
  ]);
  return {
    generatedAt: now.toISOString(),
    notifications: planReminders({ activities, prefs, now, timezone: user.timezone }),
  };
}

async function snooze(user, activityId, days, now = new Date()) {
  const activity = await repo.findActivity(user.id, activityId);
  if (!activity) throw new AppError(404, "ACTIVITY_NOT_FOUND", "Activité introuvable.");
  const until = new Date(now.getTime() + days * DAY_MS);
  await repo.setSnooze(activity.id, until);
  await repo.createEvent(user.id, activity.id, "snoozed");
  return { snoozedUntil: until.toISOString() };
}

async function recordEvent(user, { activityId, kind }) {
  if (activityId != null && !(await repo.findActivity(user.id, activityId))) {
    throw new AppError(404, "ACTIVITY_NOT_FOUND", "Activité introuvable.");
  }
  await repo.createEvent(user.id, activityId, kind);
}

async function history(user) {
  const events = await repo.listEvents(user.id, 30);
  return events.map((e) => ({ id: e.id, kind: e.kind, occurredAt: e.occurredAt, activity: e.activity }));
}

module.exports = { getPreferences, updatePreferences, getPlan, snooze, recordEvent, history };
