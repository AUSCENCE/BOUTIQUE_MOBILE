import { useAuthStore } from '@/store/authStore';
import axios from 'axios';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.219.41:8000/api';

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

// Response interceptor — auto-logout on 401
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const isSelectEntreprise = error.config?.url?.includes('/select-entreprise');
            if (!isSelectEntreprise) {
                useAuthStore.getState().logout();
            }
        }
        console.error('API Error:', error.response?.data?.message || error.message);
        return Promise.reject(error);
    }
);

// Helper to get current entreprise ID (throws if none selected)
export const getEntrepriseId = (): number => {
    const id = useAuthStore.getState().currentEntrepriseId;
    if (!id) throw new Error("Aucune entreprise sélectionnée");
    return id;
};

// ApiResponseTools::format() on the backend always returns HTTP 200, even for
// `success: false` responses (validation/business errors) — axios never throws
// on those. Callers that need failures to actually reject must go through this.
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
