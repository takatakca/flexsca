# FLEXS Mobile — responsive UX continuation
Date: 2026-12-14 01:13 EST
Agent: ChatGPT successor
Scope: mobile UX, responsive behavior and tests only. No backend/server probe loop.

## Result
**NO-GO for 100% LIVE mobile certification.** This pass reconciled the current repository and mobile handoff, reviewed the responsive implementation and CI evidence, and recorded the remaining device/store acceptance boundary. No verified defect justified a speculative code change. No application code, native project, backend, production state, store listing or signing material was changed.

## Repository and exact CI evidence
- Repository: https://github.com/takatakca/flexsca
- Main checkpoint at start: `8501a2277ac0402c61c6b603da6ff29097423b4a`; the following documentation-only checkpoint commit is `86e578d52b2ddf133498ce594874c69bb61c1fe0`.
- Exact-head Marketplace checks: https://github.com/takatakca/flexsca/actions/runs/49221167946 — COMPLETED / SUCCESS. The validate job's typecheck, lint, unit tests, readiness tests, build, browser smoke, CSP, built-browser, and Deno checks all completed successfully. This is repository CI, not a native Android/iOS build or a production deployment.
- Existing mobile implementation is already in main: Capacitor 8 projects under `android/` and `ios/App/`; canonical public URL handling in `src/lib/platform.ts`; deep-link and Android back handling in `src/components/NativeAppBridge.tsx`; responsive professional bottom navigation in `src/components/AppLayout.tsx`.
- Reviewed responsive foundations: `index.html` includes `viewport-fit=cover`; `src/index.css` applies native top/side safe-area insets and provides `.pb-safe`; dialogs use bounded `100dvh` heights and vertical scrolling; the customer ServiceFlowModal has a bounded card, scrollable body and persistent footer.
- Existing automated browser smoke includes mobile navigation and a horizontal-overflow assertion; `scripts/ocr-screen-audit.mjs` uses a 390×844 viewport and checks sideways overflow, failed requests, broken images and visible text. This pass reviewed those scripts; it did not execute them locally or claim a new device test.

## Native build and acceptance state
The current `docs/MOBILE_APPS.md` is explicit:
- Android previously compiled in a cloud session; its release bundle was unsigned. No physical Android device or emulator test was recorded.
- iOS was not compiled; it requires Xcode on macOS.
- Neither app has been signed or submitted to Google Play / App Store.
- Real-phone checklist remains outstanding for customer and professional accounts, keyboard-open wizard, persistence, Android back behavior, camera/gallery uploads, map/video, rotation, notch/home-indicator spacing and account deletion.
- Push notifications are not implemented. Do not claim native push parity.
- Store developer accounts, signing key, listing, review and any Apple payment treatment remain external/owner-controlled; no purchase or account creation was attempted.

## Live evidence and limitations
- Last documented public frontend smoke: https://github.com/takatakca/flexsca/actions/runs/49198826349 — SUCCESS 10/10, with bundle `assets/index-BUJIau9F.js` and three release markers. It is historical frontend evidence, not a mobile-device test or current served-SHA attestation.
- Fresh public GET attempts to https://flexs.ca/ and https://flexs.ca/healthz were inaccessible at the observer layer in this session. This is not evidence of an outage. No fresh HTTP status, current served bundle hash, Android install, iOS install or end-to-end mobile transaction is claimed.
- The Android app build workflow `.github/workflows/android-build.yml` is workflow_dispatch-only. It was not dispatched; the signing secrets are not inspected or changed.

## Exact remaining blockers / next actions
1. **O7 — real-device/store acceptance:** run the existing checklist on a physical Android phone with both customer and professional test accounts; capture model, OS and each result. Compile and test iOS on a Mac with Xcode. Do not create store/developer accounts or pay fees.
2. **Release signing and submission:** owner-held signing key / signing secrets, store account, listing, screenshots, data-safety/privacy answers and Apple payment review remain prerequisites. No unsigned bundle may be represented as store-ready.
3. **Live verification:** once a build is installed on the owner's actual devices, verify the exact release SHA/build identity, deep links, auth callbacks, navigation, safe areas, keyboard, camera/gallery, uploads, map/video and account deletion. Recheck public frontend release identity separately.
4. **O10/O13 are separate product-wide blockers:** backend Free-only isolation/recovery authorization and authoritative hosting/deployment control plane remain unresolved in the current FLEXS master checkpoint. This mobile pass did not touch them.

## Safety
No email or external message; no purchase/payment; no reset, sign-out or disconnect; no secret access/change; no SQL, migration, backup/export/restore; no merge, workflow dispatch, deployment, DNS or hosting change. No claim of 100% LIVE.

Signed textually: ChatGPT (operational checkpoint; not owner approval).


## POST-RECORD — 2026-12-14 01:16 EST
- Mobile audit checkpoint committed on main: b2471aaf57bc84e7251aede98a66d74213740b73; file readback verified at https://github.com/takatakca/flexsca/blob/main/docs/MOBILE_RESPONSIVE_AUDIT_2026-12-14.md.
- Google Drive audit document created in the FLEXS coordination folder and read back successfully: https://docs.google.com/document/d/15d9lT64WThSJcHlpgjCC47f2S_V8n7VwagQgYlkVsy0/edit.
- Documentation commit Marketplace run #49225536918 was IN_PROGRESS at the last check; npm ci completed, typecheck was running, remaining checks pending. Do not call it green until the exact run completes.


## O7 — PROTOCOLE DE VALIDATION APPAREILS ET PRÉPARATION BOUTIQUES
Date de préparation : 2026-12-14 02:05 EST
Statut : PRÉPARÉ / NON EXÉCUTÉ SUR APPAREIL
Portée : documentation et critères de test seulement. Aucun build natif, aucune signature, aucun compte boutique et aucune soumission effectués.

### A. Garde-fous avant les essais
- Le projet Capacitor partage le backend de flexs.ca. Le workflow Android indique explicitement que le test APK parle au backend LIVE et que les actions faites dans l'application sont réelles.
- En conséquence, ne pas exécuter sur le backend de production les scénarios qui créent une demande, modifient un profil, débloquent un lead, dépensent des crédits, envoient un message/courriel, effectuent un checkout ou suppriment un compte.
- Les scénarios transactionnels doivent attendre un environnement backend de test isolé, avec comptes jetables autorisés, données synthétiques et aucun envoi externe. Aucun courriel ne doit être envoyé dans cette passe.
- Les essais non mutatifs (installation, démarrage, rendu, rotation, navigation sans écriture, permissions affichées sans capture effective, affichage de pages publiques) peuvent être réalisés sur une build de test après confirmation de sa provenance.
- Ne jamais inscrire de secret, keystore, mot de passe, certificat privé, token ou données personnelles dans GitHub/Drive/WORKLOG.
- Capturer pour chaque essai : date/heure EST, opérateur, modèle exact, version OS, taille/résolution, build SHA/versionCode/versionName, APK/AAB/IPA SHA-256, réseau, étape, résultat PASS/FAIL/BLOCKED, capture anonymisée et logs expurgés.

### B. Matrice Android — exécution future
Préconditions : téléphone physique, Android supporté, APK de test provenant d'un run exact documenté, checksum calculé, test account non privilégié. L'APK actuel peut utiliser le backend LIVE : n'exécuter que les tests non mutatifs tant qu'un backend isolé n'est pas certifié.

1. Installation / mise à jour / désinstallation : APK vérifié, nom FLEXS, icône et version cohérents; aucune demande de permission inattendue.
2. Démarrage à froid / reprise : aucun écran blanc; réseau absent puis restauré; erreurs compréhensibles et aucune perte silencieuse.
3. Responsive : petit et grand téléphone, portrait/paysage, clavier ouvert, taille de police/affichage agrandie, notch, status bar, navigation système et barre inférieure; aucun chevauchement ni défilement horizontal.
4. Navigation : liens internes, dialogue ouvert/fermé, Android Back sur sous-page, dialogue, page d'accueil et app en arrière-plan; pas de sortie inattendue.
5. Langues : FR/EN, bascule et persistance après fermeture; vérifier accents, dates, devise CAD et textes non tronqués.
6. Auth sans émission de courriel : utiliser seulement une session de test préexistante ou une fixture approuvée; valider callback/deep-link sans déclencher de message réel. Sinon BLOCKED.
7. Pièces jointes : vérifier le sélecteur galerie/caméra sans publier ni téléverser de contenu réel; test d'upload seulement avec backend isolé et média synthétique.
8. Professionnel/client : vérifier visuellement listes, détails, états vides/erreur, permissions et masquage des données; ne pas débloquer de lead ni envoyer de devis/message en production.
9. Carte/vidéo : affichage et gestion des erreurs; ne pas activer localisation réelle sans nécessité/consentement.
10. Cycle de vie : verrouillage, retour au premier plan, changement réseau, rotation et reprise après 10 minutes.
11. Suppression du compte : ne jamais utiliser un compte réel; exécuter uniquement avec compte jetable et backend isolé, après autorisation.
12. Accessibilité : TalkBack, ordre de focus, labels, contrastes, cibles tactiles, zoom et clavier externe si disponible.

### C. Matrice iOS — exécution future
Préconditions : Mac avec Xcode, iPhone physique, projet ios/App/ et build issue d'un SHA exact. La compilation iOS n'est pas attestée actuellement.
1. Ouvrir ios/App/App.xcodeproj, confirmer Team/Bundle ID ca.flexs.app et capacités; ne pas changer le Bundle ID sans décision owner avant première soumission.
2. Compiler en configuration Debug sur appareil; consigner Xcode, SDK, iOS, build SHA et erreurs. Archive Release seulement après feu vert owner et préparation signing.
3. Vérifier démarrage à froid, reprise, mode avion/réseau restauré, portrait/paysage, safe areas, Dynamic Type, clavier, VoiceOver et gestes de navigation.
4. Vérifier Universal Links seulement après AASA valide et Team ID confirmé; tester /auth/*, /app/* et /my-requests/* avec fixture locale/préexistante, sans envoyer de courriel.
5. Vérifier caméra/photos avec permission minimale et médias synthétiques; aucun upload de données réelles.
6. Vérifier paiement/credits en mode visuel uniquement; ne jamais initier un paiement réel. Apple peut exiger In-App Purchase selon sa décision de revue.
7. Vérifier reprise, crash-free session et logs anonymisés. Push natif non implémenté : le déclarer absent, ne pas le présenter comme fonctionnel.
8. Supprimer un compte uniquement dans backend isolé avec compte jetable.

### D. Matrice de résultat — à remplir, pas de faux PASS
| Plateforme | Appareil/OS | Build SHA + hash | Cas | Résultat | Preuve |
| Android physique | À fournir | À fournir | A1–A12 | NOT RUN | — |
| iOS physique | À fournir | À fournir | I1–I8 | NOT RUN | — |
| Android Emulator | À fournir | À fournir | A1–A12 | NOT RUN | — |
Un test non exécuté reste NOT RUN; un scénario interdit par l'utilisation du backend LIVE reste BLOCKED, jamais PASS.

### E. Checklist signature Android — préparation uniquement
- [ ] Confirmer Bundle ID permanent : ca.flexs.app (capacitor.config.ts actuel).
- [ ] Owner confirme le nom légal du titulaire et l'accès Play Console; aucun compte ni paiement créé ici.
- [ ] Owner crée et garde le keystore d'upload dans un gestionnaire de secrets, avec sauvegarde sécurisée; jamais dans Git/Drive.
- [ ] Owner configure seulement les secrets GitHub attendus par .github/workflows/android-build.yml : FLEXS_KEYSTORE_BASE64, FLEXS_KEYSTORE_PASSWORD, FLEXS_KEY_ALIAS, FLEXS_KEY_PASSWORD. Ne pas lire/afficher leur valeur.
- [ ] Choisir Play App Signing, protéger l'upload key et documenter la procédure de rotation/récupération.
- [ ] Vérifier versionCode strictement croissant et versionName approuvée.
- [ ] Après build signé autorisé, vérifier apksigner/jarsigner, package, permissions, SHA-256 et artefacts; confirmer AAB signé avant tout upload.
- [ ] Après création Play Console / première upload, obtenir le fingerprint App Signing et publier assetlinks.json; vérifier Digital Asset Links depuis Android.
- [ ] Tester Internal testing avec groupe fermé avant toute demande de production.

### F. Checklist signature iOS — préparation uniquement
- [ ] Mac avec version Xcode/SDK compatible; vérifier compilation iOS avant toute archive.
- [ ] Owner confirme Apple Developer Team ID et titulaire légal; aucun compte ni frais engagés ici.
- [ ] Confirmer Bundle ID ca.flexs.app, App ID, provisioning profile, certificat de distribution et capacités minimales.
- [ ] Garder certificats, clés privées et profils hors Git/Drive; utiliser Keychain ou gestionnaire de secrets approuvé.
- [ ] Configurer Associated Domains applinks:flexs.ca uniquement après accord et vérifier AASA avec TeamID.ca.flexs.app.
- [ ] Archive Release signée, validation Organizer, export IPA et hash; pas de signature réalisée dans cette passe.
- [ ] TestFlight interne, test sur appareil physique, crash logs et revue privacy avant soumission App Store.

### G. Checklist fiche boutique et conformité — préparation uniquement
- [ ] Compte Play Console / Apple Developer au nom de l'entreprise, administrateurs et récupération contrôlés par l'owner.
- [ ] Nom FLEXS, description courte/longue, catégories, mots-clés, langues FR/EN et captures d'écran réelles par taille d'appareil.
- [ ] URL publique de confidentialité et support; vérifier la cohérence des textes FR/EN.
- [ ] Déclarer les catégories de données documentées dans docs/MOBILE_APPS.md : email, nom, téléphone, messages, documents téléversés et historique d'achat, selon collecte réelle et finalité.
- [ ] Déclarer chiffrement en transit, conservation, partage, suppression et fournisseurs selon le comportement réellement vérifié; ne pas deviner.
- [ ] URL de suppression de compte : https://flexs.ca/help/privacy; parcours in-app Settings > Account details > Delete my account. Vérifier que la page web est accessible et explique les étapes.
- [ ] Décrire les permissions caméra/photos/localisation seulement si elles sont réellement demandées et justifiées; fournir les disclosures requis.
- [ ] Décrire l'absence de push natif tant que non implémenté.
- [ ] Revue Apple du parcours crédits Stripe : décision Apple requise; ne pas supposer que le modèle marketplace est automatiquement exempté. Aucun achat de test réel.
- [ ] Préparer politique de support, contact de revue, identifiants de démo isolés et notes de test; aucun secret ni compte personnel dans les notes.
- [ ] Ne soumettre que lorsque tous les blocs précédents sont PASS, le build est signé et le propriétaire approuve explicitement la soumission.

### H. Critères de sortie O7
O7 peut être déclaré terminé uniquement après : Android physique PASS sur les scénarios autorisés, iOS compilé et testé sur iPhone, identité de build vérifiée, signing validé, fiches boutique complètes, privacy/data-safety revues, tests transactionnels isolés réussis et décision owner sur Apple credits. Le présent protocole ne ferme aucun de ces critères.

### I. Preuves de référence
- CI Marketplace exact-head b34c611a6fc2b5710edc01da8fb8199b6d1b0c35 : https://github.com/takatakca/flexsca/actions/runs/49225615741 — SUCCESS, 20 étapes principales.
- Live smoke antérieur : https://github.com/takatakca/flexsca/actions/runs/49198826349 — SUCCESS; logs attestent routes publiques, CSP, headers, répertoire et wizard. Cette preuve est historique et ne remplace pas une nouvelle exécution 10/10.
- Source de vérité mobile : docs/MOBILE_APPS.md (blob e9520282958b82b5afe3f0a6536a5680a4d09391).
- Workflow Android : .github/workflows/android-build.yml (blob a90a88ee6b9809e7d9cb1cb60d019c959a8ccaa2).
- Capacitor config : capacitor.config.ts (blob 0b5b3d069c4229e5742d7a7d7cdd874598e2cb2e).



## SUPERVISOR CHECKPOINT — 2026-12-14 02:05 EST
### Exact CI result
- Commit under test: b34c611a6fc2b5710edc01da8fb8199b6d1b0c35 (documentation checkpoint).
- Marketplace checks run #49225615741 / run number 931: COMPLETED / SUCCESS. Exact run job validate ID 151437219678 completed successfully; all 20 numbered validation steps completed, including npm ci, typecheck, lint, Vitest, backend-readiness tests, directory tests, build, browser smoke, CSP, built-browser smoke, artifact upload, Deno check and Deno test.
- Run: https://github.com/takatakca/flexsca/actions/runs/49225615741

### Public-site revalidation status
- A fresh browser-visible open of https://flexs.ca/ returned the FLEXS public homepage title, but the web retrieval reported its page crawl as 2 days old. This is not a fresh HTTP/route test.
- Prior Live site check #49198826349 remains SUCCESS; job logs explicitly report all tested public routes and checks passing, including the wizard, CSP, host security headers, directory and public bundle markers. It is historical evidence, not a new 02:05 EST 10/10.
- This Chat-mode GitHub connector exposes read/rerun-failed-job operations but no workflow-dispatch action for the live-check workflow. No workflow was dispatched and no successful job was misrepresented as rerun. Fresh 10/10 remains UNVERIFIED in this pass. Do not claim new live certification.

### O7 preparation
- Added a detailed O7 protocol in this report: physical Android and iOS device matrices; exact build/device evidence fields; safe non-mutating tests; production-backend safety gate; Android upload-key and Play signing checklist; iOS Team ID/certificate/provisioning checklist; store listing, privacy/data-safety, account deletion and Apple credits review checklist; exit criteria.
- Critical safety constraint: docs/MOBILE_APPS.md and the Android workflow state the test APK uses the LIVE backend. Transactional tests (create request, unlock lead, send quote/message, upload real files, checkout, delete account) are BLOCKED until an isolated backend and disposable test accounts are verified. No email may be sent.
- No APK/AAB/IPA built, no signing key or secret inspected/created, no store account created, no submission, no workflow dispatch, no deployment.

### Scope controls
- PR Drafts #63/#67/#69/#70/#71 remain untouched and unmerged.
- No reset, purchase, email, external message, secret mutation, backend mutation, DNS or hosting change.
