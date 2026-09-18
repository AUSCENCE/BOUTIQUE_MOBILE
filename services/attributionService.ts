import { AttributionStock } from '@/types';
import { ApiEnvelope, api, getEntrepriseId, unwrap } from './api';

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
}

/**
 * Stock attribué au vendeur connecté.
 *
 * Le filtrage est fait côté serveur : sans la permission `attribuer-stock`,
 * l'API ne renvoie que les attributions du vendeur courant
 * (AttributionStockVendeurController::index) — inutile de refiltrer ici.
 */
const attributionService = {
    /** GET /entreprises/{id}/attributions-stock */
    async list(page = 1, statut?: AttributionStock['statut']): Promise<Paginated<AttributionStock>> {
        let url = `/entreprises/${getEntrepriseId()}/attributions-stock?page=${page}`;
        if (statut) url += `&statut=${statut}`;
        const response = await api.get<ApiEnvelope<Paginated<AttributionStock>>>(url);
        return unwrap(response.data);
    },

    /** POST /attributions-stock/{id}/repondre */
    async repondre(attributionId: number, accepter: boolean): Promise<AttributionStock> {
        const response = await api.post<ApiEnvelope<AttributionStock>>(
            `/attributions-stock/${attributionId}/repondre`,
            { accepter }
        );
        return unwrap(response.data);
    },
};

export default attributionService;
