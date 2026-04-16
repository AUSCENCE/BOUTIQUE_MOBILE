import { api, getEntrepriseId } from './api';

export interface CreateVenteRequest {
    client_id?: number | null;
    client_nom?: string;
    mode_paiement?: string;
    montant_recu?: number;
    lignes: {
        reference_id: number;
        taille_id?: number | null;
        quantite: number;
        prix_unitaire: number;
        remise?: number;
    }[];
}

const saleService = {
    /**
     * Créer une vente directe (POS)
     * POST /entreprises/{id}/ventes-directes
     */
    async createDirectSale(data: CreateVenteRequest) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/ventes-directes`, data);
        return response.data;
    },

    /**
     * Historique des ventes directes (POS)
     * GET /entreprises/{id}/commandes?type=vente_directe
     */
    async listByEntreprise(page = 1, search?: string, date?: string) {
        let url = `/entreprises/${getEntrepriseId()}/commandes?type=vente_directe&page=${page}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        if (date) url += `&date=${date}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Commandes en ligne
     * GET /entreprises/{id}/commandes?type=commande
     */
    async listOnlineByEntreprise(page = 1, search?: string, date?: string) {
        let url = `/entreprises/${getEntrepriseId()}/commandes?type=commande&page=${page}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        if (date) url += `&date=${date}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Historique par période
     * POST /entreprises/{id}/commandes/period
     */
    async listByPeriod(startDate: string, endDate: string, page = 1, search?: string) {
        const params = new URLSearchParams({ page: page.toString() });
        if (search) params.append('search', search);

        const response = await api.post(
            `/entreprises/${getEntrepriseId()}/commandes/period?${params.toString()}`,
            { start_date: startDate, end_date: endDate, search }
        );
        return response.data;
    },

    /**
     * Détail d'une commande/vente
     * GET /commandes/{id}
     */
    async show(commandeId: number) {
        const response = await api.get(`/commandes/${commandeId}`);
        return response.data;
    },

    /**
     * Valider une commande (déstockage)
     * POST /commandes/{id}/valider
     */
    async valider(commandeId: number) {
        const response = await api.post(`/commandes/${commandeId}/valider`);
        return response.data;
    },

    /**
     * Marquer une commande comme livrée
     * POST /commandes/{id}/livrer
     */
    async livrer(commandeId: number, nomReceptionnaire: string) {
        const response = await api.post(`/commandes/${commandeId}/livrer`, {
            nom_receptionnaire: nomReceptionnaire,
        });
        return response.data;
    },

    /**
     * Réductions d'une entreprise
     * GET /entreprises/{id}/reductions
     */
    async listReductions(page = 1, statut?: string) {
        let url = `/entreprises/${getEntrepriseId()}/reductions?page=${page}`;
        if (statut) url += `&statut=${statut}`;
        const response = await api.get(url);
        return response.data;
    },
};

export default saleService;
