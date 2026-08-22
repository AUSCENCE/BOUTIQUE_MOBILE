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
- `app/modal/` — `scanner` (code-barres/QR), `paiement`, `kkiapay-checkout` (paiement mobile money via WebView), `reduction`, `select-entreprise` (switch multi-tenant), formulaires (`client-form`, `depense-form`, `point-financier-form`), `vente-detail`

## API & multi-tenance (`services/api.ts`)

- Instance axios unique. **En dev**, la baseURL est dérivée dynamiquement de `Constants.expoConfig.hostUri` (IP LAN de la machine de dev) plutôt que lue depuis `.env` — s'adapte automatiquement si le Wi-Fi change. En prod, `EXPO_PUBLIC_API_URL`.
- Intercepteur requête : attache `Authorization: Bearer <token>` + `X-Entreprise-Id` (depuis `useAuthStore`), sauf sur `/select-entreprise`, `/my-entreprises`, `/login` — même pattern que le frontend web.
- Intercepteur réponse : déconnexion automatique sur 401.
- **Le backend renvoie toujours HTTP 200, même en erreur métier** — d'où l'enveloppe `ApiEnvelope<T>` + la fonction `unwrap()` (`services/api.ts`) que tout appelant doit utiliser pour transformer une erreur métier en exception JS réelle. Ne pas se fier au seul status code.
- `store/authStore.ts` (zustand) : `token`, `user`, `entreprises[]`, `currentEntrepriseId/Nom/Role`. Persistance **maison** via `store/storage.ts` (SecureStore sur natif, localStorage en fallback web) — ce n'est pas le middleware `persist` de zustand.
- Autres services par domaine sous `services/` : `authService`, `clientService`, `depenseService`, `factureService`, `pointFinancierService`, `presenceService`, `referenceService`, `saleService`, `ticketService`, `geo`.
- `.env` : `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_KKIAPAY_SANDBOX` (pas de secret exposé côté client).

## Tests

Setup réel (`jest-expo`), **6 fichiers de tests avec du contenu utile**, pas de simple squelette :
`utils/__tests__/money.test.ts` (coercion des decimals Laravel — garde contre un bug de concaténation de chaînes), `store/__tests__/{cartStore,authStore}.test.ts`, `services/__tests__/{referenceService,saleService}.test.ts`, `components/paiement/__tests__/KkiapayWebView.test.ts`.

**Ces tests ne tournent pas en CI** (`.gitlab-ci.yml` : `npm test` est commenté) — seul `npm run lint` s'exécute, et de façon non bloquante (`|| echo "Lint optionnel"`). Ne pas supposer qu'un test cassé sera détecté avant merge ; les lancer manuellement (`npm test`) quand vous touchez `store/`, `services/`, ou le paiement.

## Commandes

```
npm start          # expo start
npm run android / npm run ios / npm run web
npm run lint         # expo lint
npm test              # jest
```

## Particularités

- Présences géolocalisées : la permission `expo-location` explique explicitement à l'utilisateur qu'elle sert à vérifier qu'il pointe depuis un périmètre autorisé de l'entreprise (feature sans équivalent web).
- Paiement Kkiapay intégré via WebView (`components/paiement/KkiapayWebView.tsx`) et non un SDK natif.
- `types/index.ts` est un fichier plat unique (contrairement au web qui a un dossier `src/types/` par domaine) — cohérent avec la taille plus modeste de cette app.
