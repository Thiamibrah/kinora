// Calculs en « jours du calendrier » dans le fuseau de l'utilisateur.
// Exemple : une séance faite hier à 23 h à Conakry compte pour « hier », même
// si en heure UTC c'était déjà aujourd'hui. Toutes les dates sont stockées en
// UTC ; on ne les convertit qu'au moment de compter les jours.

const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-11-24" : la date du jour local de `date` dans le fuseau `timezone`. */
function localDay(date, timezone) {
  // Le format en-CA donne directement AAAA-MM-JJ.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Numéro de jour (nombre de jours depuis 1970) d'une chaîne AAAA-MM-JJ. */
function dayNumber(isoDay) {
  const [y, m, d] = isoDay.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

/** Nombre de jours calendaires entre `past` et `now` (0 = même jour). */
function daysBetween(past, now, timezone) {
  return dayNumber(localDay(now, timezone)) - dayNumber(localDay(past, timezone));
}

/** Inverse de dayNumber : 20416 → "2025-11-24". */
function dayFromNumber(n) {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** "07:30" → 450 (minutes depuis minuit). */
function minutesOf(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Décalage (en ms) entre l'heure locale du fuseau et l'heure UTC à cet instant.
function offsetMs(date, timezone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(date).map((p) => [p.type, p.value])
  );
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * L'instant UTC correspondant à « tel jour, telle heure » dans un fuseau.
 * Ex. ("2026-11-25", "08:00", "Africa/Conakry") → 2026-11-25T08:00:00Z (UTC+0)
 *     ("2026-11-25", "08:00", "Europe/Paris")   → 2026-11-25T07:00:00Z (UTC+1)
 */
function zonedTimeToUtc(isoDay, hhmm, timezone) {
  const [y, mo, d] = isoDay.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let t = guess - offsetMs(new Date(guess), timezone);
  // Deuxième passe : corrige le cas d'un changement d'heure (été/hiver) entre les deux.
  t = guess - offsetMs(new Date(t), timezone);
  return new Date(t);
}

module.exports = { DAY_MS, localDay, dayNumber, daysBetween, dayFromNumber, minutesOf, zonedTimeToUtc };
