# Coolify — inventaire en lecture seule (2026-12-16)

Signé : Claude (session de Matt), 2026-12-16 09 h 37 EST. **Lecture seule : aucun bouton d'action de Coolify cliqué, aucune requête SQL, aucune clé lue ni saisie, rien modifié en production.** Sources : tableau de bord Coolify (v4.7.11, « No upgrade available ») consulté le 2026-12-16 entre 04 h 23 et 04 h 35 EST ; lecture des fichiers JS publics des sites (hôtes et références de projet seulement, jamais de clé) ; requêtes HTTP GET sans clé ; DNS. Complète `docs/COOLIFY_DECISIONS_POUR_MATT_2026-12-16.md` (fiche de décision) et `docs/COOLIFY_MIGRATION_STATE_2026-12-10.md`. **Corrigé le 2026-12-16 à 15 h 13 EST** : §3 (pile ALKAO confirmée), §4 (lecture approfondie), §5 points 3 et 4, §6 G5, §7 ; l'état à jour est dans `docs/COOLIFY_ETAT_COMPACT.md`.

## 1. Capacité des deux serveurs

| | VPS1 `31.220.96.134` (Coolify « Localhost ») | VPS2 `209.145.49.63` |
|---|---|---|
| Système | Ubuntu 24.04.5, Docker 29.8.2 | Ubuntu 24.04.5, Docker 29.9.2 |
| Capacité | 6 cœurs, 11,7 Go de mémoire | 6 cœurs, 11,7 Go de mémoire |
| Démarré depuis | 2026-10-22 | 2026-11-24 |
| Mesures en direct (Sentinel, 5 dernières minutes, 04 h 23–04 h 28 EST) | CPU ≈ 51,5 % (pointe ≈ 75 %) ; mémoire ≈ 56,1 % ; charge ≈ 6 (pointe ≈ 10) sur 6 cœurs ; disque 67,7 % ; réseau ≈ 11 Ko/s reçus, 17 Ko/s émis | **Non mesurable : les métriques sont désactivées** (les activer est un changement de configuration : à Matt) |
| Mises à jour système | 45 en attente (dont docker-ce, containerd, systemd) ; redémarrage requis ; mises à jour de sécurité automatiques : désactivées ; dernière vérification il y a 3 jours | 35 en attente ; redémarrage requis |
| Ressources Coolify | 45 | 38 |

Bandeaux vus sur les pages Coolify : « Cannot connect to real-time service » et « No notifications enabled » (aucun canal d'alerte configuré).

**Lecture.** VPS1 tourne déjà près de sa capacité de calcul (charge ≈ 6 sur 6 cœurs, pointes ≈ 10) et il lui reste ≈ 5 Go de mémoire (11,7 Go × 43,9 %). Une pile Supabase auto-hébergée, ce sont 14 à 15 conteneurs (Kong, Studio, Logflare, Vector, PostgREST, GoTrue, Realtime, MinIO, Storage, Imgproxy, Meta, Edge runtime, Supavisor, Postgres). Ordre de grandeur **estimé, non mesuré ici** : 1,5 à 3 Go de mémoire par pile, soit 9 à 18 Go pour six piles de plus. Cela dépasse la mémoire libre de VPS1 ; pour VPS2, on ne peut rien affirmer tant que ses métriques sont éteintes. Décision G15 (voir §6).

## 2. Ressources Coolify par serveur (état au 2026-12-16 04 h 30 EST)

**VPS1, en marche :** academy-postgres, academy-takatak, alkao-postgres, alkao-production, beh4vior (+ postgres), besoinavocat-portail (+ postgres), c4pcut, co-work-web-production, coturn-relais-video, cubaresort-production, facturations (+ db), foodhub-ecrans-relais, foodhub-supabase (healthy), foodhubca:main (healthy, domaine foodhub.on2go.ca), isexy:main, l-o-y4-l-t-y, mimt-app, mimt-prod-postgres, mimt-web, mimtcaapp, on2goca, open-webui, postgresql-database-6ql2…, promohavanaca, sc4nner, seotakatak, takatak-automate-db, takatak-backend, takatak-redis-production, takatak-v1:main, taxichambly (+ postgres).

**VPS1, arrêtés (Exited) :** alkao.ca:main-akf2rkebc5wrefxuhplnfaki (Exited:unhealthy ; alkao.ca est servi par `alkao-production`, en marche), bascule-worker, service-ys932eqozum6mblamsbn2zcl, takatak-redis-staging, takatak-staging (×2), takatak-worker-general, takatak-worker-social, takatak-worker-webhooks (ces trois-là Exited:unhealthy), test server.

**VPS2, en marche (liste non exhaustive) :** ahmverdun (healthy), rentauto, bmbd, cubafood, 1lv, flexs-preview, emploidirect-preview, globesecure-preview, actionavocat-preview, locactif-preview (état « unknown », alors que locactif.ca n'a aucun DNS), r2f-preview, golden-stream (+ postgres), qmaps (+ api-postgresql), pppmtl (+ db), takatakbackend, et trois piles Supabase (§3). Un projet « DRONE AIR » existe (aperçu de drone-air.ca, Supabase factice).

**VPS2, arrêtés :** beh4vior-vps2, coturn-vps2, foodhub-ecrans-relais-vps2, foodhub-supabase-vps2, open-webui-vps2.

## 3. Piles Supabase auto-hébergées et projet de rattachement

| Pile (ressource Coolify) | Serveur | État | Projet Coolify | Rattachement fonctionnel |
|---|---|---|---|---|
| `supabase-pblualiutwpovnasveijopii` | VPS2 | en marche | **ALKAO** (uuid `9nogweqmmthg5y3srbdhlryz`, env production, 4 ressources : `alkao-postgres` base VPS1 en marche, `alkao-production` app VPS1 en marche, `alkao.ca:main-akf2…` app VPS1 arrêtée, cette pile VPS2) | passerelle `https://sb-alkao.takatak.ca` (lien affiché par Coolify ; DNS → VPS2) : **confirmé le 2026-12-16** ; copie périmée, aucun front-end ne l'appelle |
| `supabase-wcm7rt9k3apjcssmaskigvdg` | VPS2 | en marche | « SUPABASE SELF-HOSTED » (env production, 1 ressource) | générique : aucun site relevé |
| `supabase-wgjuperwm5ulgm4u5rb1b1p1` | VPS2 | en marche | QMAPS (env « migration-pilote », 2 ressources avec `qmaps-api-postgresql`) | **qmaps.ca : son front-end appelle déjà cette pile** (observé) |
| `foodhub-supabase` | VPS1 | en marche (healthy) | non relevé | foodhub.on2go.ca (usage de la base non vérifié) |
| `foodhub-supabase-vps2` | VPS2 | arrêtée | FOOD HUB (5 ressources, env production) | copie arrêtée |

Pile ALKAO, page du service (lecture seule) : 15 conteneurs — Kong 3.9.1, Studio 2026.03.16, Logflare 1.31.2, Vector 0.53.0, PostgREST v14.6, GoTrue v2.186.0, Realtime v2.76.5, MinIO (fork `pgsty/silo`), Storage v1.44.2, Imgproxy v3.30.1, Meta v0.95.2, Edge runtime v1.71.2, Supavisor 2.7.4, PostgreSQL `supabase/postgres:15.8.1.085` ; `Minio Createbucket` arrêté = tâche ponctuelle normale. Le bandeau « You have changes that haven't been saved yet » de cette page n'est qu'un formulaire : rien cliqué. Projet Coolify RENTAUTO (uuid `knvmtxy5v9tdzcpurssaybes`, env production, 1 ressource) confirmé au même passage.

Sondes HTTP sans clé : la passerelle par défaut de la pile QMAPS répond 401 (`/`, `/rest/v1/`, `/auth/v1/health`) ; les passerelles par défaut des deux autres piles de VPS2 ne répondent pas sous ce nom (elles ne sont sans doute pas exposées ainsi). Image PostgreSQL de ces instances : 15.8 ; les projets cloud sont en PostgreSQL 17.x (décision D2, §6).

## 4. Quel projet Supabase chaque site appelle (JS public, hôtes seulement)

Jusqu'à 25 fichiers JS lus par site ; 52 hôtes (49 domaines + foodhub.on2go.ca, dashboard.takatak.ca, api.takatak.ca). Les cinq références de projet cloud répondent 401 sans clé (donc vivantes), y compris les deux que le connecteur ne voit pas.

| Site(s) | Projet appelé |
|---|---|
| flexs.ca | cloud ALKAO `ysghtkallwuoodwqgkjm` |
| cubafood.ca, 1lv.ca, co-work.ca, isexy.ca, rentauto.ca | cloud TAKATAK V1 `pcjfahhlozsseqqevimi` |
| app.mimt.ca | V1 (comme émetteur d'identité TAKATAK, `VITE_TAKATAK_ISSUER`) |
| dashboard.takatak.ca | V1 (reste en cloud : règle takatak.ca) |
| ahmverdun.ca | cloud TAKATAK STAGING `utuvzrqvivqyziibobvu` (confirme G7) |
| promohavana.ca ; billets.promohavana.ca (302 vers promohavana.ca/billets) | 6e projet cloud `rdyjpaisqnguqvcpgskj` (invisible au connecteur) ; lecture approfondie de 63 fichiers JS : aucune référence ALKAO |
| ocarinaspa.ca | 7e projet cloud `jbdkvdowxwrwyuhglxgu` (inconnu des notes, invisible au connecteur) |
| qmaps.ca | pile auto-hébergée de VPS2 (Kong `supabasekong-wgjuperwm5ulgm4u5rb1b1p1.209.145.49.63.sslip.io`) |
| drone-air.ca | variable présente, valeur factice : aucun hôte réel |
| alkao.ca (billetterie ALKAO, rendue côté serveur), foodhub.on2go.ca (Next.js, côté serveur), takatak.ca, api.takatak.ca et les autres | aucun hôte Supabase dans le JS public lu (alkao.ca : 1 fichier ; foodhub.on2go.ca : 7 fichiers) : **non concluant**, la base est appelée côté serveur. Pour alkao.ca, notes des 8 et 10 déc. : `alkao-postgres` prévu, copie depuis le cloud en attente de Matt |

Lecture approfondie le 2026-12-16 à 09 h 40 EST (jusqu'à 160 fichiers, chunks suivis) : promohavana.ca 63 fichiers (6e projet seulement), ocarinaspa.ca 47 (7e projet seulement), flexs.ca 116 (ALKAO seulement), cubafood.ca 37 (V1 seulement), drone-air.ca 33 (aucun hôte), alkao.ca 1, foodhub.on2go.ca 7 : mêmes résultats qu'à 25 fichiers.

## 5. Corrections à mes notes du 2026-12-15 (23 h 32 EST)

1. **« Aucune base n'est sur Coolify » était trop absolu.** Observé : le front-end de qmaps.ca appelle une pile auto-hébergée (pilote, VPS2) ; `foodhub-supabase` tourne sur VPS1. Formulation exacte : **aucun site de la liste de migration qui dépend d'un projet Supabase cloud n'a été basculé.** Provenance des données du pilote QMAPS non vérifiée.
2. **Heure du relevé des 49 domaines :** ≈ 23 h 18 EST le 2026-12-15 (23 h 24 est l'heure de fin des contrôles). Relevés suivants : 47/49 à 23 h 36 et à 04 h 26 EST ; **45/49 à 09 h 31 EST le 2026-12-16** (eyeclean.net et festiice.ca : 200 → 403, tous deux chez MochaHost ; ramassedebris.ca : 403 → 200 depuis le premier relevé). Ces va-et-vient 200/403 se produisent sans aucune action de ma part (lecture seule) : filtrage ou instabilité côté MochaHost.
3. **billets.promohavana.ca** redirige (302) vers promohavana.ca/billets, dont le front-end (63 fichiers JS lus) n'appelle que le 6e projet `rdyjpa…` : aucune référence à ALKAO. Les notes des 8 et 10 déc. rattachaient la billetterie (alkao.ca, billets.promohavana.ca) au projet cloud ALKAO partagé : **à réconcilier** ; je ne conclus pas que billets n'utilise pas ALKAO côté serveur. (Ma première formulation « pas ALKAO » était trop forte.)
4. **Classement du classeur :** des sites classés « FAIT » appellent encore un projet cloud (cubafood.ca, 1lv.ca, co-work.ca → V1 ; ocarinaspa.ca → 7e projet ; app.mimt.ca → V1 comme émetteur d'identité). **alkao.ca : « BASE À MIGRER » est maintenu** (notes des 8 et 10 déc. : `alkao-postgres` prévu, copie depuis le cloud en attente de Matt) ; l'absence d'hôte Supabase dans son JS public s'explique par le rendu côté serveur. (Ma première formulation « sans preuve » était excessive.)

## 6. Ce que cela change pour les décisions de Matt

- **G5 élargi :** le 6e projet `rdyjpa…` est appelé par le front-end de promohavana.ca, `/billets` compris (billets.promohavana.ca y redirige). Accès au connecteur ou indication du propriétaire ; à réconcilier avec les notes du 10 déc. (billetterie rattachée à ALKAO).
- **G16 (nouveau) :** le 7e projet `jbdkvd…` sert ocarinaspa.ca. Qui en est propriétaire, y a-t-il des données à migrer ?
- **G6 élargi :** six sites hors takatak.ca lisent directement TAKATAK V1 (cubafood.ca, 1lv.ca, co-work.ca, isexy.ca, rentauto.ca, app.mimt.ca). Soit ils restent clients de l'Auth et des données TAKATAK (cohérent avec « takatak.ca garde sa base sur Supabase cloud »), soit chacun reçoit sa propre instance et ses identités sont re-liées.
- **G7 confirmé :** ahmverdun.ca appelle STAGING (≈ 21 k profils clients : données personnelles).
- **G8 précisé :** foodhub.on2go.ca est le site FOOD HUB (VPS1) ; `foodhub-supabase` tourne sur VPS1, sa copie est arrêtée sur VPS2 ; le projet cloud `takatak-foodhub` (42 tables) est probablement l'ancienne base : à confirmer avant toute suppression.
- **G15 (nouveau) — capacité :** activer les métriques de VPS2 (changement) pour mesurer ; piles allégées (sans analytics, Vector, Imgproxy, Edge runtime si inutiles), ou regrouper des sites sur une instance, ou un troisième serveur (achat : à Matt uniquement). Aucun achat engagé.
- **G17 (nouveau) — maintenance :** 45 mises à jour (VPS1) et 35 (VPS2) en attente, redémarrage requis sur les deux, mises à jour de sécurité automatiques désactivées, aucun canal d'alerte Coolify, avertissement « real-time » ; fenêtre de redémarrage à fixer par Matt (le redémarrage coupe tous les sites du serveur).
- **G18 (nouveau) — conteneurs arrêtés :** takatak-worker-general, -social, -webhooks, takatak-staging, takatak-redis-staging, bascule-worker, alkao.ca:main-… (VPS1) : arrêt voulu ou panne ? Aucun redémarrage sans accord.
- **D2 (nouveau) — version PostgreSQL :** soit dump PG 17 restauré dans l'instance PG 15.8 avec les retouches déjà listées ; soit changer l'image de l'instance pour PG 17 afin de coller au cloud (changement de configuration : à approuver).

## 7. Limites de ce relevé

Lecture seule du tableau de bord à un instant (04 h 23–04 h 35 EST ; pile ALKAO et projet RENTAUTO relus à 09 h 38–09 h 41 EST) ; Sentinel n'existe que sur VPS1 ; le JS public ne dit rien des appels faits côté serveur ; aucune donnée de base n'a été lue ; aucune mesure de VPS2.

Signé : Claude (session de Matt), 2026-12-16 09 h 37 EST. Verdict : **NON TERMINÉ** (décisions de Matt manquantes ; aucun site dépendant d'un projet cloud n'est basculé).
