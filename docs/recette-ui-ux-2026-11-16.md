# Revue UI / UX avant déploiement — 16 novembre 2026

Deux agents distincts ont examiné le code des interfaces : UI (présentation, responsive,
accessibilité visuelle) et UX (saisie, navigation, retours et confirmations).
Les corrections restent locales et conservent les modifications déjà présentes.
Cette revue ne constitue pas une garantie d'absence de défaut sur toute l'application.

## Corrections de ce lot

- Navigation mobile défilable en hauteur, marque dégagée du bouton de fermeture.
- Titres, fil d'Ariane, actions, filtres et confirmations mieux contenus sur petite largeur.
- Libellés des filtres associés aux champs ; identifiants uniques entre instances.
- Rattachement lisible dans le menu du compte, terminologie « CSST » cohérente.
- Audit : longues valeurs et pagination adaptables ; une page hors limites revient
  à la dernière page disponible sans modifier les filtres ni la confidentialité des adresses IP.
- Messageries publique et interne : brouillon conservé après refus ou échec réseau,
  effacé seulement après réussite ; historique public conservé après refus d'envoi.
- Déclaration : protection contre la remise à zéro native des champs après refus serveur.
- Confirmations de référentiels et de rôles : annulation désactivée pendant une requête en cours.
- Suppression partagée (comptes, CSST, directions, QR codes) : le refus disparaît après
  annulation et ne revient pas à la réouverture sans nouvelle tentative.

## Limites de validation

Contrôles automatiques de ce lot : 73 tests ciblés réussis (UI : 7 ; UX : 49 ;
listes, reporting et audit : 17), ESLint sur `src` et `next.config.ts` sans erreur,
et `git diff --check` sans défaut. Le build de production Webpack a terminé avec un code
de sortie 0, TypeScript et génération des pages compris. Il émet un avertissement de dépendance
dynamique provenant de `file-type`. Turbopack reste affecté par le problème de lancement
de son processus CSS constaté dans cet environnement ; le build validé utilise `--webpack`.

Les outils de contrôle visuel ont échoué au démarrage avec « failed to write kernel assets ».
La revue du responsive repose donc sur le code, pas sur une recette navigateur réelle.
Les tests ciblés remplacent Prisma et les actions d'envoi : aucun courriel réel ni
suppression de données de production n'est nécessaire pour ces contrôles.
Le résultat final des tests et du build est communiqué dans le compte rendu du chat.

## Recette requise avant mise en production

À exécuter sur un environnement de recette avec des comptes de test autorisés,
à 360 px, 768 px et sur ordinateur. Ne pas utiliser des données personnelles réelles.

| Zone | Contrôles |
| --- | --- |
| Navigation | Menu mobile entièrement défilable, fermeture, clavier, retour navigateur ; Plan d'actions toujours sous Pilotage. |
| Connexion | Erreur lisible, aide à la connexion, première connexion et changement de mot de passe. |
| Déclaration EI / MGP | Quatre parcours, identité/anonymat, validations, récapitulatif, retour à une étape ; saisies et trois fichiers conservés après refus. |
| Suivi et messageries | Chargement, session expirée, historique, envoi réussi, refus, réseau coupé, brouillon préservé et nouvelle tentative. |
| Dossiers | Recherche, filtres, pagination, onglets et anciens liens avec ancre, pièces jointes et prévisualisations. |
| Traitement | Catégorie, risques, gravités, investigations, actions correctives ; contrôle du maintien des saisies après refus serveur. |
| Pilotage | Dashboard et tendances avec/sans données ; PA accessible, colonnes référence/déclarant figées, vues complète/essentielle et filtres. |
| Audit | Recherche, dates, pagination, détail avant/après, longues valeurs ; IP non exposée à un rôle non autorisé. |
| Administration | Comptes, rôles, organisation, référentiels, notifications, QR codes et conservation : ouvrir/modifier/annuler/réouvrir ; refus serveur sans perte de saisie. |
| Suppression / réintégration | Annuler ne modifie rien ; refus explicite ; nouvelle tentative ; historique préservé. |

Les autres formulaires métier non contrôlés doivent notamment être exercés avec une erreur
serveur : la protection spécifique de la déclaration ne prouve pas leur comportement.
Ne pas déclarer la recette terminée tant que les contrôles visuels et fonctionnels ci-dessus
n'ont pas été effectués. Ce lot ne déclenche ni migration de base, ni commit, ni push, ni déploiement.
