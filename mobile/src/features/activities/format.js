// Petits textes affichés dans les écrans d'activités, au même endroit pour
// rester cohérents partout. Ton : encourager, jamais culpabiliser.

const UNIT = { day: 'jour', week: 'semaine', month: 'mois' };
const EVERY = { day: 'Chaque jour', week: 'Chaque semaine', month: 'Chaque mois' };

/** « Chaque jour », « 3 fois par semaine »… */
export function frequencyLabel(count, unit) {
  if (count === 1) return EVERY[unit];
  return `${count} fois par ${UNIT[unit]}`;
}

export const PRIORITY_LABEL = { low: 'Basse', normal: 'Normale', high: 'Haute' };

/** « aujourd'hui », « hier », « il y a 6 jours », « pas encore commencée ». */
export function sinceLabel(daysSinceLast) {
  if (daysSinceLast === null || daysSinceLast === undefined) return 'pas encore commencée';
  if (daysSinceLast === 0) return "aujourd'hui";
  if (daysSinceLast === 1) return 'hier';
  return `il y a ${daysSinceLast} jours`;
}

/** Message doux pour une activité à reprendre. */
export function resumeMessage(activity) {
  if (activity.daysSinceLast === null) return 'Prête à commencer quand tu veux.';
  return `${activity.daysSinceLast} jours depuis ta dernière séance. Un petit pas aujourd'hui ?`;
}

/** « 24 nov., 07:40 » */
export function shortDateTime(iso) {
  return new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Résumé lisible des données d'une séance (« 4 pages · sourate 18 »). */
export function logDataLabel(data, fields) {
  return (fields ?? [])
    .filter((f) => data?.[f.key] !== undefined && data[f.key] !== '')
    .map((f) => `${f.label.replace(/ \(.*\)$/, '')} : ${data[f.key]}`)
    .join(' · ');
}
