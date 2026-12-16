# Coolify — ÉTAT COMPACT (source de vérité · remplacé à chaque passe, ne pas empiler)

Mis à jour : 2026-12-16 15 h 13 EST · Claude (session de Matt) · base `main` 46455c9 · **NON TERMINÉ** (le marqueur de fin demandé n'est pas écrit).
Détail à ne rouvrir que pour un fait précis : `docs/COOLIFY_INVENTAIRE_LECTURE_SEULE_2026-12-16.md` (capacité, piles, quel front appelle quel projet) · `docs/COOLIFY_DECISIONS_POUR_MATT_2026-12-16.md` (décisions) · `docs/COOLIFY_MIGRATION_STATE_2026-12-10.md` · `docs/FLEXS_CUTOVER_CHECKLIST_2026-12-10.md`.

## Fait vérifié (lecture seule)
- LIVE 2026-12-16 09 h 31 EST : flexs.ca, emploidirect.ca, globesecure.ca, actionavocat.ca, takatak.ca, alkao.ca, qmaps.ca, foodhub.on2go.ca = 200 ; flexs `/healthz` ok ; `sb-alkao.takatak.ca` 401/401/401 (`/functions/v1/` 400) ; 49 domaines : 45 en 200 (hors 200 : locactif.ca sans DNS, 6241.ca sans réponse, eyeclean.net et festiice.ca 403). *À relire à la FIN.*
- Cloud ALKAO (connecteur Supabase, 04 h 27 EST) : 11 fonctions inchangées, 75 migrations (dernière `20261201030000`), migrations du 6 déc. absentes. *À relire à la FIN.*
- Coolify v4.7.11 : VPS1 CPU ≈ 51 %, mémoire ≈ 56 %, charge ≈ 6 sur 6 cœurs, disque 67,7 % ; VPS2 métriques désactivées ; 45 + 35 mises à jour, redémarrage requis sur les deux ; pile Supabase `pblual…` = projet ALKAO (production, VPS2) = `sb-alkao.takatak.ca` (confirmé).
- Front-ends → projets (JS public) : flexs.ca → ALKAO ; cubafood.ca, 1lv.ca, co-work.ca, isexy.ca, rentauto.ca, app.mimt.ca (émetteur d'identité) → V1 ; ahmverdun.ca → STAGING ; promohavana.ca (`/billets` compris) → 6e projet `rdyjpa…` ; ocarinaspa.ca → 7e projet `jbdkvd…` ; qmaps.ca → pile auto-hébergée (pilote, VPS2). alkao.ca et foodhub.on2go.ca : rendus côté serveur, base non observable (alkao.ca : `alkao-postgres` prévu, notes des 8 et 10 déc.).
- Dépôt : `main` avance par Matt (46455c9 ; PR #63 et #74 fusionnées par lui) ; PR ouvertes : #67, #69, #70, #71, #73 (brouillons). Aucune décision de Matt sur la bascule dans GitHub ni Drive à 15 h 10 EST.

## Reste (rien d'exécuté sans OK écrit de Matt)
Bascule des bases (flexs/ALKAO, isexy + rentauto, ahmverdun, promohavana, ocarinaspa, cubafood/1lv/co-work) ; sites MochaHost (legal.takatak.ca, eyeclean.net, festiice.ca, ramassedebris.ca, 6241.ca) ; locactif.ca (paiement) ; suppression des anciens projets cloud (OK écrit, un à la fois).

## Prochaine étape exacte
Dès qu'une phrase écrite de Matt apparaît (GitHub ou Drive) : l'appliquer à la lettre. Sinon : relire seulement le delta (commits, PR, Drive) + relevé LIVE, mettre ce bloc à jour (remplacer).

## Blocages (Matt) — fiche : `docs/COOLIFY_DECISIONS_POUR_MATT_2026-12-16.md`
G1/G2 bascule FLEXS (date, heure, D1 a/b) · D2 version PostgreSQL · G3 O10 · G4 O13 · G5 accès 6e projet · G16 7e projet · G6 Auth V1 (6 sites) · G7 STAGING · G8 foodhub · G9 saisies (secrets, webhook Stripe) · G10 OK de suppression · G11 MochaHost · G12 locactif · G13 PR #67 · G14 rotation du mot de passe · G15 capacité · G17 maintenance · G18 conteneurs arrêtés.

Interdits respectés : aucune bascule, copie, installation de fonction, secret, webhook, rotation, suppression, pause, fusion, DNS, achat, reset ou mise à niveau, déconnexion, courriel ; aucun bouton d'action de Coolify.
