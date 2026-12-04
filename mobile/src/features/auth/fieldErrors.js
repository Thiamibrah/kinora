// Transforme une erreur de l'API en messages à afficher sous chaque champ.
// L'API renvoie details: [{ field: "password", message: "Au moins 10 caractères." }].
export function fieldErrors(error) {
  const byField = {};
  for (const d of error?.details ?? []) {
    if (d.field && !byField[d.field]) byField[d.field] = d.message;
  }
  return byField;
}
