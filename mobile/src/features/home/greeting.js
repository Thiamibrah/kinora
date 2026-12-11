// Salutation de l'Accueil, selon l'heure du téléphone et ta journée.
//   greeting(new Date(), 'Ibrahima')              → { hello: 'Bonjour', name: 'Ibrahima' }
//   dayLine({ attentionCount: 2, … }, new Date()) → « Deux activités t'attendent. »
// Ton : chaleureux, jamais culpabilisant.

/**
 * La salutation, en deux morceaux affichés sur deux lignes : la formule
 * (petite, au-dessus) et le prénom (grand). Sur une seule ligne,
 * « Bon après-midi Ibrahima » ne tenait pas à côté de la cloche et de l'avatar.
 * @returns {{ hello: string, name: string }}
 */
export function greeting(now, name) {
  const h = now.getHours();
  if (h >= 5 && h < 12) return { hello: 'Bonjour', name };
  if (h >= 12 && h < 18) return { hello: 'Bon après-midi', name };
  if (h >= 18 && h < 23) return { hello: 'Bonsoir', name };
  return { hello: 'Encore debout ?', name };
}

const NUMBER = ['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq'];
const count = (n) => NUMBER[n] ?? String(n);

/**
 * Une phrase qui résume la journée, à partir de /home et des prochaines tâches.
 * La plus utile d'abord : ce qui attend, puis ce qui est dû aujourd'hui,
 * puis un encouragement.
 */
export function dayLine(summary, tasks, now) {
  if (!summary) return null;
  const late = (tasks ?? []).filter((t) => t.overdue).length;
  const today = (tasks ?? []).filter((t) => t.dueToday).length;
  const h = now.getHours();

  if (summary.activeCount === 0) return 'Commence par ajouter ce que tu veux entretenir.';
  if (summary.attentionCount > 0) {
    const n = summary.attentionCount;
    return `${count(n)} activité${n > 1 ? 's' : ''} t'attend${n > 1 ? 'ent' : ''}${h >= 18 ? ', ce soir ou demain' : ''}.`;
  }
  if (late > 0) return `${count(late)} tâche${late > 1 ? 's' : ''} en retard, rien de grave : une à la fois.`;
  if (today > 0) return `${count(today)} tâche${today > 1 ? 's' : ''} prévue${today > 1 ? 's' : ''} aujourd'hui.`;
  if (summary.doneLast7Days > 0) {
    return `Tout est dans le rythme : ${summary.doneLast7Days} séance${summary.doneLast7Days > 1 ? 's' : ''} cette semaine.`;
  }
  return h < 12 ? 'Une belle journée pour commencer quelque chose.' : 'Il reste du temps pour une petite séance.';
}
