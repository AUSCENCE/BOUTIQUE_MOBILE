import { create } from 'zustand';
import { storage } from './storage';

const TOKEN_KEY = 'boutique_auth_token';
const ENTREPRISE_KEY = 'boutique_entreprise_id';
const ENTREPRISE_NOM_KEY = 'boutique_entreprise_nom';
const ENTREPRISE_ROLE_KEY = 'boutique_entreprise_role';
const KKIAPAY_PUBLIC_KEY_KEY = 'boutique_kkiapay_public_key';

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
    isLoading: boolean;

    // Actions
    setAuth: (token: string, user: User, entreprises?: AuthEntreprise[]) => void;
    setContext: (token: string, entrepriseId: number, entrepriseNom?: string, role?: string, kkiapayPublicKey?: string | null) => void;
    logout: () => Promise<void>;
    loadToken: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
    token: null,
    user: null,
    entreprises: [],
    currentEntrepriseId: null,
    currentEntrepriseNom: null,
    currentRole: null,
    kkiapayPublicKey: null,
    isLoading: true,

    setAuth: (token, user, entreprises = []) => {
        storage.setItem(TOKEN_KEY, token);
        set({ token, user, entreprises });
    },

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
        set((state) => ({
            token: token || state.token,
            currentEntrepriseId: entrepriseId,
            currentEntrepriseNom: entrepriseNom ?? null,
            currentRole: role ?? state.currentRole,
            kkiapayPublicKey: kkiapayPublicKey ?? null,
        }));
    },

    logout: async () => {
        await storage.deleteItem(TOKEN_KEY);
        await storage.deleteItem(ENTREPRISE_KEY);
        await storage.deleteItem(ENTREPRISE_NOM_KEY);
        await storage.deleteItem(ENTREPRISE_ROLE_KEY);
        await storage.deleteItem(KKIAPAY_PUBLIC_KEY_KEY);
        set({ token: null, user: null, entreprises: [], currentEntrepriseId: null, currentEntrepriseNom: null, currentRole: null, kkiapayPublicKey: null });
    },

    loadToken: async () => {
        try {
            const token = await storage.getItem(TOKEN_KEY);
            const entIdStr = await storage.getItem(ENTREPRISE_KEY);
            const entNom = await storage.getItem(ENTREPRISE_NOM_KEY);
            const role = await storage.getItem(ENTREPRISE_ROLE_KEY);
            const kkiapayPublicKey = await storage.getItem(KKIAPAY_PUBLIC_KEY_KEY);
            if (token) {
                set({
                    token,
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
