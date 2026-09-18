import { AppNotification } from '@/types';
import { ApiEnvelope, api, unwrap } from './api';

/**
 * Notifications Laravel de l'utilisateur connecté (50 dernières).
 *
 * Ce sont des données personnelles, non scopées à une entreprise : les routes
 * n'ont volontairement pas de middleware de permission côté backend.
 * C'est ici qu'atterrissent les `ReductionNotification` (demande de réduction à
 * valider), `StockAlerteNotification` et `OnlineOrderReceived`.
 */
const notificationService = {
    /** GET /notifications */
    async list(): Promise<AppNotification[]> {
        const response = await api.get<ApiEnvelope<AppNotification[]>>('/notifications');
        return unwrap(response.data) ?? [];
    },

    /** POST /notifications/{id}/read — l'id est un UUID. */
    async markOneAsRead(id: string): Promise<void> {
        await api.post(`/notifications/${id}/read`);
    },

    /** POST /notifications/read-all */
    async markAllAsRead(): Promise<void> {
        await api.post('/notifications/read-all');
    },

    /** DELETE /notifications/read — purge les notifications déjà lues. */
    async deleteRead(): Promise<void> {
        await api.delete('/notifications/read');
    },
};

export default notificationService;
