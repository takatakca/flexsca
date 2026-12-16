# FLEXS : liste de contrôle de bascule vers la base auto-hébergée (préparée le 2026-12-10)

## Addendum prioritaire — 2026-12-13 HNE — NO-GO, aucun geste autorisé

Le runbook [POST_DEPLOY_PROOF_RUNBOOK.md](POST_DEPLOY_PROOF_RUNBOOK.md) est la référence actuelle. Cette liste de bascule du 10 décembre reste une proposition historique, **pas un ordre d'exécution**. O10, l'origine O13 et l'accord écrit distinct de Matt sur la bascule restent non prouvés. Les PR #70/#71 sont vertes en CI, non fusionnées. #71 ne teste que des données synthétiques PostgreSQL 16.

- **Free-only — blocage explicite :** l'instruction actuelle exige Supabase Free uniquement, alors que l'organisation partagée `takatakca` est déjà Pro. « Aucun nouveau frais » n'équivaut pas à « Free ». Ne pas utiliser les backups Pro/PITR comme preuve Free, ni déclasser/transférer ALKAO sans décision de Matt. La procédure CLI Free n'est pas acceptée par le garde actuel et un seul `db dump` n'est pas complet. Voir [O10_FREE_ONLY_RECOVERY_DECISION.md](O10_FREE_ONLY_RECOVERY_DECISION.md).

- La base cloud ALKAO est partagée; ne pas exporter/copier les comptes Auth, tables, objets ou données d'autres projets sans autorisation explicite et vérification des dépendances. Déterminer le périmètre exact avant toute copie. Aucun dump réel dans GitHub, CI ou notes Drive. Utiliser exclusivement une infrastructure privée existante sans nouveau coût, avec récupération réelle prouvée et point <=48h. Ne pas contourner la garde O10.
- La fusion #70 ou #67 peut lancer à la fois le backend et le site, et #71 peut lancer le site; ne jamais combiner ces déclenchements automatiques avec une relance manuelle de la même release. Vérifier le SHA et les jobs associés et obtenir une approbation explicite sur les deux voies et les éventuels hooks Coolify.
- La validation financière O2 est **l'observation en lecture seule de la première vente indépendante**, jamais un achat de l'opérateur, ni un paiement/remboursement de test. Aucun courriel, SMS, notification ou événement externe ne doit être provoqué par cet agent. Les preuves qui nécessitent une écriture ou un effet externe restent réservées et bloquées tant qu'elles ne sont pas spécifiquement approuvées; ne pas les improviser.
- Un retour au cloud n'est pas garanti sans perte si des écritures ont eu lieu sur la copie. Avant toute bascule autorisée, prévoir gel des écritures, inventaire des événements et réconciliation/rejeu validé, sans double crédit ni double traitement de webhook. En cas d'échec, arrêter et faire décider Matt; aucune restauration, désactivation de webhook, rotation de secret, modification DNS ou changement d'hôte unilatéral. Aucun changement de plan Supabase, achat ou service payant.
- Le dernier état vérifié est 75/77 migrations et 11 fonctions ACTIVE, webhook v9; le manifeste synthétique n'est pas une preuve de production. Ne pas exécuter une procédure historique qui contredit ces restrictions.

---


Signé : Claude (session de Matt). **Rien de ce document n'a été exécuté.** Il sert à obtenir l'accord écrit de Matt. Aucune bascule, installation de fonction, secret, webhook Stripe, rotation de mot de passe, suppression, pause ni fusion n'est faite sans son oui écrit.

**Date et heure de la bascule : à fixer par Matt** (proposition : fenêtre de faible trafic, 60 à 90 minutes, jamais pendant un paiement en cours). Date de l'accord écrit : ____ Heure de début : ____ Responsable du retour arrière : ____

## État de départ vérifié (2026-12-10, lecture seule)

- flexs.ca, emploidirect.ca, globesecure.ca, actionavocat.ca, takatak.ca (et www, api, dashboard.takatak.ca) : 200.
- Cloud ALKAO `ysghtkallwuoodwqgkjm`, relu aujourd'hui par le connecteur : **11 fonctions ACTIVE** (account-phone v1, ai-assist v7, create-checkout-session v9, delete-account v7, lead-call v9, lead-call-inbound v1, lead-call-status v9, send-emails v10, stripe-webhook v9, takatak-attribution-worker v7, takatak-opportunity-intake v7) ; **75 migrations**, dernière `20261201030000` ; les deux migrations `20261206001000` et `20261206002000` restent en attente (O10).
- Les versions de `create-checkout-session` (v9) et `send-emails` (v10) sont plus récentes que celles que j'avais lues plus tôt (v8, v9) : toute copie faite avant la bascule est périmée. **La source à installer est le dépôt (`supabase/functions`, 11 dossiers + `_shared`), pas une copie du connecteur.**
- Instance auto-hébergée `sb-alkao.takatak.ca` : passerelle en ligne (401 sans clé), aucune fonction installée, base = copie ancienne (101 tables publiques) à refaire.

## Préalables (bloquants : aucun ne peut être fait par moi)

| # | Préalable | Qui |
|---|---|---|
| P1 | Accord écrit de Matt pour la bascule, avec date et heure (Stripe en mode LIVE) | Matt |
| P2 | O13 : Coolify confirmé comme seule origine de flexs.ca ; le workflow FTPS vers MochaHost n'est plus la voie de déploiement | Matt |
| P3 | Sauvegarde ou point PITR de moins de 48 h du cloud ALKAO prouvé (O10) ; le connecteur ne l'expose pas | Matt |
| P4 | Décision : le projet cloud ALKAO reste en place et intact (billetterie, takatak-*, ticketing_*, alkao_*) ; seule la copie FLEXS est utilisée sur l'instance | Matt |
| P5 | Secrets saisis par Matt sur l'instance : `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (du nouveau webhook), `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_PORT`, `EMAIL_FROM`, `ANTHROPIC_API_KEY`, `FLEXS_ALLOWED_ORIGINS=https://flexs.ca,https://www.flexs.ca`, `ADS_FLEXS_SERVICE_TOKEN`, `FLEXS_WORKER_TOKEN`, secrets Twilio (O5) | Matt |
| P6 | Matt crée dans Stripe un **nouveau** point de webhook vers `<instance>/functions/v1/stripe-webhook` ; l'ancien reste actif jusqu'à la vérification finale | Matt |
| P7 | Variables de build de flexs.ca dans Coolify : `VITE_SUPABASE_URL` (instance) et clé publique de l'instance, saisies par Matt | Matt |
| P8 | Après la bascule : rotation du mot de passe de base partagé dans le chat et du secret JWT ALKAO (la rotation du JWT du cloud touche la billetterie : seulement avec son accord) | Matt |

## Ordre d'exécution (jour J)

Chaque étape a un test d'arrêt. En cas d'échec : stop, retour arrière (section suivante).

1. **T-0:00 Gel** : annoncer la fenêtre ; noter les compteurs cloud (utilisateurs, `leads`, `lead_purchases`, `credit_purchases`, objets de stockage). Matt présent. Arrêt si un paiement est en cours.
2. **Re-synchronisation de la base (terminal vps2, Matt présent)** : nouveau `pg_dump` (postgres:17) des schémas FLEXS du cloud ALKAO **y compris `auth.users` et `auth.identities`** ; si P4 = copie FLEXS seulement, exclure `ticketing_*`, `alkao_private`, `alkao_meta` ; restaurer sur l'instance. Contrôles : nombre de tables, de fonctions, d'utilisateurs, de leads égal au cloud ; 75 migrations dans `supabase_migrations.schema_migrations` ; RLS activé sur les mêmes tables.
3. **Stockage** : buckets `provider-media` (public) et `request-attachments` (privé, 8 Mo, PDF/JPEG/PNG) existent ; copier les objets créés depuis la dernière copie. Contrôle : nombre d'objets égal.
4. **Fonctions** : installer les 11 dossiers du dépôt (+ `_shared`) dans le volume de fonctions de l'instance, `verify_jwt=false` comme dans `supabase/config.toml`, redémarrer le conteneur des fonctions. Contrôle : chaque URL répond autre chose que 404 (401/400/503 `Not configured` attendus sans secret ni signature).
5. **Auth** : sur l'instance, URL du site `https://flexs.ca`, liste de redirection `https://flexs.ca/**` et `https://www.flexs.ca/**`, SMTP pour les courriels d'authentification, même secret JWT que celui de la base restaurée si l'on veut conserver les jetons (sinon les utilisateurs devront se reconnecter ; à annoncer).
6. **Base vers fonctions** : mettre à jour `public.email_settings.function_url` (valeur par défaut actuelle : `https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/send-emails`) et le secret `worker_secret` (en-tête `x-flexs-worker`) pour l'instance ; recréer les cron `flexs-due-reminders` et `flexs-email-retries` (`*/5 * * * *`) ; vérifier que `pg_cron` et `pg_net` existent sur l'instance.
7. **Webhooks externes** : Twilio (appel entrant `lead-call-inbound` et statut `lead-call-status`) vers l'instance seulement si Matt le décide (O5) ; sinon laisser sur le cloud.
8. **Build** : Matt vérifie P7, puis redéploiement de flexs.ca dans Coolify (Dockerfile, port 80, `/healthz`).
9. **Vérification fonctionnelle (Matt présent)** : `/` et `/healthz` en 200 ; `npm run check:live` complet ; inscription et connexion avec un compte de test créé puis supprimé (`delete-account`) ; publication d'une demande, réception du courriel (SMTP), déblocage ; O2 : observer uniquement la première vente indépendante et réconcilier en lecture seule le reçu autorisé avec le registre ; aucun achat, paiement, remboursement ou webhook de test par l'opérateur ; une fonction `ai-assist` : `status` répond activé ; aucun achat inattendu.
10. **T+24 h** : surveiller journaux de fonctions et courriels ; compteurs égaux ; seulement alors, proposer à Matt de retirer l'ancien webhook Stripe.

## Retour arrière proposé (risque de perte ou de réconciliation si nouvelles écritures)

- Remettre `VITE_SUPABASE_URL` et la clé du cloud dans Coolify et redéployer (environ 5 minutes). Le cloud n'a jamais été modifié : il reste la source de vérité jusqu'à la fin du T+24 h.
- Réactiver l'ancien webhook Stripe (il n'est pas retiré avant T+24 h) et désactiver le nouveau.
- Remettre `email_settings.function_url` sur le cloud si la copie a été utilisée en écriture ; les données saisies sur l'instance pendant la fenêtre sont perdues ou à rejouer : d'où la fenêtre courte et le gel.

## Après la bascule

- Matt écrit son accord par projet avant toute suppression de projet cloud. **Le projet cloud ALKAO ne peut pas être supprimé** tant que la billetterie et les fonctions takatak-* l'utilisent.
- Autres projets (pas commencés) : isexy.ca et rentauto.ca (« TAKATAK User Official Dashboard V1 »), ahmverdun.ca (« TAKATAK STAGING »), promohavana.ca (projet `rdyjpaisqnguqvcpgskj`, invisible pour moi), takatak.ca (reste sur Supabase cloud, seulement la base).
- Mettre à jour `00-FLEXS-START-HERE.md`, `WORKLOG.md`, `docs/DEPLOYMENT.md` (origine unique) et la note Drive.

## Mise à jour du 2026-12-15 23 h 40 EST (4e passe, lecture seule, signée Claude)

**Rien n'a été exécuté. Aucune décision écrite de Matt trouvée** (GitHub `main` 37d1cce, Drive). État vérifié en direct à 23 h 24 EST et décisions à prendre : voir `docs/COOLIFY_DECISIONS_POUR_MATT_2026-12-16.md`. Ajouts aux prérequis et à l'ordre d'exécution :

- **Ordre des migrations :** appliquer `20261206001000` et `20261206002000` sur l'instance avant d'installer le `stripe-webhook` de `main` (il appelle `reconcile_credit_reversal`, absente en production).
- **Source de retour arrière :** le projet cloud n'est jamais écrit pendant la bascule ; il reste la source de retour arrière jusqu'à un OK de suppression écrit. Rappel : le retour arrière n'est pas sans perte dès que l'instance reçoit des écritures (voir « Retour arrière proposé »).
- **Auth :** l'instance a sa propre Auth (frontière distincte du cloud, où la billetterie partage la sienne). `delete-account` supprime par l'Auth admin : ne l'installer que sur l'instance, jamais avec les clés du cloud.
- **PG 15.8 contre 17.x :** dump avec un client PG 17 ; retirer `\restrict`, `\unrestrict`, `transaction_timeout` et `MAINTAIN` dans les GRANT ; `pg_trgm` dans le schéma `extensions` ; recopier toute la base (la copie existante est périmée).
- **D1 mise à jour :** (b) devient la seule voie sans jeton cloud si « Free only » reste absolu et que O10 ne peut pas être satisfait ; ma recommandation (a) reste valable si O10 peut l'être. Comparaison complète dans la fiche de décision. La décision revient à Matt.

## Mise à jour du 2026-12-11 01:05 EST (3e passe, lecture seule, signée Claude)

**Rien n'a été exécuté. Aucune décision écrite de Matt n'a été trouvée dans GitHub (main d6527fb) ni dans le Drive (aucune note nouvelle depuis le 10 décembre 11 h 31 EST).** Aucun courriel envoyé, par ordre de Matt.

État relu à 06:05 UTC :

- Sites : flexs.ca, emploidirect.ca, globesecure.ca, actionavocat.ca, takatak.ca (et www, api, dashboard.takatak.ca, alkao.ca) : 200. Passerelle `sb-alkao.takatak.ca` : 401 sur `/`, `/rest/v1/` et `/auth/v1/health`, 400 sur `/functions/v1/` (en ligne, aucune fonction installée).
- Cloud ALKAO (ACTIVE_HEALTHY) : 11 fonctions aux mêmes versions qu'hier (create-checkout-session v9, send-emails v10, stripe-webhook v9, etc.) ; 75 migrations, dernière `20261201030000` ; les deux migrations du 6 décembre toujours absentes.
- Connecteur Supabase : 5 projets visibles (FESTI ICE, takatak-foodhub, TAKATAK STAGING, TAKATAK User Official Dashboard V1, ALKAO). Le projet `rdyjpaisqnguqvcpgskj` n'est toujours pas listé.
- O13, partie technique : flexs.ca et www.flexs.ca résolvent vers 209.145.49.63 (serveur vps2 de Coolify), réponse nginx, la page d'accueil charge `assets/index-BUJIau9F.js` (le build de la PR #65), cet asset répond 200 et `/healthz` répond `ok`. L'écart signalé hier soir est donc résolu (confirmé aussi par le Live site check #48670260746). Il reste la décision de gouvernance de Matt : Coolify seule origine, et sort du workflow FTPS `deploy-website.yml` (garder ou retirer). Rien n'est à retirer sans son accord.

État des préalables dans les notes :

| Préalable | Dans les notes ? |
|---|---|
| P1 Accord écrit de bascule avec date et heure | Non trouvé |
| P2 O13 origine unique | Écart public résolu ; décision de gouvernance de Matt non enregistrée |
| P3 O10 jeton et sauvegarde/PITR de moins de 48 h | Non fourni ; le déploiement gardé #48652718332 reste en HTTP 403 avant tout SQL |
| P4 Projet cloud ALKAO laissé intact | Non confirmé |
| P5 à P7 Secrets, nouveau webhook Stripe, variables de build | Non faits (réservés à Matt) |
| Accès au sixième projet `rdyjpaisqnguqvcpgskj` | Non fourni |

Deux points à décider, apparus avec les notes des autres agents :

- **D1 : chemin de déploiement du backend après la bascule.** `scripts/deploy-backend.sh` ne sait déployer que sur le projet cloud (`link --project-ref ysghtkallwuoodwqgkjm`, `db push --linked`, `functions deploy --use-api`, jeton `SUPABASE_ACCESS_TOKEN`) ; il ne peut pas viser l'instance auto-hébergée. Option (a) : régler O10, déployer d'abord les deux migrations du 6 décembre sur le cloud, puis refaire la copie finale et basculer. Option (b) : basculer sur l'état à 75 migrations et appliquer ensuite les migrations du 6 décembre directement sur l'instance par un nouveau chemin (psql ou `db push --db-url`, fonctions copiées dans le volume), à écrire et à faire approuver. Ma recommandation est (a) : le chemin gardé existe déjà, la copie finale n'est faite qu'une fois, et O10 sert aussi de preuve de sauvegarde. La décision revient à Matt.
- **D2 : PR #67 (notifications Web Push, brouillon, 22 fichiers) et PR #63 (analyse RLS, brouillon).** Elles ne sont pas fusionnées. Si #67 est déployée, elle ajoute une migration et des fonctions : elle doit suivre le même chemin que D1, et ses secrets VAPID (O12) sont à saisir par Matt. Ne pas basculer pendant un déploiement de #67.
