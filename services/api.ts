import { useAuthStore } from '@/store/authStore';
import axios from 'axios';
import Constants from 'expo-constants';

// In dev, derive the backend host from Metro's own LAN address (Expo sets
// `hostUri` to whatever IP the phone actually used to reach the dev server)
// instead of a hand-maintained .env value — the dev machine's Wi-Fi IP can
// change (DHCP) and a stale EXPO_PUBLIC_API_URL silently breaks every request
// until someone notices and edits + restarts. Production builds have no
// hostUri and always use EXPO_PUBLIC_API_URL as configured.
function resolveBaseUrl(): string {
    const host = Constants.expoConfig?.hostUri?.split(':')[0];
    if (__DEV__ && host) {
        return `http://${host}:8000/api`;
    }
    return process.env.EXPO_PUBLIC_API_URL || 'http://192.168.219.41:8000/api';
}

export const BASE_URL = resolveBaseUrl();

export const api = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

// Request interceptor — attach Bearer token + X-Entreprise-Id header
api.interceptors.request.use((config) => {
    const { token, currentEntrepriseId } = useAuthStore.getState();

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    // Add entreprise context header (skip for context-selection routes)
    const isContextRoute =
        config.url?.includes('/select-entreprise') ||
        config.url?.includes('/my-entreprises') ||
        config.url?.includes('/login');

    if (currentEntrepriseId && !isContextRoute) {
        config.headers['X-Entreprise-Id'] = String(currentEntrepriseId);
    }

    return config;
});

/**
 * Message à montrer à l'utilisateur pour une erreur axios.
 *
 * `ApiResponseTools::format()` répond en **HTTP 422** quand `success` vaut false
 * (et 403/404 pour les refus d'accès) : axios lève alors une erreur dont le
 * `message` est technique (« Request failed with status code 422 »). Le vrai
 * message métier est dans le corps de la réponse.
 */
export function messageErreurApi(error: any): string {
    const message = error?.response?.data?.message;
    if (typeof message === 'string' && message.trim() !== '') {
        return message;
    }
    return error?.message || 'Une erreur est survenue.';
}

/** 403 renvoyé par le middleware `CheckAbonnement` du backend. */
export function estAbonnementExpire(error: any): boolean {
    return error?.response?.status === 403 && /abonnement/i.test(error?.response?.data?.message ?? '');
}

// Response interceptor — auto-logout on 401, abonnement expiré sur 403
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const isSelectEntreprise = error.config?.url?.includes('/select-entreprise');
            if (!isSelectEntreprise) {
                useAuthStore.getState().logout();
            }
        }
        if (estAbonnementExpire(error)) {
            useAuthStore.getState().setAbonnementExpire(true);
        }
        // Les écrans affichent `e.message` : on y place le message du backend.
        error.message = messageErreurApi(error);
        console.error('API Error:', error.message);
        return Promise.reject(error);
    }
);

// Helper to get current entreprise ID (throws if none selected)
export const getEntrepriseId = (): number => {
    const id = useAuthStore.getState().currentEntrepriseId;
    if (!id) throw new Error("Aucune entreprise sélectionnée");
    return id;
};

// ApiResponseTools::format() répond en 422 quand `success` est false (erreur
// rejetée par axios, cf. messageErreurApi). unwrap() reste la garde pour une
// réponse 2xx qui porterait malgré tout `success: false` (ancienne version du
// backend encore déployée, réponse construite à la main) : sans elle, l'app
// afficherait un succès alors que rien n'a été enregistré.
export interface ApiEnvelope<T> {
    message: string;
    success: boolean;
    datas: T;
}

export const unwrap = <T,>(data: ApiEnvelope<T>): T => {
    if (!data.success) {
        throw new Error(data.message || 'Une erreur est survenue.');
    }
    return data.datas;
};
