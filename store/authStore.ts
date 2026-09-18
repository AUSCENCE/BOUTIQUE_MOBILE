import { create } from 'zustand';
import { storage } from './storage';

const TOKEN_KEY = 'boutique_auth_token';
const ENTREPRISE_KEY = 'boutique_entreprise_id';
const ENTREPRISE_NOM_KEY = 'boutique_entreprise_nom';
const ENTREPRISE_ROLE_KEY = 'boutique_entreprise_role';
const KKIAPAY_PUBLIC_KEY_KEY = 'boutique_kkiapay_public_key';
const USER_KEY = 'boutique_user';
const PERMISSIONS_KEY = 'boutique_permissions';

interface User {
    id: number;
    name: string;
    email: string;
}

export interface AuthEntreprise {
    id: number;
    nom: string;
    [key: string]: any;
}

interface AuthStore {
    token: string | null;
    user: User | null;
    entreprises: AuthEntreprise[];
    currentEntrepriseId: number | null;
    currentEntrepriseNom: string | null;
    currentRole: string | null;
    /** entreprise.settings.kkiapay_public_key — configured per-entreprise on the
     * web admin (Paramètres > Paiement), not a build-time env var, so it can be
     * rotated without an app release. Null until the entreprise sets one. */
    kkiapayPublicKey: string | null;
    /**
     * Permissions de l'utilisateur **pour l'entreprise courante**, telles que
     * renvoyées par GET /user/roles (`datas.entreprises[].permissions`). Un
     * owner/créateur reçoit déjà la liste complète côté backend, donc aucun cas
     * particulier à traiter ici. Sert à masquer ce que l'utilisateur ne peut pas
     * faire plutôt que de le laisser se prendre un 403.
     */
    permissions: string[];
    /**
     * L'entreprise courante n'a plus d'abonnement actif : le backend refuse tout
     * en 403 (`CheckAbonnement`). Positionné par l'intercepteur axios, affiché par
     * `AbonnementExpire`. Non persisté : on revérifie à chaque lancement.
     */
    abonnementExpire: boolean;
    isLoading: boolean;

    // Actions
    setAuth: (token: string, user: User, entreprises?: AuthEntreprise[]) => void;
    setContext: (token: string, entrepriseId: number, entrepriseNom?: string, role?: string, kkiapayPublicKey?: string | null) => void;
    setPermissions: (permissions: string[]) => void;
    hasPermission: (permission: string) => boolean;
    setAbonnementExpire: (expire: boolean) => void;
    logout: () => Promise<void>;
    loadToken: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
    token: null,
    user: null,
    entreprises: [],
    currentEntrepriseId: null,
    currentEntrepriseNom: null,
    currentRole: null,
    kkiapayPublicKey: null,
    permissions: [],
    abonnementExpire: false,
    isLoading: true,

    setAuth: (token, user, entreprises = []) => {
        storage.setItem(TOKEN_KEY, token);
        // `user` est persisté : sans ça, après un redémarrage de l'app on ne sait
        // plus qui est connecté (nom affiché générique, et impossible de vérifier
        // qu'un valideur ne valide pas sa propre demande de réduction).
        storage.setItem(USER_KEY, JSON.stringify(user));
        set({ token, user, entreprises });
    },

    setPermissions: (permissions) => {
        storage.setItem(PERMISSIONS_KEY, JSON.stringify(permissions));
        set({ permissions });
    },

    hasPermission: (permission) => get().permissions.includes(permission),

    setAbonnementExpire: (expire) => set({ abonnementExpire: expire }),

    setContext: (token, entrepriseId, entrepriseNom, role, kkiapayPublicKey) => {
        // The backend may not always return a fresh token here (Sanctum tokens
        // can't be re-read in plain text once issued) — keep the existing one
        // rather than wiping it out, mirroring the web app's defensive handling.
        if (token) {
            storage.setItem(TOKEN_KEY, token);
        }
        storage.setItem(ENTREPRISE_KEY, entrepriseId.toString());
        if (entrepriseNom) {
            storage.setItem(ENTREPRISE_NOM_KEY, entrepriseNom);
        }
        if (role) {
            storage.setItem(ENTREPRISE_ROLE_KEY, role);
        }
        if (kkiapayPublicKey) {
            storage.setItem(KKIAPAY_PUBLIC_KEY_KEY, kkiapayPublicKey);
        } else {
            storage.deleteItem(KKIAPAY_PUBLIC_KEY_KEY);
        }
        set((state) => {
            // Les permissions sont propres à une entreprise : en changer doit les
            // vider immédiatement, sinon l'UI afficherait pendant un instant les
            // droits de l'entreprise précédente. `useSyncPermissions` les recharge.
            const changementEntreprise = state.currentEntrepriseId !== entrepriseId;
            if (changementEntreprise) {
                storage.deleteItem(PERMISSIONS_KEY);
            }
            return {
                token: token || state.token,
                currentEntrepriseId: entrepriseId,
                currentEntrepriseNom: entrepriseNom ?? null,
                currentRole: role ?? state.currentRole,
                kkiapayPublicKey: kkiapayPublicKey ?? null,
                permissions: changementEntreprise ? [] : state.permissions,
                // L'abonnement est propre à l'entreprise : la nouvelle sera revérifiée.
                abonnementExpire: changementEntreprise ? false : state.abonnementExpire,
            };
        });
    },

    logout: async () => {
        await storage.deleteItem(TOKEN_KEY);
        await storage.deleteItem(ENTREPRISE_KEY);
        await storage.deleteItem(ENTREPRISE_NOM_KEY);
        await storage.deleteItem(ENTREPRISE_ROLE_KEY);
        await storage.deleteItem(KKIAPAY_PUBLIC_KEY_KEY);
        await storage.deleteItem(USER_KEY);
        await storage.deleteItem(PERMISSIONS_KEY);
        set({
            token: null,
            user: null,
            entreprises: [],
            currentEntrepriseId: null,
            currentEntrepriseNom: null,
            currentRole: null,
            kkiapayPublicKey: null,
            permissions: [],
            abonnementExpire: false,
        });
    },

    loadToken: async () => {
        try {
            const token = await storage.getItem(TOKEN_KEY);
            const entIdStr = await storage.getItem(ENTREPRISE_KEY);
            const entNom = await storage.getItem(ENTREPRISE_NOM_KEY);
            const role = await storage.getItem(ENTREPRISE_ROLE_KEY);
            const kkiapayPublicKey = await storage.getItem(KKIAPAY_PUBLIC_KEY_KEY);
            const userRaw = await storage.getItem(USER_KEY);
            const permissionsRaw = await storage.getItem(PERMISSIONS_KEY);
            if (token) {
                set({
                    token,
                    user: safeParse<User | null>(userRaw, null),
                    permissions: safeParse<string[]>(permissionsRaw, []),
                    currentEntrepriseId: entIdStr ? parseInt(entIdStr, 10) : null,
                    currentEntrepriseNom: entNom ?? null,
                    currentRole: role ?? null,
                    kkiapayPublicKey: kkiapayPublicKey ?? null,
                    isLoading: false,
                });
            } else {
                set({ isLoading: false });
            }
        } catch {
            set({ isLoading: false });
        }
    },
}));

/** Un JSON corrompu en storage ne doit pas empêcher l'app de démarrer. */
function safeParse<T>(raw: string | null, fallback: T): T {
    if (!raw) return fallback;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
}
