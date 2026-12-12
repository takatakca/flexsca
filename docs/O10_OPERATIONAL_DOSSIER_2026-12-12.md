# FLEXS — Dossier opérationnel O10 consolidé
12 décembre 2026, clôture documentaire 11:28 HNE. Signature textuelle : ChatGPT (session Chat, aucune approbation propriétaire implicite).
Statut : dossier préparé ; exécution NON AUTORISÉE ; NO-GO 100 % LIVE. RESET INTERDIT. Aucun courriel.

## 1. Références et preuves figées
Les observations ci-dessous proviennent exclusivement de la tranche de 08:58 HNE et des checkpoints BEFORE/DURING déjà enregistrés. Aucun nouveau contrôle de production ou CI n'est revendiqué à 11:28.
- Dépôt takatakca/flexsca ; main 12f9c405128a11e8eec9402093fa878e4265bf35 ; arbre a8ca2f6210f6774335918e674c43ed2a0cc9e792.
- PR #63, brouillon ouvert non fusionné : 1f0d4e85699c49cd766ae244a27e687e579d2e93 ; CI https://github.com/takatakca/flexsca/actions/runs/48683366103 (job 149639725139, 24/24).
- PR #67, brouillon ouvert non fusionné : 873f97450434eb4f37504047f6f085f92bae1cc8 ; CI https://github.com/takatakca/flexsca/actions/runs/48848065278 (job 150205772488, 24/24).
- Main CI https://github.com/takatakca/flexsca/actions/runs/48864564636 (job 150264381970, 24/24).
- LIVE https://github.com/takatakca/flexsca/actions/runs/48929640746 (job 150488478895, 10/10 ; 12 décembre 04:16:30 UTC, bundle assets/index-BUJIau9F.js, marqueurs home-service-option-, remote_service_accepted, lead-location-heading PASS). Total 82/82 étapes pour ces quatre jobs, pas une mesure de couverture fonctionnelle.
- GET publics 3/3 : https://flexs.ca/, https://flexs.ca/healthz (ok), https://flexs.ca/services/plumbing. L'outil de lecture ne fournit pas les codes HTTP exacts ni le hash du bundle.
- Dernier échec backend observé : https://github.com/takatakca/flexsca/actions/runs/48813625919/job/150083323550, 11 décembre 15:28:04 UTC, HTTP 403 Management API avant SQL, aucun run backend ultérieur parmi les 30 derniers retournés à 08:58. Le PAT actuel n'a pas été retesté.
- ALKAO (ysghtkallwuoodwqgkjm), ACTIVE_HEALTHY, PostgreSQL 17.11, ca-central-1. 75 migrations distantes ; main 77 ; PR #67 78 ; aucune version distante inconnue, arbres non tronqués. Dernière migration LIVE 20261201030000.
- O10 : seules 20261206001000_credit_and_notification_receipts et 20261206002000_reconcile_credit_reversal sont manquantes sur main. O12 : 20261210010000_web_push_notifications est en plus sur #67 et reste hors O10.
- Catalogue LIVE : 11 fonctions ACTIVE, verify_jwt=false pour chacune (authentification applicative). Versions : create-checkout-session 9, stripe-webhook 9, lead-call 9, lead-call-status 9, lead-call-inbound 1, account-phone 1, delete-account 7, ai-assist 7, takatak-attribution-worker 7, takatak-opportunity-intake 7, send-emails 10. push-delivery absent. Métadonnées seules ne prouvent pas la parité du code ni l'authentification fonctionnelle.

## 2. Porte de décision avant toute exécution (propriétaire uniquement)
- [ ] Confirmer la décision O10 READY et l'autorisation explicite d'un seul déploiement protégé. Ne jamais transmettre de secret dans ChatGPT.
- [ ] Le propriétaire configure en privé le PAT autorisé ALKAO dans GitHub Environments > production > SUPABASE_ACCESS_TOKEN ; vérifier aussi la présence de SUPABASE_DB_PASSWORD par le mécanisme sécurisé existant. Aucun changement d'accès par l'agent.
- [ ] Avant dispatch, reconfirmer main et CI sur le SHA exact autorisé, inventaire PR, cible ALKAO, absence de déploiement concurrent et périmètre de migrations strictement égal aux deux migrations O10. Si SHA ou périmètre divergent : STOP, réévaluer, obtenir l'autorisation appropriée.
- [ ] Établir un point de récupération réel, daté UTC, COMPLETED ou PITR valide, âge <=48 h, projet exact ALKAO. Sauvegarde non observée à 08:58 : le connecteur ne propose pas d'inventaire de sauvegardes ; état UNVERIFIED. Santé ou abonnement ne prouvent pas la récupérabilité. Consigner le type, l'horodatage, l'âge, le statut, la référence non sensible et la preuve de restauration possible ; ne pas restaurer.
- [ ] Vérifier les résultats des contrôles de readiness et la compatibilité du script de déploiement avant autorisation. Le script actuel utilise une liste de migrations admissibles, pas un verrou sur ces deux seules versions, et enchaîne automatiquement dry-run puis db push. Un dry-run n'est pas une pause d'approbation. Ne pas lancer si le périmètre exact ne peut pas être garanti.

## 3. Séquence O10 — backend main uniquement
Procédure à exécuter exclusivement par le propriétaire ou après son autorisation explicite ; non exécutée dans cette tranche.
1. Actions > Deploy FLEXS backend (workflow 377124607) sur main, à condition que main corresponde toujours au SHA autorisé ; capturer le run ID et confirmer le SHA. Ne pas dupliquer une exécution automatique existante. Garder #63 et #67 non fusionnées.
2. Le workflow valide la présence des bindings, typecheck/lint/tests/build et Deno, puis scripts/deploy-backend.sh (CLI épinglée 2.75.0). Le script exécute scripts/backend-readiness.py : historique, database/backups, noms de secrets ; arrêt si 401/403, récupération non prouvée, divergence ou autre erreur. Aucun contournement.
3. Vérifier périmètre attendu, dry-run et application des deux migrations, puis boucle de déploiement des 11 fonctions. Vérifier précisément l'état après chaque étape ; un run échoué peut avoir appliqué des migrations ou quelques fonctions. Ne jamais lancer une deuxième fois sans diagnostic et autorisation.
4. Attendre 77 migrations et aucune version imprévue ; vérifier registre financier, index d'unicité des écritures, RPC reconcile_credit_reversal service_role uniquement, absence d'accès anon/authenticated, RLS et delta advisors. Ne pas produire de transaction financière ni modifier de données.
5. Vérifier 11 fonctions ACTIVE, configuration auth attendue, stripe-webhook au-delà de v9 et parité source/dépendances avec le SHA autorisé. Les autres versions peuvent augmenter lors du redéploiement ; comparer les sources normalisées et empreintes à périmètre identique, pas uniquement les versions. Une source non accessible reste UNVERIFIED.
6. Contrôle LIVE public après déploiement : routes, healthz, identité du bundle/feature markers ; conserver run ID et preuves. Signaler/ententes/phone : test transactionnel avec rollback uniquement après autorisation spécifique et exclusion des effets externes ; tous les booléens true, agreements=1, reports=2, absence de résidu. O2 : reçu existant autorisé, ledger_ok=true, une seule écriture ; aucun paiement créé. Aucun courriel.

## 4. O12 — séparé, après certification O10
Owner-only : revue du SHA exact de #67, CI, runbooks corrigés, autorisations explicites de fusion et de déploiement. Attention : fusion #67 peut déclencher les deux workflows backend et frontend ; coordonner la fenêtre, ne pas déclencher en double. Attendre 78 migrations, 12 fonctions ACTIVE dont push-delivery, RLS et outbox privé, RPC auth-only, worker secret et URL du même projet, pg_cron/pg_net, VAPID géré par le propriétaire. État désactivé sûr avant activation, tests consentement, réception/navigation, opt-out, révocation et non-fuite entre comptes sur appareil HTTPS contrôlé par le propriétaire. Aucun envoi pendant la préparation.

## 5. Récupération / arrêt — aucune action exécutée
- 401/403, backup absent, CI en échec ou divergence avant écriture : arrêt ; conserver le frontend actuel et l'état, noter le run, diagnostiquer avant toute décision.
- Échec après migration ou pendant la boucle de fonctions : déterminer le dernier changement réellement appliqué via catalogue, versions, sources et logs ; geler toute relance ; évaluer compatibilité frontend/backend ; préférer une correction en avant revue et testée avec autorisation propriétaire. Ne pas effacer la migration ni réparer manuellement le registre financier.
- Régression financière : préserver achats, wallet, ledger et traces des événements Stripe ; rapprocher les événements existants en lecture seule et empêcher tout replay non approuvé. Le rollback d'une base peut effacer des opérations légitimes ; aucune restauration automatique.
- Régression Web Push : rester désactivé ou proposer désactivation ciblée avec autorisation propriétaire ; conserver consentements et preuves ; aucune notification de test non autorisée.
- Restauration potentielle : décision distincte du propriétaire sur le point de récupération, fenêtre, données à préserver, réconciliation des événements postérieurs, test de restauration isolé et plan de validation. RESET INTERDIT ; aucun reset ni restauration ici.

## 6. Registre de clôture
8/12 préconditions/preuves du dossier : SHA, CI, LIVE, migrations, fonctions, refus historique 403, séquence, scénarios récupération documentés. Restent : PAT autorisé, preuve réelle de récupération <=48 h, autorisation, certification après déploiement. Ce score n'est pas le pourcentage du projet.
O2/O5/O6/O7/O8/O11/O12/O13, #63 et cutover restent réservés au propriétaire selon les notes ; aucune décision prise à sa place.
Prochaine action exacte : Matt confirme O10 READY après configuration privée autorisée ; preuve de récupération et autorisation explicite avant toute exécution. Pas de relance automatique.
Notes de référence : docs/CONTINUE_2026-12-12_0109.md (BEFORE 3a6d6c40, DURING 80291a5) et docs/POST_O10_CERTIFICATION_PLAN_2026-12-12.md (3f591f56). Branche d'audit isolée uniquement ; aucun merge, déploiement, écriture production, accès/compte modifié, achat, reset ou email.
