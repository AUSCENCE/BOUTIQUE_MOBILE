import { api, getEntrepriseId } from './api';

export interface ClientPayload {
    nom?: string;
    telephone: string;
    email?: string;
    adresse?: string;
    type_client_id?: number | null;
}

const clientService = {
    /**
     * Liste des clients d'une entreprise (avec pagination et recherche)
     * GET /entreprises/{id}/clients?page&per_page&search
     */
    async listByEntreprise(page = 1, search?: string) {
        let url = `/entreprises/${getEntrepriseId()}/clients?page=${page}&per_page=50`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Créer un client
     * POST /entreprises/{id}/clients
     */
    async create(data: ClientPayload) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/clients`, data);
        return response.data;
    },

    /**
     * Détails d'un client
     * GET /clients/{id}
     */
    async show(clientId: number) {
        const response = await api.get(`/entreprises/${getEntrepriseId()}/clients/${clientId}`);
        return response.data;
    },

    /**
     * Détails d'un client + historique des commandes + stats
     * GET /clients/{id}/details
     */
    async showWithDetails(clientId: number) {
        const response = await api.get(`/clients/${clientId}/details`);
        return response.data;
    },

    /**
     * Modifier un client
     * PUT /clients/{id}
     */
    async update(clientId: number, data: ClientPayload) {
        const response = await api.put(`/clients/${clientId}`, data);
        return response.data;
    },

    /**
     * Supprimer un client (refusé côté backend s'il a des commandes)
     * DELETE /clients/{id}
     */
    async destroy(clientId: number) {
        const response = await api.delete(`/clients/${clientId}`);
        return response.data;
    },
};

export default clientService;
