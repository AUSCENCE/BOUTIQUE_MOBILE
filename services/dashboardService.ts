import { DashboardStats } from '@/types';
import { ApiEnvelope, api, getEntrepriseId, unwrap } from './api';

const dashboardService = {
    /**
     * GET /entreprises/{id}/dashboard — statistiques de la journée en cours.
     *
     * ⚠️ La route exige la permission `index-dashboard-ecommerce`, qu'un simple
     * vendeur n'a pas : l'appelant doit prévoir un repli (403) plutôt que de
     * traiter l'échec comme une erreur. Voir l'onglet Historique.
     */
    async today(): Promise<DashboardStats> {
        const response = await api.get<ApiEnvelope<DashboardStats>>(
            `/entreprises/${getEntrepriseId()}/dashboard`
        );
        return unwrap(response.data);
    },
};

export default dashboardService;
