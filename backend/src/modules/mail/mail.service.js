// Envoi d'e-mails. Aucun fournisseur réel pour l'instant (décision en attente) :
// - console : le message s'affiche dans le terminal du serveur ;
// - mock    : le message est gardé dans `outbox`, que les tests lisent.
const env = require("../../config/env");

const outbox = [];

async function send({ to, subject, text }) {
  if (env.MAIL_PROVIDER === "mock") {
    outbox.push({ to, subject, text });
    return;
  }
  console.log(`\n[e-mail] à ${to}\n  objet : ${subject}\n  ${text.replace(/\n/g, "\n  ")}\n`);
}

module.exports = { send, outbox };
