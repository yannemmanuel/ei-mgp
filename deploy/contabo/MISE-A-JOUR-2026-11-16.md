# Mise à jour Contabo existante — corrections UI/UX et QR codes

Cette procédure concerne **l'installation Docker déjà en service**, utilisée par
`devcsst` dans `/opt/apps/ei-mgp/app`, avec les commandes déléguées `csst-*`.
Elle ne concerne pas l'installation Node/systemd décrite dans le README historique.
Ce document prépare les opérations ; aucune commande de production n'a été exécutée ici.

## État et prérequis

- Référence avant publication : `bf1e2af` sur `main`. Après `git fetch origin`,
  aucune divergence locale/distante au moment de cette préparation.
- Les corrections UI/UX et exports QR codes doivent encore être **committées et poussées**.
  Un `git pull` avant cette publication n'apporterait aucune de ces corrections.
- Aucune modification de `prisma/`, des dépendances ou de `next.config.ts` dans ce lot.
  **Aucune nouvelle migration ni variable d'environnement requise par ces corrections.**
  Cela ne prouve pas que les anciennes évolutions sont toutes présentes en production.
- Dernier build complet : `npm run build -- --webpack`, terminé avec code 0,
  TypeScript et génération des pages compris. Avertissement existant de `file-type`.
- Revue UI/UX : 73 tests ciblés réussis. Exports QR codes : 19 tests ciblés réussis,
  dont génération d'un PDF réel via la route serveur et contrôles 401/403/404.
  Ces campagnes se recoupent : ne pas les additionner comme des tests tous distincts.
- ESLint global validé pendant la revue ; ESLint des fichiers QR codes et de la route
  validé après correction du PDF.
- Recette visuelle et téléchargement réel dans un navigateur **encore à confirmer**.
  Voir `docs/recette-ui-ux-2026-11-16.md`.

## 1. Publier le lot depuis le PC — PowerShell

Les commandes ci-dessous sont préparées, pas exécutées. Relire les différences avant publication.
Ne pas ajouter `.env`, `secrets-production.txt`, `storage`, les sauvegardes ou les builds.

```powershell
Set-Location 'C:\Users\DELL\Projets\ei-mgp'
git fetch origin
git rev-list --left-right --count HEAD...origin/main
git diff --check
git diff --stat
git status --short
```

Si le premier compteur n'est plus `0 0`, examiner la divergence avant de poursuivre.
Ne pas utiliser de push forcé.

Après validation du périmètre :

```powershell
git add -- src docs/recette-ui-ux-2026-11-16.md deploy/contabo/README.md deploy/contabo/MISE-A-JOUR-2026-11-16.md
git diff --cached --stat
git diff --cached --check
git diff --cached
```

Vérifier les fichiers nouveaux : ils contiennent notamment la route PDF, ses tests,
les composants de navigation et l'aide à la connexion. Puis seulement :

```powershell
git commit -m "Fiabilise les interfaces et les exports QR codes"
git push origin main
git log -1 --oneline
git status --short
```

Conserver le nouveau SHA : c'est **celui-ci** qui doit être présent sur le serveur après mise à jour.
La recette manuelle de préproduction reste requise avant mise en production.

## 2. Vérifier le serveur sans le modifier

Depuis PowerShell :

```powershell
ssh devcsst@169.58.240.69
```

Dans la session SSH (Bash, et non PowerShell) :

```bash
cd /opt/apps/ei-mgp/app
git status --short
git log -1 --oneline
sudo -n /usr/local/sbin/csst-status
```

Arrêter si le dépôt est sale, si la connexion échoue ou si `sudo` réclame un mot de passe.
Ne pas utiliser `git restore`, `git clean`, `reset --hard` ou installer Node/npm sur l'hôte.
Les droits délégués ne donnent pas nécessairement accès à `docker`, aux fichiers système ou à PostgreSQL.

Avant déploiement, faire confirmer une sauvegarde exploitable des données et pièces jointes,
et le moyen de redéployer **l'image précédente** en cas d'incident. Aucun outil de rollback
ni contenu du script système `csst-deploy` n'est versionné dans ce dépôt : ne pas présumer
qu'il sauvegarde la base ou conserve automatiquement l'ancienne image.

## 3. Préparer la référence de retour arrière et actualiser le code

Uniquement après publication du lot, recette et validation des sauvegardes/rollback.
Ces commandes enregistrent le suivi dans le dossier personnel, pas dans `/opt/apps/ei-mgp/sauvegardes`
qui avait précédemment renvoyé « Permission denied ».

```bash
cd /opt/apps/ei-mgp/app
dossier_suivi="$HOME/csst-deploiements/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$dossier_suivi"
git rev-parse HEAD > "$dossier_suivi/commit-avant.txt"
sudo -n /usr/local/sbin/csst-status > "$dossier_suivi/etat-avant.txt"
git fetch origin
git pull --ff-only origin main
git log -1 --oneline
git status --short
```

Exécuter par étapes et **arrêter au premier échec**. Le SHA doit correspondre à celui publié
depuis le PC, et le dépôt doit être propre. Le fichier de suivi n'est pas une sauvegarde de base.

## 4. Redéployer le service existant

```bash
sudo -n /usr/local/sbin/csst-deploy
```

Attendre la fin complète avec code de succès. Puis :

```bash
sudo -n /usr/local/sbin/csst-status
sudo -n /usr/local/sbin/csst-logs
git log -1 --oneline
git status --short
curl -I https://csst.dtdsodeci.ci/login
curl -I https://csst.dtdsodeci.ci/declarer
```

Un HTTP 307 sur la racine ne prouve ni le bon commit dans l'image, ni le fonctionnement des écrans.
Vérifier les logs de construction de `csst-deploy` et le rendu réel.
Le script de déploiement doit reconstruire l'image du code actualisé avant de recréer le service Web.
Ne pas arrêter/recréer PostgreSQL ou ses volumes.

Le build validé localement utilise Webpack. Ne pas changer le script système en cas de blocage
Turbopack sur le serveur : transmettre le log à l'administrateur, qui pourra adapter la commande
de build de l'image si nécessaire. Le code du script distant n'a pas pu être inspecté ici.

## 5. Contrôler immédiatement après redémarrage

1. Recharger complètement l'application ; se reconnecter si nécessaire.
2. Vérifier le menu mobile, le dashboard, l'audit et **Pilotage → Plan d'actions**.
3. Dans Administration → QR codes, télécharger PNG, JPEG, SVG et surtout PDF.
   Ouvrir les fichiers ; vérifier la page A4 et scanner le QR code avec un téléphone.
4. Confirmer que le PDF exige une session autorisée et que la nouvelle route
   `/api/exports/qr-codes/[id]` est présente dans la sortie de build.
5. Vérifier la conservation du brouillon après erreur, l'annulation d'une suppression
   et les pièces jointes. Utiliser des données de test autorisées ; ne pas supprimer de données réelles.
6. Reconsulter `csst-logs`. En cas d'incident, ne pas exécuter de migration, reset ou nettoyage ;
   faire rétablir l'image précédente selon la procédure validée avec l'administrateur.

Ne jamais lancer `prisma migrate reset`, `prisma db push`, `docker compose down -v`
ou rejouer globalement les anciens SQL pour cette mise à jour.
