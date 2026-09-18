# BOUTIQUE_MOBILE — CLAUDE.md

App mobile Expo/React Native du SaaS multi-tenant Boutique/GPP. Voir `../CLAUDE.md` pour la vue d'ensemble multi-projets. `README.md` est le squelette `create-expo-app` par défaut, sans info projet — ce `CLAUDE.md` fait référence à la place.

## Rôle de l'app

**App staff/back-office en magasin, pas une app cliente.** Caisse/POS, historique des ventes, gestion des commandes, clients, dépenses, point financier, présences du personnel (avec géofencing). Un client final n'installe pas cette app — il utilise la boutique en ligne publique du frontend web (`../boutique-fontend`).

## Stack

- Expo SDK ~54, React Native 0.81, React 19, TypeScript ~5.9
- Routing : **expo-router** (file-based, `typedRoutes: true` dans `app.json`), `@react-navigation` en dessous
- Style : **nativewind** + Tailwind
- State : **zustand** (pas de Context ni Redux) + **`@tanstack/react-query`** pour le server-state
- HTTP : axios
- Notable : `expo-camera`/`expo-location` (scan code-barres/QR + géofencing présences), `expo-secure-store` (stockage token), `react-native-webview` (paiement Kkiapay), `react-native-qrcode-svg`

Application Expo **entièrement managée** (Continuous Native Generation) : pas de dossiers `ios/`/`android/` versionnés (ignorés par git, générés par `expo prebuild` ou par EAS Build). Identifiant `com.auxmaxtech.gpp` (iOS et Android), nom affiché « GPp Caisse ». Voir « Build natif (EAS) » plus bas.

## Structure (`app/`, Expo Router)

- `app/(auth)/login.tsx` — écran de connexion, gate gérée par `AuthGuard` dans `app/_layout.tsx`
- `app/(tabs)/` — `index.tsx` (POS/Caisse), `historique.tsx`, `commandes.tsx`, `parametres.tsx`
- `app/clients/`, `app/depenses/`, `app/point-financier/`, `app/presences/` (présences + config du périmètre géofencé)
- `app/reductions/`, `app/retours/`, `app/notifications/`, `app/attributions/` (stock alloué au vendeur) — accessibles depuis `Paramètres > Modules` et `> Ventes`, pas depuis les onglets
- `app/modal/` — `scanner` (code-barres/QR), `paiement`, `kkiapay-checkout` (paiement mobile money via WebView), `select-entreprise` (switch multi-tenant), `client-picker` (client rattaché à la vente), `reduction-request`, `retour-form`, formulaires (`client-form`, `depense-form`, `point-financier-form`), `vente-detail`

## Deux règles métier à ne pas casser

1. **Aucune remise n'est appliquée au panier.** Le POS vend au prix serveur ; une
   remise passe obligatoirement par une **demande de réduction** sur une vente du
   jour (`modal/reduction-request` → `POST /commandes/{id}/reductions`), validée par
   un responsable (`POST /reductions/{id}/valider`), ce qui décrémente alors
   `montant_total`. Un ancien écran appliquait une remise purement locale : la
   commande était enregistrée au prix plein alors qu'on encaissait le montant
   remisé. Ne pas réintroduire de remise côté panier.
2. **Le serveur fait autorité sur les montants.** `CommandeTools::addLines` écrase
   les `prix_unitaire` envoyés par le mobile (grille tarifaire par taille et par
   `type_client`). `modal/paiement` encaisse donc le montant renvoyé par le serveur
   (`commande.montant_total`, puis `facture.reste_a_payer`), jamais le total local —
   qui n'est qu'une estimation d'affichage.

## API & multi-tenance (`services/api.ts`)

- Instance axios unique. **En dev**, la baseURL est dérivée dynamiquement de `Constants.expoConfig.hostUri` (IP LAN de la machine de dev) plutôt que lue depuis `.env` — s'adapte automatiquement si le Wi-Fi change. En build, `EXPO_PUBLIC_API_URL`, **inliné à la compilation** et fixé par profil dans `eas.json` (la valeur LAN de `.env` ne sert qu'au dev). Réutiliser `BASE_URL` (exporté par `services/api.ts`) plutôt que relire la variable.
- Un appel hors axios (ex. `FileSystem.downloadAsync` du ticket PDF, `services/ticketService.ts`) doit reposer lui-même `Authorization` **et** `X-Entreprise-Id`, sinon 403 (`entreprise.selected`).
- Intercepteur requête : attache `Authorization: Bearer <token>` + `X-Entreprise-Id` (depuis `useAuthStore`), sauf sur `/select-entreprise`, `/my-entreprises`, `/login` — même pattern que le frontend web.
- Intercepteur réponse : déconnexion automatique sur 401 ; sur le 403 « abonnement expiré » (`CheckAbonnement`), pose `abonnementExpire` dans le store, ce qui affiche l'écran bloquant `components/ui/AbonnementExpire.tsx` (monté dans `app/_layout.tsx`, remis à zéro au changement d'entreprise et à la déconnexion).
- **Erreurs métier : HTTP 422.** `ApiResponseTools::format()` répond 422 quand `success` est false (403/404 pour les refus d'accès). L'intercepteur recopie `response.data.message` dans `error.message` (`messageErreurApi`) : un écran affiche simplement `e.message`, sans aller chercher `e.response.data`. L'enveloppe `ApiEnvelope<T>` + `unwrap()` restent la garde pour une réponse 2xx portant `success: false` — toujours passer par `unwrap()` pour lire `datas`.
- `store/authStore.ts` (zustand) : `token`, `user`, `entreprises[]`, `currentEntrepriseId/Nom/Role`, `permissions[]`. Persistance **maison** via `store/storage.ts` (SecureStore sur natif, localStorage en fallback web) — ce n'est pas le middleware `persist` de zustand. Les permissions sont vidées dès qu'on change d'entreprise (elles sont propres à un tenant) et rechargées par `useSyncPermissions` (`hooks/use-can.ts`) depuis `GET /user/roles`.
- **Gating par permission** : `useCan('<permission>')` masque une action que le backend refuserait (middleware `eperm:`) — utiliser **exactement** la permission de la route (`routes/api.php` du backend). C'est du confort d'affichage, jamais de la sécurité. Valider/rejeter une réduction exige `validate-reductions` (pas `update-commandes`) ; retours (valider/rembourser) : `update-commandes`. Cas particulier assumé : le backend laisse un utilisateur `validate-reductions` valider sa **propre** demande de réduction ; le mobile l'interdit côté client (`demandeur_id !== user.id`).
- Autres services par domaine sous `services/` : `authService`, `attributionService`, `clientService`, `dashboardService`, `depenseService`, `factureService`, `notificationService`, `pointFinancierService`, `presenceService`, `reductionService`, `referenceService`, `retourService`, `saleService`, `ticketService`, `typeClientService`, `geo`.
- `.env` : `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_KKIAPAY_SANDBOX` (pas de secret exposé côté client).

## Tests

Setup réel (`jest-expo`), **8 fichiers de tests avec du contenu utile**, pas de simple squelette :
`utils/__tests__/money.test.ts` (coercion des decimals Laravel — garde contre un bug de concaténation de chaînes), `store/__tests__/{cartStore,authStore}.test.ts`, `services/__tests__/{api,referenceService,saleService,reductionService}.test.ts`, `components/paiement/__tests__/KkiapayWebView.test.ts`.

`reductionService.test.ts` couvre les deux pièges du workflow de réduction : les règles d'éligibilité rejouées côté client (jour même, statut, demande déjà en attente) et le cas d'une réponse 2xx portant `success: false` — sans `unwrap()`, l'app afficherait « demande enregistrée » alors que rien n'a été créé. `api.test.ts` couvre l'extraction du message métier d'une erreur 422 et la détection du 403 d'abonnement expiré.

**Ces tests ne tournent pas en CI** (`.gitlab-ci.yml` : `npm test` est commenté) — seul `npm run lint` s'exécute, et de façon non bloquante (`|| echo "Lint optionnel"`). Ne pas supposer qu'un test cassé sera détecté avant merge ; les lancer manuellement (`npm test`) quand vous touchez `store/`, `services/`, ou le paiement.

## Commandes

```sh
npm start          # expo start
npm run android / npm run ios / npm run web
npm run lint         # expo lint
npm test              # jest
npx tsc --noEmit      # typage (non couvert par expo lint)
```

`npx tsc --noEmit` peut échouer sur des routes récemment ajoutées : `.expo/types/router.d.ts`
est **généré par `expo start`** et reste périmé tant que le serveur de dev n'a pas tourné.
D'où les `router.push('/ma/route' as any)` disséminés dans l'app.

## Build natif (EAS)

Aucune machine de l'équipe ne compile en local (pas de SDK Android, pas de Mac) : les binaires sortent d'**EAS Build** (cloud Expo). `eas.json` définit deux profils, chacun avec son `EXPO_PUBLIC_API_URL` (il prime sur `.env`) :

| Profil | Android | iOS | API |
|---|---|---|---|
| `preview` | APK installable directement | build **simulateur** (pas de compte Apple Developer) | `https://gppapi-dev.auxmaxtech.com/api`, Kkiapay sandbox |
| `production` | AAB (Play Store) | store — exige un compte Apple Developer | `https://gppapi.auxmaxtech.com/api`, Kkiapay réel |

```sh
npx eas-cli@latest login                       # une fois, compte Expo
npx eas-cli init                               # une fois : écrit extra.eas.projectId dans app.json (à committer)
npx eas-cli build -p android --profile preview
npx eas-cli build -p ios --profile preview
```

Numéros de version gérés par EAS (`appVersionSource: remote`, `autoIncrement` en production) : ne pas ajouter `versionCode`/`buildNumber` dans `app.json`.

Vérifier sans EAS que tout compile (utile avant de consommer un build) :

```sh
EXPO_PUBLIC_API_URL=https://gppapi.auxmaxtech.com/api npx expo export --platform ios --platform android --output-dir <dossier-temp>
npx expo prebuild --platform android --no-install   # puis supprimer android/ et restaurer les scripts de package.json
npx expo config --type introspect                   # Info.plist iOS final (prebuild iOS impossible sous Windows)
```

Permissions natives volontairement restreintes dans `app.json` : pas de micro (`expo-camera` ne sert qu'au scan), localisation « pendant l'utilisation » seulement, et `blockedPermissions` retire le stockage externe et `SYSTEM_ALERT_WINDOW` ajoutés par défaut. Icône et splash sont encore ceux du template Expo.

## Particularités

- Présences géolocalisées : la permission `expo-location` explique explicitement à l'utilisateur qu'elle sert à vérifier qu'il pointe depuis un périmètre autorisé de l'entreprise (feature sans équivalent web).
- `Alert.prompt` n'affiche rien sur Android (la fonction existe pourtant) : tester `Platform.OS === 'ios'`, pas la présence de la fonction (cf. livraison dans `app/(tabs)/commandes.tsx`).
- Paiement Kkiapay intégré via WebView (`components/paiement/KkiapayWebView.tsx`) et non un SDK natif.
- `types/index.ts` est un fichier plat unique (contrairement au web qui a un dossier `src/types/` par domaine) — cohérent avec la taille plus modeste de cette app.
- **`Commande` n'a ni colonne `reference` ni colonne `remise`.** Le numéro de vente est `code` ; la remise réelle se dérive des `reductions` validées et des `lignes[].remise`.
- Deux endpoints d'historique aux capacités différentes : `GET /entreprises/{id}/commandes` gère `date` **et** `search` (vue Jour), alors que `POST /commandes/period` n'accepte ni l'un ni l'autre — d'où le filtre client sur les vues Semaine/Mois.
- `GET /entreprises/{id}/dashboard` exige `index-dashboard-ecommerce` : un vendeur reçoit un 403, l'historique retombe alors sur un total calculé localement (repli attendu, pas une erreur).
