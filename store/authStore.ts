import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const TOKEN_KEY = 'boutique_auth_token';
const ENTREPRISE_KEY = 'boutique_entreprise_id';
const ENTREPRISE_NOM_KEY = 'boutique_entreprise_nom';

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
    isLoading: boolean;

    // Actions
    setAuth: (token: string, user: User, entreprises?: AuthEntreprise[]) => void;
    setContext: (token: string, entrepriseId: number, entrepriseNom?: string) => void;
    logout: () => Promise<void>;
    loadToken: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
    token: null,
    user: null,
    entreprises: [],
    currentEntrepriseId: null,
    currentEntrepriseNom: null,
    isLoading: true,

    setAuth: (token, user, entreprises = []) => {
        SecureStore.setItemAsync(TOKEN_KEY, token);
        set({ token, user, entreprises });
    },

    setContext: (token, entrepriseId, entrepriseNom) => {
        SecureStore.setItemAsync(TOKEN_KEY, token);
        SecureStore.setItemAsync(ENTREPRISE_KEY, entrepriseId.toString());
        if (entrepriseNom) {
            SecureStore.setItemAsync(ENTREPRISE_NOM_KEY, entrepriseNom);
        }
        set({ token, currentEntrepriseId: entrepriseId, currentEntrepriseNom: entrepriseNom ?? null });
    },

    logout: async () => {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(ENTREPRISE_KEY);
        await SecureStore.deleteItemAsync(ENTREPRISE_NOM_KEY);
        set({ token: null, user: null, entreprises: [], currentEntrepriseId: null, currentEntrepriseNom: null });
    },

    loadToken: async () => {
        try {
            const token = await SecureStore.getItemAsync(TOKEN_KEY);
            const entIdStr = await SecureStore.getItemAsync(ENTREPRISE_KEY);
            const entNom = await SecureStore.getItemAsync(ENTREPRISE_NOM_KEY);
            if (token) {
                set({
                    token,
                    currentEntrepriseId: entIdStr ? parseInt(entIdStr, 10) : null,
                    currentEntrepriseNom: entNom ?? null,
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
