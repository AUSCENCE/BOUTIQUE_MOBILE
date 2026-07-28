import { api, getEntrepriseId } from './api';

export interface DepensePayload {
    libelle: string;
    montant: number;
    date_depense: string;
    categorie_id: number;
    statut?: 'paye' | 'en_attente';
}

export interface DepenseListFilters {
    month?: number;
    year?: number;
    categorie_id?: number;
    statut?: string;
    search?: string;
}

const depenseService = {
    /**
     * Liste des dépenses (filtres mois/année/catégorie/statut/recherche)
     * GET /entreprises/{id}/depenses
     */
    async listByEntreprise(page = 1, filters: DepenseListFilters = {}) {
        const params = new URLSearchParams({ page: page.toString(), per_page: '50' });
        if (filters.month) params.append('month', filters.month.toString());
        if (filters.year) params.append('year', filters.year.toString());
        if (filters.categorie_id) params.append('categorie_id', filters.categorie_id.toString());
        if (filters.statut) params.append('statut', filters.statut);
        if (filters.search) params.append('search', filters.search);
        const response = await api.get(`/entreprises/${getEntrepriseId()}/depenses?${params.toString()}`);
        return response.data;
    },

    /** GET /depenses/{id} */
    async show(depenseId: number) {
        const response = await api.get(`/depenses/${depenseId}`);
        return response.data;
    },

    /** POST /entreprises/{id}/depenses */
    async create(data: DepensePayload) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/depenses`, data);
        return response.data;
    },

    /** PUT /depenses/{id} */
    async update(depenseId: number, data: Partial<DepensePayload>) {
        const response = await api.put(`/depenses/${depenseId}`, data);
        return response.data;
    },

    /** DELETE /depenses/{id} */
    async destroy(depenseId: number) {
        const response = await api.delete(`/depenses/${depenseId}`);
        return response.data;
    },

    /**
     * Répartition par catégorie pour un mois donné
     * GET /entreprises/{id}/depenses/stats?month=&year=
     */
    async stats(month?: number, year?: number) {
        const params = new URLSearchParams();
        if (month) params.append('month', month.toString());
        if (year) params.append('year', year.toString());
        const response = await api.get(`/entreprises/${getEntrepriseId()}/depenses/stats?${params.toString()}`);
        return response.data;
    },

    /** GET /entreprises/{id}/depenses-categories */
    async listCategories() {
        const response = await api.get(`/entreprises/${getEntrepriseId()}/depenses-categories`);
        return response.data;
    },

    /** POST /entreprises/{id}/depenses-categories */
    async createCategorie(nom: string, description?: string) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/depenses-categories`, { nom, description });
        return response.data;
    },

    /** PUT /depenses-categories/{id} */
    async updateCategorie(categorieId: number, data: { nom?: string; description?: string }) {
        const response = await api.put(`/depenses-categories/${categorieId}`, data);
        return response.data;
    },

    /** DELETE /depenses-categories/{id} */
    async destroyCategorie(categorieId: number) {
        const response = await api.delete(`/depenses-categories/${categorieId}`);
        return response.data;
    },
};

export default depenseService;
