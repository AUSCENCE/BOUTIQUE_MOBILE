import { api } from './api';

export interface LoginCredentials {
    email: string;
    password: string;
}

const authService = {
    /** POST /login */
    async login(credentials: LoginCredentials) {
        const response = await api.post('/login', credentials);
        return response.data;
    },

    /** POST /logout */
    async logout() {
        await api.post('/logout');
    },

    /** GET /my-entreprises */
    async getMyEntreprises() {
        const response = await api.get('/my-entreprises');
        return response.data?.datas ?? response.data?.data ?? response.data;
    },

    /**
     * POST /select-entreprise
     * Handles both response structures (flat or nested under `datas`)
     */
    async selectEntreprise(entrepriseId: number) {
        const response = await api.post('/select-entreprise', { entreprise_id: entrepriseId });
        const data = response.data;

        // Robust extraction (mirrors web frontend logic)
        const token =
            data.access_token ||
            data.datas?.access_token ||
            data.datas?.token;
        const user =
            data.user ||
            data.datas?.user;
        const entreprise =
            data.entreprise ||
            data.datas?.entreprise;

        return { token, user, entreprise, raw: data };
    },

    /** GET /profile */
    async getProfile() {
        const response = await api.get('/profile');
        return response.data?.datas ?? response.data;
    },
};

export default authService;
