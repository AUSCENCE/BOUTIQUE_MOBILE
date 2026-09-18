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

Application Expo **entièrement managée** — pas de dossiers `ios/`/`android/`, pas de `bundleIdentifier`/`package` configurés dans `app.json` (pas prêt pour soumission aux stores).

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

- Instance axios unique. **En dev**, la baseURL est dérivée dynamiquement de `Constants.expoConfig.hostUri` (IP LAN de la machine de dev) plutôt que lue depuis `.env` — s'adapte automatiquement si le Wi-Fi change. En prod, `EXPO_PUBLIC_API_URL`.
- Intercepteur requête : attache `Authorization: Bearer <token>` + `X-Entreprise-Id` (depuis `useAuthStore`), sauf sur `/select-entreprise`, `/my-entreprises`, `/login` — même pattern que le frontend web.
- Intercepteur réponse : déconnexion automatique sur 401.
- **Le backend renvoie toujours HTTP 200, même en erreur métier** — d'où l'enveloppe `ApiEnvelope<T>` + la fonction `unwrap()` (`services/api.ts`) que tout appelant doit utiliser pour transformer une erreur métier en exception JS réelle. Ne pas se fier au seul status code.
- `store/authStore.ts` (zustand) : `token`, `user`, `entreprises[]`, `currentEntrepriseId/Nom/Role`, `permissions[]`. Persistance **maison** via `store/storage.ts` (SecureStore sur natif, localStorage en fallback web) — ce n'est pas le middleware `persist` de zustand. Les permissions sont vidées dès qu'on change d'entreprise (elles sont propres à un tenant) et rechargées par `useSyncPermissions` (`hooks/use-can.ts`) depuis `GET /user/roles`.
- **Gating par permission** : `useCan('update-commandes')` masque une action que le backend refuserait (middleware `eperm:`). C'est du confort d'affichage, jamais de la sécurité. Cas particulier assumé : le backend laisse un utilisateur `update-commandes` valider sa **propre** demande de réduction ; le mobile l'interdit côté client (`demandeur_id !== user.id`).
- Autres services par domaine sous `services/` : `authService`, `attributionService`, `clientService`, `dashboardService`, `depenseService`, `factureService`, `notificationService`, `pointFinancierService`, `presenceService`, `reductionService`, `referenceService`, `retourService`, `saleService`, `ticketService`, `typeClientService`, `geo`.
- `.env` : `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_KKIAPAY_SANDBOX` (pas de secret exposé côté client).

## Tests

Setup réel (`jest-expo`), **7 fichiers de tests avec du contenu utile**, pas de simple squelette :
`utils/__tests__/money.test.ts` (coercion des decimals Laravel — garde contre un bug de concaténation de chaînes), `store/__tests__/{cartStore,authStore}.test.ts`, `services/__tests__/{referenceService,saleService,reductionService}.test.ts`, `components/paiement/__tests__/KkiapayWebView.test.ts`.

`reductionService.test.ts` couvre les deux pièges du workflow de réduction : les règles d'éligibilité rejouées côté client (jour même, statut, demande déjà en attente) et le fait qu'un refus métier arrive en **HTTP 200** — sans `unwrap()`, l'app afficherait « demande enregistrée » alors que rien n'a été créé.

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

## Particularités

- Présences géolocalisées : la permission `expo-location` explique explicitement à l'utilisateur qu'elle sert à vérifier qu'il pointe depuis un périmètre autorisé de l'entreprise (feature sans équivalent web).
- Paiement Kkiapay intégré via WebView (`components/paiement/KkiapayWebView.tsx`) et non un SDK natif.
- `types/index.ts` est un fichier plat unique (contrairement au web qui a un dossier `src/types/` par domaine) — cohérent avec la taille plus modeste de cette app.
- **`Commande` n'a ni colonne `reference` ni colonne `remise`.** Le numéro de vente est `code` ; la remise réelle se dérive des `reductions` validées et des `lignes[].remise`.
- Deux endpoints d'historique aux capacités différentes : `GET /entreprises/{id}/commandes` gère `date` **et** `search` (vue Jour), alors que `POST /commandes/period` n'accepte ni l'un ni l'autre — d'où le filtre client sur les vues Semaine/Mois.
- `GET /entreprises/{id}/dashboard` exige `index-dashboard-ecommerce` : un vendeur reçoit un 403, l'historique retombe alors sur un total calculé localement (repli attendu, pas une erreur).
