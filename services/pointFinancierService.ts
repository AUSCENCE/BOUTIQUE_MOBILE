import { api, getEntrepriseId } from './api';

export interface PointFinancierCreatePayload {
    date_debut: string;
    date_fin: string;
    montant_declare?: number;
    observation?: string;
}

const pointFinancierService = {
    /**
     * Liste des points financiers (filtres statut/user_id/dates)
     * GET /entreprises/{id}/point-financiers
     */
    async listByEntreprise(page = 1, filters: { statut?: string; user_id?: number } = {}) {
        const params = new URLSearchParams({ page: page.toString(), per_page: '20' });
        if (filters.statut) params.append('statut', filters.statut);
        if (filters.user_id) params.append('user_id', filters.user_id.toString());
        const response = await api.get(`/entreprises/${getEntrepriseId()}/point-financiers?${params.toString()}`);
        return response.data;
    },

    /** POST /entreprises/{id}/point-financiers */
    async create(data: PointFinancierCreatePayload) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/point-financiers`, data);
        return response.data;
    },

    /** GET /point-financiers/{id} — retourne { point_financier, ventes } */
    async show(id: number) {
        const response = await api.get(`/point-financiers/${id}`);
        return response.data;
    },

    /** PUT /point-financiers/{id} — uniquement pendant que statut === 'en_attente' */
    async update(id: number, data: { montant_declare?: number; observation?: string }) {
        const response = await api.put(`/point-financiers/${id}`, data);
        return response.data;
    },

    /** POST /point-financiers/{id}/calculer */
    async calculer(id: number) {
        const response = await api.post(`/point-financiers/${id}/calculer`);
        return response.data;
    },

    /** POST /point-financiers/{id}/valider */
    async valider(id: number, statut: 'valide' | 'rejete', observation?: string) {
        const response = await api.post(`/point-financiers/${id}/valider`, { statut, observation });
        return response.data;
    },
};

export default pointFinancierService;
