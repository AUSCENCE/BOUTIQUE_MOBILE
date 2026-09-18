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
        const role =
            data.role ||
            data.datas?.role;

        return { token, user, entreprise, role, raw: data };
    },

    /** GET /profile */
    async getProfile() {
        const response = await api.get('/profile');
        return response.data?.datas ?? response.data;
    },

    /**
     * GET /user/roles → permissions de l'utilisateur **pour une entreprise donnée**.
     *
     * Le backend renvoie un tableau `entreprises[]`, chacune avec sa propre liste
     * de permissions ; un owner ou le créateur de l'entreprise reçoit déjà la
     * liste complète (UserController::getRoles), donc rien à traiter à part.
     * Renvoie un tableau vide si l'entreprise n'est pas dans la réponse — le
     * gating masque alors les actions au lieu de les autoriser par défaut.
     */
    async getPermissions(entrepriseId: number): Promise<string[]> {
        const response = await api.get('/user/roles');
        const datas = response.data?.datas ?? response.data;
        const entreprise = (datas?.entreprises ?? []).find((e: any) => e.id === entrepriseId);
        return entreprise?.permissions ?? [];
    },

    /** GET /invitations — invitations en attente pour l'utilisateur connecté */
    async getMyInvitations() {
        const response = await api.get('/invitations');
        return response.data?.datas ?? response.data?.data ?? response.data;
    },

    /** POST /invitations/{entreprise}/accept */
    async acceptInvitation(entrepriseId: number) {
        const response = await api.post(`/invitations/${entrepriseId}/accept`);
        return response.data;
    },

    /** POST /invitations/{entreprise}/decline */
    async declineInvitation(entrepriseId: number) {
        const response = await api.post(`/invitations/${entrepriseId}/decline`);
        return response.data;
    },
};

export default authService;
