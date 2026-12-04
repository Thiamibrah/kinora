// Dates et regroupements des tâches. Les échéances sont des JOURS "AAAA-MM-JJ" :
// comparer deux chaînes de ce format revient à comparer les dates.

const pad = (n) => String(n).padStart(2, '0');

/** Jour local du téléphone, décalé de `offset` jours : "2026-12-02". */
export function localDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shortDate(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** « Aujourd'hui », « Demain », « En retard · lun. 30 nov. », « ven. 4 déc. »… */
export function dueLabel(task) {
  if (!task.dueOn) return null;
  if (task.overdue) return `En retard · ${shortDate(task.dueOn)}`;
  if (task.dueOn === localDay(0)) return "Aujourd'hui";
  if (task.dueOn === localDay(1)) return 'Demain';
  return shortDate(task.dueOn);
}

export const PRIORITY_COLOR = { high: '#E39A4C', normal: '#A99F92', low: '#6E655B' };

/** Sections de la liste « À faire », dans l'ordre d'affichage. */
export function groupTasks(tasks) {
  const today = localDay(0);
  const in7 = localDay(7);
  const groups = [
    { key: 'late', title: 'En retard', items: [] },
    { key: 'today', title: "Aujourd'hui", items: [] },
    { key: 'week', title: 'Cette semaine', items: [] },
    { key: 'later', title: 'Plus tard', items: [] },
    { key: 'none', title: 'Sans échéance', items: [] },
  ];
  const by = Object.fromEntries(groups.map((g) => [g.key, g]));
  for (const t of tasks) {
    if (!t.dueOn) by.none.items.push(t);
    else if (t.dueOn < today) by.late.items.push(t);
    else if (t.dueOn === today) by.today.items.push(t);
    else if (t.dueOn <= in7) by.week.items.push(t);
    else by.later.items.push(t);
  }
  return groups.filter((g) => g.items.length > 0);
}
