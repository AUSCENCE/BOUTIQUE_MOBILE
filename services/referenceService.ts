import { api, getEntrepriseId } from './api';

const referenceService = {
    /**
     * Liste des références d'une entreprise (avec pagination et recherche)
     * GET /entreprises/{id}/references?page&per_page=50&search
     */
    async listForEntreprise(page = 1, search?: string) {
        let url = `/entreprises/${getEntrepriseId()}/references?page=${page}&per_page=50`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Détails d'une référence pivot
     * GET /entreprises/{id}/references/{ref}
     */
    async show(referenceId: number) {
        const response = await api.get(`/entreprises/${getEntrepriseId()}/references/${referenceId}`);
        return response.data;
    },

    /**
     * Recherche par code-barres / code référence
     * GET /references/search/{code}
     */
    async searchByCode(code: string) {
        const response = await api.get(`/references/search/${code}`);
        return response.data;
    },
};

export default referenceService;
