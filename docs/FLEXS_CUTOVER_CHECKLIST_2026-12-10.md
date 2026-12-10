# FLEXS : liste de contrôle de bascule vers la base auto-hébergée (préparée le 2026-12-10)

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
9. **Vérification fonctionnelle (Matt présent)** : `/` et `/healthz` en 200 ; `npm run check:live` complet ; inscription et connexion avec un compte de test créé puis supprimé (`delete-account`) ; publication d'une demande, réception du courriel (SMTP), déblocage ; paiement Stripe réel de la plus petite offre uniquement avec l'accord explicite de Matt, avec remboursement ensuite ; le nouveau webhook reçoit l'événement (`stripe-webhook` répond 200, crédits ajoutés une seule fois) ; une fonction `ai-assist` : `status` répond activé ; aucun achat inattendu.
10. **T+24 h** : surveiller journaux de fonctions et courriels ; compteurs égaux ; seulement alors, proposer à Matt de retirer l'ancien webhook Stripe.

## Retour arrière (rapide, sans perte)

- Remettre `VITE_SUPABASE_URL` et la clé du cloud dans Coolify et redéployer (environ 5 minutes). Le cloud n'a jamais été modifié : il reste la source de vérité jusqu'à la fin du T+24 h.
- Réactiver l'ancien webhook Stripe (il n'est pas retiré avant T+24 h) et désactiver le nouveau.
- Remettre `email_settings.function_url` sur le cloud si la copie a été utilisée en écriture ; les données saisies sur l'instance pendant la fenêtre sont perdues ou à rejouer : d'où la fenêtre courte et le gel.

## Après la bascule

- Matt écrit son accord par projet avant toute suppression de projet cloud. **Le projet cloud ALKAO ne peut pas être supprimé** tant que la billetterie et les fonctions takatak-* l'utilisent.
- Autres projets (pas commencés) : isexy.ca et rentauto.ca (« TAKATAK User Official Dashboard V1 »), ahmverdun.ca (« TAKATAK STAGING »), promohavana.ca (projet `rdyjpaisqnguqvcpgskj`, invisible pour moi), takatak.ca (reste sur Supabase cloud, seulement la base).
- Mettre à jour `00-FLEXS-START-HERE.md`, `WORKLOG.md`, `docs/DEPLOYMENT.md` (origine unique) et la note Drive.
