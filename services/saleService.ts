import { api, getEntrepriseId } from './api';

export interface CreateVenteRequest {
    /**
     * ULID d'un client enregistré. Détermine la grille tarifaire appliquée par
     * le backend via `type_client` — les prix envoyés dans `lignes` ne font donc
     * pas foi, le serveur les recalcule (CommandeTools::addLines).
     */
    client_id?: string | null;
    client_nom?: string;
    mode_paiement?: string;
    montant_recu?: number;
    lignes: {
        reference_id: number;
        taille_id?: number | null;
        quantite: number;
        prix_unitaire: number;
    }[];
}

/** Formate une Date en `YYYY-MM-DD` en heure locale (pas UTC : `toISOString()` décalerait le jour). */
export function toDateParam(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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
     * Ventes directes d'une journée donnée.
     * GET /entreprises/{id}/commandes?type=vente_directe&date=YYYY-MM-DD&search=…
     *
     * C'est le seul endpoint « commandes » qui gère `search` (sur `code` et
     * `client.nom`) et `date` — `commandes/period` ne connaît ni l'un ni l'autre.
     */
    async listByDay(date: string, page = 1, search?: string) {
        let url = `/entreprises/${getEntrepriseId()}/commandes?type=vente_directe&date=${date}&page=${page}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const response = await api.get(url);
        return response.data;
    },

    /**
     * Historique des ventes directes (POS), toutes dates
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
     *
     * ⚠️ Cet endpoint **ignore** toute recherche : `CommandeController::commandePeriod`
     * ne lit que `start_date`, `end_date`, `type` et `statut`. Les vues Semaine/Mois
     * filtrent donc côté client ; seule la vue Jour a une recherche serveur
     * (voir `listByDay`).
     */
    async listByPeriod(startDate: string, endDate: string, page = 1) {
        const response = await api.post(
            `/entreprises/${getEntrepriseId()}/commandes/period?page=${page}`,
            { start_date: startDate, end_date: endDate }
        );
        return response.data;
    },

    /**
     * Détail d'une commande/vente (inclut `reductions`, `retours`, `factures`, `reglements`)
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
};

export default saleService;
