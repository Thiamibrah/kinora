// Seul endroit de l'application qui parle au serveur.
// Les écrans n'appellent jamais fetch() directement : ils passent par ici.
//
// Adresse du serveur : variable EXPO_PUBLIC_API_URL dans mobile/.env.
// Sur ton téléphone, « localhost » désigne le téléphone lui-même : il faut
// l'adresse IP du PC sur le Wi-Fi, ex. http://192.168.1.20:3000/api/v1
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

/** Erreur renvoyée par l'API, avec le code stable défini côté serveur. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Appelle l'API et renvoie le JSON. Lève ApiError si la réponse est une
 * erreur, ou si le serveur est injoignable (code NETWORK_ERROR).
 *   const health = await api('/health');
 *   await api('/activities', { method: 'POST', body: { name: 'Lecture' } });
 */
// Délai maximum d'une requête. Le serveur gratuit de Render s'endort après
// 15 minutes sans visite et met 30 à 60 secondes à se réveiller : la première
// requête doit pouvoir attendre jusque-là (avec 8 s, l'app abandonnait avant
// le réveil et affichait « Serveur injoignable »).
const TIMEOUT_MS = 75000;

export async function api(path, { method = 'GET', body, token } = {}) {
  let res;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Serveur injoignable. Vérifie ta connexion Internet, puis réessaie.');
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ApiError(res.status, e.code ?? 'UNKNOWN', e.message ?? 'Erreur inattendue.', e.details);
  }
  return data;
}
