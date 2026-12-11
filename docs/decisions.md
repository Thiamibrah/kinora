# Décisions KINORA

Chaque décision importante est notée ici avec sa date et sa raison, pour qu'on
puisse toujours retrouver *pourquoi* le projet est comme il est.

| # | Date | Décision | Raison |
|---|------|----------|--------|
| 1 | 2026-11-18 | Le produit s'appelle **KINORA** (et non MyLife). | « MyLife » est très répandu : difficile à trouver dans les stores et à déposer. |
| 2 | 2026-11-18 | Un seul dépôt `Documents\kinora`, avec `mobile/` et `backend/`, séparé de Noushi Eats. | Un produit = un dépôt ; on ne mélange pas avec le stage. |
| 3 | 2026-11-18 | **Android d'abord**, iOS plus tard. | Test sur téléphone avec Expo Go puis un development build ; le push iOS en production exige un compte Apple payant. |
| 4 | 2026-11-18 | Pas d'intégration d'API musicale au MVP : catalogue rédigé + liens de recherche externes. | Spotify : mode développement limité à 5 utilisateurs Premium et endpoints retirés (fév. 2026). Deezer : API suspendue en 2025. |
| 5 | 2026-11-18 | Direction visuelle **sombre chaud** : fond brun-noir `#13110F`, accent ambre `#E39A4C`, texte ivoire `#F1EADF`, titres Instrument Serif italique, texte Manrope, chiffres IBM Plex Mono. Mode clair ivoire en option. | Correspond à la planche d'inspiration choisie par le fondateur ; ton calme et personnel, distinct des applis de productivité. |

| 6 | 2026-11-24 | Les activités **sensibles** (type « Lecture du Coran », et toute activité que l'utilisateur marque comme sensible) sont **exclues par défaut des statistiques anonymes** : seul « une activité a été faite » sera compté, sans type, nom ni contenu. Champ `activities.is_sensitive`. | Pratique religieuse = donnée sensible (RGPD art. 9, loi guinéenne L/2016/037) ; protection maximale par défaut. |

| 7 | 2026-11-24 | Rappels, **option A** : le serveur calcule le plan (`GET /reminders/plan`, toutes les règles dans `reminderPlan.js`), le téléphone programme des **notifications locales**. | Fonctionne dans Expo Go (qui ne reçoit plus les notifications envoyées par un serveur sur Android), sans hébergement ni Firebase. Le passage à l'option B (envoi par le serveur) réutilisera la même fonction. |
| 8 | 2026-11-24 | Une notification d'activité **protégée** affiche un texte neutre (« KINORA — Un moment pour toi aujourd'hui ? ») sur l'écran verrouillé. | Prolonge la décision 6 : personne ne lit la pratique religieuse par-dessus l'épaule. |

| 9 | 2026-12-02 | Tâches : sous-tâches sur **un seul niveau**, qui suivent le projet de leur tâche principale ; terminer la principale termine ses sous-tâches, l'inverse n'est pas automatique ; l'échéance est un **jour** (pas d'heure) ; supprimer un projet garde ses tâches. | Simple à comprendre ; « en retard » ne dépend pas du fuseau ; on ne perd jamais une tâche en rangeant ses projets. |

| 10 | 2026-12-04 | Suppression du compte **immédiate et définitive** (mot de passe + mot « SUPPRIMER »), pas de délai de grâce de 30 jours ; export JSON complet partagé par la feuille de partage Android. | Plus simple et plus clair au MVP ; le délai de grâce prévu au cahier des charges pourra venir plus tard. |
| 11 | 2026-12-04 | **Thème sombre uniquement** pour le MVP ; le mode clair est reporté. | Les couleurs sont fixées au chargement de chaque écran : un vrai mode clair demande de revoir tous les composants. |

| 12 | 2026-12-04 | **La voix de KINORA** (`expo-speech`, synthèse du téléphone, hors ligne, fr-FR) parle : à l'enregistrement d'un rappel (confirmation), quand un rappel arrive app ouverte, quand on ouvre l'app depuis un rappel, après un report. Activée par défaut, coupable dans Rappels (réglage gardé sur le téléphone). Activité protégée : phrase neutre, jamais son nom. | Demande du fondateur. App fermée, aucun code ne tourne dans Expo Go : la voix ne peut pas lire un rappel tant que l'app n'est pas ouverte. |

| 13 | 2026-12-11 | Mise en ligne : base **Neon** (gratuite, sans expiration), serveur **Render** gratuit (`render.yaml`, région Francfort), application Android construite par **EAS Build** (APK, profil `preview`). Notifications serveur (Firebase) dans un second temps. | Gratuit de bout en bout ; la base gratuite de Render expire après 30 jours ; la compilation se fait dans le cloud, pas sur le PC infecté. Limite : le serveur Render gratuit s'endort après 15 min (réveil 30 à 60 s). |

| 14 | 2026-12-11 | Le nom **KINORA est maintenu** (proposition « Lock In » écartée). | « Lock In » évoque la discipline sous pression, à l'opposé de « encourager sans culpabiliser » ; nom très répandu parmi les apps de concentration ; toute l'identité (icône, identifiants, serveur) est déjà KINORA. Piste : « Lock In » comme nom d'un futur mode concentration. |

## Idées pour plus tard (demandées par le fondateur)

- Voix : choisir une autre voix ou vitesse ; message vocal pour l'Accueil (« Bonjour, deux activités t'attendent »).

## En attente de validation
- Rédaction des premières fiches Discover : qui écrit ?
- Hébergement du backend (à décider avant le sprint Rappels).
- Langue : français seul au MVP, ou français + anglais ?
- KINORA est-il destiné à d'autres utilisateurs à terme, ou d'abord à un usage personnel ?
