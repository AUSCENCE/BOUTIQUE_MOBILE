import { Client, ClientDetails } from '@/types';
import { ApiEnvelope, api, getEntrepriseId, unwrap } from './api';

export interface ClientPayload {
    nom?: string;
    telephone: string;
    email?: string;
    adresse?: string;
    type_client_id?: number | null;
}

interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
}

/**
 * Toutes les écritures passent par `unwrap()`.
 *
 * Sans ça, les refus métier du backend — téléphone déjà utilisé par un autre
 * client de l'entreprise, suppression d'un client ayant des commandes — arrivent
 * en HTTP 200 avec `success: false` : axios ne lève rien, et l'écran se fermait
 * en laissant croire que l'enregistrement avait réussi.
 */
const clientService = {
    /** GET /entreprises/{id}/clients?page&per_page&search */
    async listByEntreprise(page = 1, search?: string): Promise<Paginated<Client>> {
        let url = `/entreprises/${getEntrepriseId()}/clients?page=${page}&per_page=50`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        const response = await api.get<ApiEnvelope<Paginated<Client>>>(url);
        return unwrap(response.data);
    },

    /** POST /entreprises/{id}/clients */
    async create(data: ClientPayload): Promise<Client> {
        const response = await api.post<ApiEnvelope<Client>>(
            `/entreprises/${getEntrepriseId()}/clients`,
            data
        );
        return unwrap(response.data);
    },

    /** GET /clients/{id} */
    async show(clientId: string): Promise<Client> {
        const response = await api.get<ApiEnvelope<Client>>(`/clients/${clientId}`);
        return unwrap(response.data);
    },

    /** GET /clients/{id}/details — profil + historique des commandes + créances */
    async showWithDetails(clientId: string): Promise<ClientDetails> {
        const response = await api.get<ApiEnvelope<ClientDetails>>(`/clients/${clientId}/details`);
        return unwrap(response.data);
    },

    /** PUT /clients/{id} */
    async update(clientId: string, data: ClientPayload): Promise<Client> {
        const response = await api.put<ApiEnvelope<Client>>(`/clients/${clientId}`, data);
        return unwrap(response.data);
    },

    /** DELETE /clients/{id} — refusé par le backend si le client a des commandes. */
    async destroy(clientId: string): Promise<void> {
        const response = await api.delete<ApiEnvelope<null>>(`/clients/${clientId}`);
        unwrap(response.data);
    },
};

export default clientService;
