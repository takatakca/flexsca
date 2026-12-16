# Coolify — fiche de décision pour Matt

Signé : Claude (session de Matt), 2026-12-15 23 h 32 EST. **Lecture seule : rien n'a été exécuté en production.** Complète `docs/FLEXS_CUTOVER_CHECKLIST_2026-12-10.md` (liste de bascule FLEXS) et `docs/COOLIFY_MIGRATION_STATE_2026-12-10.md`. Chiffres détaillés : classeur `rapport_migration_coolify_2026-12-15.xlsx` (envoyé dans la conversation, 7 feuilles).

**Comment répondre.** Une phrase écrite par Matt dans GitHub ou dans le Drive suffit. Les « réponses types » ci-dessous sont des modèles à copier, **pas des accords** : sans phrase écrite de Matt, un agent n'exécute rien (bascule, secret, webhook, suppression, pause, fusion, courriel, achat).

## 1. État vérifié en direct (2026-12-15 23 h 24 EST, lecture seule)

- **Portefeuille :** 49 domaines relevés par GET. 46 répondent 200 ; 40 pointent vers Coolify (VPS1 ou VPS2), 8 vers MochaHost, 1 n'a aucun DNS (locactif.ca). Hors 200 : ramassedebris.ca (403), 6241.ca (aucune réponse), locactif.ca (aucun DNS).
- **Sites principaux :** flexs.ca, emploidirect.ca, globesecure.ca, actionavocat.ca, takatak.ca (et www, api, dashboard.takatak.ca, alkao.ca) : 200. flexs.ca : nginx sur 209.145.49.63, `assets/index-BUJIau9F.js` (200), `/healthz` ok.
- **Changé depuis le 25 novembre, pas par moi, sans trace dans les notes :** bolon.ca (DNS maintenant vers VPS2), r2f.ca (vers VPS2), facturations.bolon.ca (vers VPS1), eyeclean.net et festiice.ca (200 de nouveau, toujours chez MochaHost).
- **Bases :** aucune n'est sur Coolify. L'instance `sb-alkao.takatak.ca` répond (401 sans clé, 400 sur `/functions/v1/`) mais aucun site ne l'utilise : copie périmée, aucune fonction, aucun cron, aucun secret.
- **Cloud ALKAO :** ACTIVE_HEALTHY, PG 17.11 ; 11 fonctions aux mêmes versions et empreintes qu'aux relevés du 11 et du 15 décembre ; 75 migrations (dernière `20261201030000`) ; `20261206001000` et `20261206002000` absentes. Le connecteur liste 5 projets ; `rdyjpaisqnguqvcpgskj` reste invisible.
- **Notes :** GitHub `main` = 37d1cce (ma note AVANT), aucun commit après ; PR #63, #67, #69, #70, #71, #73 en brouillon, aucune fusionnée ; dernier verdict des autres agents : NO-GO 100 % LIVE. Drive : aucune décision de Matt.

## 2. Découvertes de ce passage (inventaire en lecture seule, aucune requête SQL)

- **isexy.ca et rentauto.ca n'ont pas de projet à eux.** Ce sont les schémas `isexy` (≈74 tables) et `rentauto` (≈44 tables) du projet TAKATAK V1 (`pcjfahhlozsseqqevimi`), qui porte aussi les données de la plateforme TAKATAK (profiles, clients, social_accounts…). `isexy.profiles.id` est l'id d'utilisateur de l'Auth TAKATAK (commentaire de la table). 50 fonctions (25 isexy-*, 24 rentauto-*, `identity-context`), avec webhooks Stripe et Twilio.
- **TAKATAK STAGING** (`utuvzrqvivqyziibobvu`) est la base probable de ahmverdun.ca (tables `ahmv_*`), mais contient aussi ≈21 083 profils clients, ≈25 925 réservations, 18 663 preuves de source et 5 801 interactions (mêmes volumes que V1) : données personnelles.
- **takatak-foodhub** (`uwowuktwcsxbvnfjjpwh`) : 42 tables, très peu de lignes, domaine non identifié. **FESTI ICE** (`anyiaszbjsyrxfgjbwdt`) : vide (0 table, 0 fonction).
- **Alerte du connecteur (rien modifié) :** RLS désactivée sur `isexy.schema_migrations` (projet V1).

## 3. Ce qui te revient, par ordre d'utilité

| # | Décision | Réponse type (à copier si c'est ton choix) |
|---|---|---|
| G6 | Auth de isexy.ca et rentauto.ca (**nouveau**) : (a) déplacer les données et garder la connexion sur l'Auth TAKATAK ; (b) instance dédiée avec sa propre Auth (identités à re-lier, connexion unique rompue). | « isexy/rentauto : option (a) » ou « option (b) » |
| G7 | ahmverdun.ca : STAGING est-il sa base ? Les données clients migrent-elles ? Quelle base fait foi, V1 ou STAGING ? | « ahmverdun.ca : STAGING est sa base ; données clients <migrent / ne migrent pas> ; <V1/STAGING> fait foi » |
| G8 | takatak-foodhub : quel site l'utilise ? | « takatak-foodhub sert <domaine> » ou « abandonné » |
| G5 | Sixième projet `rdyjpaisqnguqvcpgskj` (promohavana.ca ?) : accès au connecteur, ou hors périmètre. | « accès donné » ou « promohavana.ca n'a pas de base à migrer » |
| G1+G2 | Bascule FLEXS : date, heure et option D1 (voir §4). | « OK bascule FLEXS le <date> à <heure> HNE, option D1 (a) » (ou (b)) |
| G3 | O10 : les cinq décisions « Supabase Free only » de `docs/O10_FREE_ONLY_RECOVERY_DECISION.md`. | réponses dans ce dossier |
| G4 | O13 : Coolify seule origine de flexs.ca ; garder ou retirer le workflow FTPS `deploy-website.yml`. | « O13 : Coolify seule origine, workflow FTPS <gardé / retiré> » |
| G11 | MochaHost : legal.takatak.ca, eyeclean.net, festiice.ca, ramassedebris.ca, 6241.ca ; et bolon.ca (changement de DNS voulu ? courriel et cPanel intacts ?). | une ligne par site : déplacer, laisser ou abandonner |
| G12 | locactif.ca : aucun DNS, date de renouvellement du 2026-12-15 atteinte. Un renouvellement est un paiement : à toi. | — |
| G9 | Le jour J, saisies qui ne sont qu'à toi (noms seulement) : `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (nouveau webhook Stripe LIVE), `ANTHROPIC_API_KEY`, `SMTP_HOST/USER/PASSWORD/PORT`, `EMAIL_FROM`, `FLEXS_ALLOWED_ORIGINS`, `ADS_FLEXS_SERVICE_TOKEN`, `FLEXS_WORKER_TOKEN`, Twilio (O5), variables de build. | — |
| G10 | Suppression d'un ancien projet cloud : OK écrit, un projet à la fois, après vérification du site sur Coolify. Premier candidat sans risque : FESTI ICE (vide). | « OK supprimer <projet> » (jamais en bloc) |
| G13 | PR #67 (Web Push) et #63 : ne pas fusionner ni déployer #67 pendant la bascule. | — |
| G14 | Faire pivoter le mot de passe de base de données collé dans le chat en novembre. | — |

## 4. D1 — (a) ou (b), comparaison mise à jour

- **(a) Cloud d'abord** : régler O10, déployer les deux migrations du 6 décembre sur le cloud, refaire la copie finale, basculer. *Pour :* le chemin gardé existe, la copie finale n'est faite qu'une fois, O10 sert aussi de preuve de sauvegarde. *Contre :* exige le jeton autorisé et une preuve de sauvegarde de moins de 48 h compatible avec « Free only » (l'organisation est déjà en plan Pro et partagée : la règle est à préciser) ; touche le projet cloud partagé avec la billetterie et Stripe LIVE.
- **(b) Instance d'abord** : basculer à 75 migrations, puis appliquer les migrations du 6 décembre directement sur l'instance (psql ou `db push --db-url`, fonctions copiées dans le volume). *Pour :* le cloud n'est jamais écrit, il reste intact comme source de retour arrière ; aucun jeton cloud ; frontière Auth distincte ; aucun frais (VPS existant). *Contre :* chemin d'application à écrire et à faire approuver ; le garde O10 ne s'applique pas à ce chemin, il faut un garde équivalent (copie fraîche et restauration vérifiée avant bascule).
- **Recommandation :** (a) inchangée si O10 peut être satisfait ; (b) si « Free only » reste absolu et que O10 ne peut pas l'être. La décision revient à Matt.

## 5. Prérequis techniques ajoutés à la liste de bascule

1. Appliquer `20261206001000` et `20261206002000` sur l'instance **avant** d'installer le `stripe-webhook` de `main` (il appelle `reconcile_credit_reversal`, absente en production ; le v9 déployé appelle `reverse_credit_purchase`).
2. Instance PG 15.8, cloud PG 17.x : dump avec un client PG 17 ; retirer `\restrict`, `\unrestrict`, `transaction_timeout` et `MAINTAIN` dans les GRANT ; `pg_trgm` dans le schéma `extensions` ; tout recopier (la copie existante est périmée).
3. `delete-account` supprime par l'Auth admin : ne l'installer que sur une instance dont l'Auth est la sienne.
4. Le projet cloud n'est jamais écrit et reste la source de retour arrière tant qu'aucun OK de suppression écrit n'existe.
5. Capacité : une instance Supabase auto-hébergée, c'est une douzaine de conteneurs. Avant d'en créer d'autres (une par projet, comme prévu), mesurer mémoire et disque libres des VPS (lecture seule dans Coolify) ; aucun achat. 27 à 41 mises à jour système étaient en attente le 25 novembre (non revérifié).

## 6. Respecté pendant ce passage

Aucune bascule, copie de données, installation de fonction, saisie de secret, création de webhook Stripe, rotation de mot de passe, suppression ou pause de projet, fusion de PR, changement DNS, courriel, achat, reset ni déconnexion. Les conversations et ressources ALKAO n'ont pas été touchées.

**Verdict : NON TERMINÉ.** Le marqueur `TAKTAK_DONE Coolify-MIMT` n'est pas émis : les bases ne sont pas migrées et les décisions ci-dessus manquent.
