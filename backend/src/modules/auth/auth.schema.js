// Règles de validation des données reçues par le module auth (Zod).
const { z } = require("zod");

// bcrypt ne prend en compte que les 72 premiers octets : on plafonne à 72.
const password = z
  .string()
  .min(10, "Au moins 10 caractères.")
  .max(72, "72 caractères au maximum.");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Adresse e-mail invalide.")
  .max(254);

// Fuseau horaire IANA valide (« Africa/Conakry ») : on demande au moteur
// JavaScript s'il le connaît.
const timezone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Fuseau horaire inconnu.");

const displayName = z.string().trim().min(1, "Indique ton prénom.").max(50);

const register = z.object({
  email,
  password,
  displayName,
  timezone: timezone.optional(),
  consentAnalytics: z.boolean().optional(),
});

const login = z.object({ email, password: z.string().min(1).max(72) });

const forgotPassword = z.object({ email });

const resetPassword = z.object({
  email,
  code: z.string().regex(/^\d{6}$/, "Le code contient 6 chiffres."),
  newPassword: password,
});

const updateMe = z
  .object({ displayName, timezone, consentAnalytics: z.boolean() })
  .partial()
  .refine((d) => Object.keys(d).length > 0, "Aucun champ à modifier.");

const changePassword = z.object({
  currentPassword: z.string().min(1, "Indique ton mot de passe actuel.").max(72),
  newPassword: password,
});

const changeEmail = z.object({
  email,
  currentPassword: z.string().min(1, "Indique ton mot de passe actuel.").max(72),
});

module.exports = { register, login, forgotPassword, resetPassword, updateMe, changePassword, changeEmail };
