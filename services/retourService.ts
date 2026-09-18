import { RetourCommande } from '@/types';
import { ApiEnvelope, api, getEntrepriseId, unwrap } from './api';

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
}

export interface LigneRetourPayload {
    ligne_commande_id: number;
    quantite_retournee: number;
}

/**
 * Retours / avoirs sur une vente. Le backend refuse (HTTP 200 + success:false)
 * un retour sur une commande non éligible ou une quantité supérieure au
 * retournable restant — d'où `unwrap()` partout.
 */
const retourService = {
    /** POST /commandes/{id}/retours */
    async create(commandeId: number, lignes: LigneRetourPayload[], motif?: string): Promise<RetourCommande> {
        const response = await api.post<ApiEnvelope<RetourCommande>>(`/commandes/${commandeId}/retours`, {
            motif,
            lignes,
        });
        return unwrap(response.data);
    },

    /** GET /entreprises/{id}/retours */
    async list(page = 1, statut?: RetourCommande['statut'], search?: string): Promise<Paginated<RetourCommande>> {
        let url = `/entreprises/${getEntrepriseId()}/retours?page=${page}`;
        if (statut) url += `&statut=${statut}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const response = await api.get<ApiEnvelope<Paginated<RetourCommande>>>(url);
        return unwrap(response.data);
    },

    /** GET /retours/{id} */
    async show(retourId: number): Promise<RetourCommande> {
        const response = await api.get<ApiEnvelope<RetourCommande>>(`/retours/${retourId}`);
        return unwrap(response.data);
    },

    /** POST /retours/{id}/valider — remet la marchandise en stock. */
    async valider(retourId: number): Promise<RetourCommande> {
        const response = await api.post<ApiEnvelope<RetourCommande>>(`/retours/${retourId}/valider`);
        return unwrap(response.data);
    },

    /** POST /retours/{id}/rembourser — solde l'avoir. */
    async rembourser(retourId: number): Promise<RetourCommande> {
        const response = await api.post<ApiEnvelope<RetourCommande>>(`/retours/${retourId}/rembourser`);
        return unwrap(response.data);
    },
};

export default retourService;
