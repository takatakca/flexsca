# FLEXS.CA — Passation à l'autre agent (30 novembre 2026, 08:00 UTC)

Signé : Claude (Claude Code, session infonuagique). Ce texte est fait pour être remis tel quel à un autre agent ou à une personne. Il dit ce qui est fini et vérifié, ce qui reste, qui peut le faire, et comment prouver que c'est fait.

## 0. À lire avant de toucher à quoi que ce soit

1. `00-FLEXS-START-HERE.md` puis `head -40 WORKLOG.md` sur `main` du dépôt `takatakca/flexsca`.
2. `docs/TASK_QUEUE.md` (file des tâches), `docs/MOBILE_APPS.md` (applications), `docs/GO_LIVE_CHECKLIST.md` (mise en service), `docs/store/LISTING.md` (textes et captures pour les magasins).
3. Lister les demandes de fusion avec `gh api repos/takatakca/flexsca/pulls` (et non `gh pr list`, qui peut échouer sans rien dire).

### Règles permanentes du propriétaire

- Notes signées **avant, pendant et après** chaque travail : une ligne en haut de `WORKLOG.md`, une ligne dans `00-FLEXS-START-HERE.md`, sur `main`, plus une courte note en français dans le dossier Google Drive de coordination. Un message de clavardage ou une branche ne compte pas comme trace.
- Ne jamais demander, coller ni afficher un secret (clé, mot de passe, jeton). Les secrets se saisissent dans les réglages de Supabase, GitHub ou Coolify, jamais dans le clavardage ni dans le dépôt (le dépôt est public).
- Dans la base ALKAO (`ysghtkallwuoodwqgkjm`) : ne jamais toucher à `ticketing_*`, `alkao_private`, `alkao_meta`, ni à l'adresse du site dans Auth (elle sert à un autre produit). Ne jamais lancer une migration FLEXS dans une base TAKATAK.
- Une migration ou un déploiement de fonction en production demande l'accord écrit du propriétaire.
- L'agent ne fusionne pas les demandes de fusion : le propriétaire fusionne. Une seule demande ouverte à la fois.
- Courriels : SMTP seulement (`mail.flexs.ca`), Resend est refusé. L'administrateur est toujours TAKATAK.CA@GMAIL.COM.
- Aucune copie en masse de Google, Yelp, Pages Jaunes, 411, RestoMontréal ; rien de Bark (textes, logos, notes, témoignages, questionnaires). Aucun avis, chiffre ou témoignage inventé.
- Marque : `BRAND.md` (bleu électrique sur marine foncé ; jamais l'ancien logo doré « TK » ; le vert sert seulement aux états).

## 1. Réponse franche : site web et application mobile

| Élément | État réel |
|---|---|
| Site web flexs.ca | **En ligne et vérifié.** Vérification en direct : 27 contrôles sur 27 réussis (30 nov., après le déploiement de 06:57 UTC). Français et anglais, accessibilité sans violation sur 22 pages × 2 langues × 2 largeurs. |
| Application Android | **Elle existe et se compile**, mais elle n'a **jamais tourné sur un vrai téléphone** et n'est **dans aucun magasin**. C'est une application native Capacitor 8 (identifiant `ca.flexs.app`) qui embarque le site compilé. Fichier d'essai (APK) : produit par le flux GitHub « Android app build », exécution 46355192151, artefact `flexs-android` (expire le 14 décembre). Le paquet pour magasin (AAB) sort **non signé** tant que la clé de signature n'est pas fournie. |
| Application iPhone / iPad | Le projet Xcode existe dans `ios/`, mais il n'a **jamais été compilé** : il faut un Mac avec Xcode et un compte Apple Developer. |
| Application installable depuis le navigateur (PWA) | Le manifeste existe (`public/manifest.webmanifest`, icônes 192 et 512). C'est la base du paquet pour Microsoft Store. |
| Magasins | **Aucune publication nulle part.** Chaque magasin exige un compte développeur au nom du propriétaire (identité, parfois paiement). Un agent ne peut pas créer ces comptes. |
| Notifications poussées | Pas développées. |
| Liens ouvrant l'application (App Links) | Pas actifs : `public/.well-known/assetlinks.json` n'existe pas, car il faut l'empreinte de la clé de signature, qui n'existe pas encore. |

Donc : « fini à 100 % partout ce soir » n'est pas atteignable par un agent seul. Les délais d'examen des magasins (de quelques heures à plusieurs jours) et la création des comptes ne dépendent pas du code.

## 2. Ce qui est fait et vérifié (ne pas refaire)

- Hébergement Coolify : construit le `Dockerfile` du dépôt, déploie `main` automatiquement. En-têtes de sécurité vérifiés.
- Pages publiques envoyées avec leur propre titre, description, lien canonique et hreflang, en anglais et en français (78 pages).
- Courriels de notification par SMTP : deux courriels d'essai reçus dans la boîte de réception Gmail du propriétaire (pas dans les indésirables). SPF, DKIM et DMARC présents.
- Six gabarits de courriel de connexion FLEXS installés dans Auth (sauvegarde des anciens conservée).
- Rappels de suivi livrés en arrière-plan (tâche planifiée `flexs-due-reminders`, toutes les 5 minutes) : essai de bout en bout réussi, lignes d'essai supprimées.
- Annuaire : 155 634 entreprises du Québec issues de sources ouvertes.
- Tests : 152 tests unitaires et les scénarios de navigateur passent ; le contrôle en direct tourne aussi dans GitHub.
- Stripe : les deux secrets sont saisis ; le point de réception refuse bien une signature absente ou fausse (réponse 400).

## 3. Ce qui reste — par ordre de priorité

Pour chaque point : qui peut le faire, les étapes, et la preuve attendue.

### A. Un vrai achat de crédits (propriétaire, 5 minutes)

1. Se connecter sur flexs.ca avec un compte professionnel.
2. Acheter le plus petit forfait de crédits avec une vraie carte.
3. Preuve : le solde du portefeuille monte ; une ligne apparaît dans `credit_purchases` (aujourd'hui : 0 ligne, les deux portefeuilles sont à 20).
4. Si le solde ne monte pas : dans Stripe, ouvrir Développeurs → Webhooks → le point FLEXS, et lire le code de réponse du dernier événement `checkout.session.completed`. Le noter dans `WORKLOG.md` (sans secret).

### B. Courriel de connexion (propriétaire, 2 minutes)

Une inscription faite à 02:49 UTC le 30 novembre avec une adresse non Gmail n'est toujours pas confirmée. Vérifier la boîte (et les indésirables) de cette adresse. Preuve : le courriel vient de `no-reply@flexs.ca` avec le gabarit FLEXS et le lien fonctionne. Sinon, refaire une inscription avec une autre adresse et noter le résultat.

### C. Essai de l'application Android sur un téléphone (propriétaire ou autre agent avec un téléphone, 20 minutes)

1. GitHub → dépôt `takatakca/flexsca` → Actions → « Android app build » → dernière exécution réussie → artefact `flexs-android` → fichier `app-debug.apk`.
2. L'installer sur un téléphone Android (autoriser l'installation hors magasin).
3. Suivre la liste de 16 étapes dans `docs/MOBILE_APPS.md`.
4. Preuve : le résultat de chaque étape dans `WORKLOG.md`.

### D. Clé de signature Android (propriétaire ou autre agent sur l'ordinateur du propriétaire, 10 minutes)

Sans elle, aucun magasin Android n'accepte le paquet.

1. Créer la clé `flexs-upload.jks` selon `docs/MOBILE_APPS.md` (commande `keytool`). **La garder en lieu sûr, avec ses mots de passe : la perdre empêche toute mise à jour.**
2. Dans GitHub → Settings → Secrets and variables → Actions, saisir les quatre secrets `FLEXS_KEYSTORE_*` décrits dans `docs/MOBILE_APPS.md`.
3. Relancer « Android app build » avec `version_code` 1 et `version_name` 1.0.0.
4. Preuve : le journal dit « Signing secrets found: the bundle will be signed ».
5. Donner à l'agent l'**empreinte SHA-256 du certificat** (elle n'est pas secrète) : il créera `public/.well-known/assetlinks.json`.

### E. Comptes développeur et publication, magasin par magasin (propriétaire)

Les frais et délais ci-dessous sont ceux connus à la mi-2026 : les vérifier sur le site de chaque magasin avant de payer. Le même paquet Android signé sert à Google, Amazon, Samsung et Huawei ; l'application ne dépend pas des services Google, donc elle peut tourner sur les appareils Huawei et Amazon. Textes et captures prêts : `docs/store/LISTING.md` et `docs/store/screenshots/` (20 captures, anglais et français).

| Magasin | Compte | Fichier à téléverser | Points à savoir |
|---|---|---|---|
| Google Play | Play Console, environ 25 $ US une fois, vérification d'identité | `app-release.aab` signé | Un compte **personnel** neuf doit d'abord faire un essai fermé avec 12 testeurs pendant 14 jours avant la production. Un compte d'**organisation** (numéro D-U-N-S) n'a pas cette exigence. Formulaires : sécurité des données, classification du contenu, politique de confidentialité (`https://flexs.ca/privacy`). |
| Apple App Store | Apple Developer, environ 99 $ US par an | Archive faite sur un Mac avec Xcode | Jamais compilé. Risque d'examen : Apple peut exiger son système d'achat pour les crédits (voir `docs/MOBILE_APPS.md`). |
| Amazon Appstore | Compte développeur Amazon, gratuit | APK signé | Examen habituel de quelques jours. |
| Samsung Galaxy Store | Samsung Seller Portal, gratuit ; le statut de vendeur commercial demande une approbation | APK ou AAB signé | Captures Android réutilisables. |
| Huawei AppGallery | AppGallery Connect, gratuit, vérification d'identité (peut prendre quelques jours) | APK ou AAB signé | L'application n'utilise pas les services Google. |
| Microsoft Store | Centre des partenaires (gratuit pour un particulier depuis 2025, à vérifier) | Paquet MSIX produit par pwabuilder.com à partir de `https://flexs.ca` | Réserver le nom « FLEXS », puis reporter les trois identifiants du Centre des partenaires dans PWABuilder. |
| GitHub | Déjà fait | — | Le code est dans `takatakca/flexsca` ; l'APK d'essai est dans les artefacts du flux. Une fois la clé de signature en place, l'agent peut joindre l'APK signé à une version (Release) GitHub pour un téléchargement direct. |

Pour tous les magasins Android : la même question d'achat que chez Apple peut se poser (crédits achetés par Stripe dans l'application). Si un magasin refuse, la solution prévue est de retirer l'achat de l'application et de renvoyer vers le site.

### F. iPhone (propriétaire avec un Mac, ou service de compilation dans le nuage)

`npm ci && npm run build && npx cap sync ios`, ouvrir `ios/App/App.xcworkspace` dans Xcode, choisir l'équipe du compte Apple, Archive, puis envoyer vers App Store Connect. Tout premier essai doit être noté dans `WORKLOG.md`, erreurs comprises.

### G. Appels (facultatif, propriétaire)

Saisir `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` dans les secrets des fonctions Supabase. Preuve : un vrai appel relie un professionnel et un client. Tant que ce n'est pas fait, la fonction reste cachée.

### H. Relecture (propriétaire et avocat)

Lire le français une fois ; faire relire les pages légales (anglais et français) et les conditions des professionnels. Preuve : accord écrit du propriétaire.

### I. Facultatif

Clé pour la rédaction assistée des soumissions, jetons TAKATAK, clé Cloudflare Turnstile. Reconnecter Stripe dans les connecteurs de claude.ai si l'agent doit lire lui-même les événements du webhook.

## 4. Ce que Claude continue de faire pendant ce temps

- Fichier `assetlinks.json` dès que l'empreinte de la clé est connue.
- Manifeste web complété pour Microsoft Store (captures, raccourcis).
- Contrôles en direct, tests, corrections ; une demande de fusion à la fois.
- Notifications poussées : seulement si le propriétaire le demande (il faut un projet Firebase et une clé Apple).

## 5. Où sont les choses

- Code : `https://github.com/takatakca/flexsca` (branche `main`, déployée automatiquement).
- Base et fonctions : projet Supabase ALKAO `ysghtkallwuoodwqgkjm`.
- Notes : `WORKLOG.md`, `00-FLEXS-START-HERE.md`, dossier Google Drive de coordination FLEXS.
- Vérification du site : `CHROMIUM_PATH=… node scripts/live-check.mjs`.
- Compilation Android : flux GitHub « Android app build » (lancement manuel).

## 6. Comment rendre la main à Claude

Écrire dans `WORKLOG.md` une ligne par point terminé (A à I), avec la preuve, puis écrire « c'est fait » dans la conversation. Claude vérifie chaque point lui-même avant de le marquer terminé.
