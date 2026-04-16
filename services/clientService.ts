import { api, getEntrepriseId } from './api';

const clientService = {
    /**
     * Liste des clients d'une entreprise
     * GET /entreprises/{id}/clients?page
     */
    async listByEntreprise(page = 1) {
        const response = await api.get(`/entreprises/${getEntrepriseId()}/clients?page=${page}`);
        return response.data;
    },

    /**
     * Créer un client
     * POST /entreprises/{id}/clients
     */
    async create(data: { nom: string; telephone?: string; email?: string; adresse?: string }) {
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
};

export default clientService;
