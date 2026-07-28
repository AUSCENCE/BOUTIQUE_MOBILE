import { api, getEntrepriseId } from './api';
import { PresencePerimetre } from '@/types';

export interface PresenceFilters {
    date?: string;
    date_debut?: string;
    date_fin?: string;
    user_id?: number;
    statut?: string;
}

export interface PointageData {
    heure_arrivee?: string;
    heure_depart?: string;
    observation?: string;
    latitude?: number;
    longitude?: number;
}

const presenceService = {
    /**
     * Présences de toute l'équipe (entreprise)
     * GET /entreprises/{id}/presences
     */
    async listByEntreprise(page = 1, filters: PresenceFilters = {}) {
        const params = new URLSearchParams({ page: page.toString(), per_page: '50' });
        Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, String(v)); });
        const response = await api.get(`/entreprises/${getEntrepriseId()}/presences?${params.toString()}`);
        return response.data;
    },

    /**
     * Mes présences (utilisateur connecté)
     * GET /entreprises/{id}/presences/mes-presences
     */
    async mesPresences(page = 1, filters: PresenceFilters = {}) {
        const params = new URLSearchParams({ page: page.toString(), per_page: '31' });
        Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, String(v)); });
        const response = await api.get(`/entreprises/${getEntrepriseId()}/presences/mes-presences?${params.toString()}`);
        return response.data;
    },

    /** POST /entreprises/{id}/presences — pointer (check-in du jour) */
    async pointer(data: PointageData) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/presences`, data);
        return response.data;
    },

    /** PUT /presences/{id} */
    async update(presenceId: number, data: Partial<PointageData & { statut: string }>) {
        const response = await api.put(`/presences/${presenceId}`, data);
        return response.data;
    },

    /** DELETE /presences/{id} */
    async destroy(presenceId: number) {
        const response = await api.delete(`/presences/${presenceId}`);
        return response.data;
    },

    /** POST /presences/{id}/valider */
    async valider(presenceId: number, statut: string, observation?: string) {
        const response = await api.post(`/presences/${presenceId}/valider`, { statut, observation });
        return response.data;
    },

    /** GET /entreprises/{id}/presences/config */
    async getConfig() {
        const response = await api.get(`/entreprises/${getEntrepriseId()}/presences/config`);
        return response.data;
    },

    /** POST /entreprises/{id}/presences/config */
    async saveConfig(heureArrivee: string, heureDepart: string) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/presences/config`, {
            heure_arrivee: heureArrivee,
            heure_depart: heureDepart,
        });
        return response.data;
    },

    /** GET /entreprises/{id}/presences/perimetres */
    async getPerimetres(): Promise<{ perimetres: PresencePerimetre[]; rayon_technique: number }> {
        const response = await api.get(`/entreprises/${getEntrepriseId()}/presences/perimetres`);
        const data = response.data?.datas ?? response.data ?? {};
        return { perimetres: data.perimetres ?? [], rayon_technique: data.rayon_technique ?? 20 };
    },

    /** POST /entreprises/{id}/presences/perimetres */
    async createPerimetre(nom: string, latitude: number, longitude: number) {
        const response = await api.post(`/entreprises/${getEntrepriseId()}/presences/perimetres`, { nom, latitude, longitude });
        return response.data;
    },

    /** PUT /presences/perimetres/{id} */
    async updatePerimetre(id: number, data: Partial<Pick<PresencePerimetre, 'nom' | 'latitude' | 'longitude' | 'actif'>>) {
        const response = await api.put(`/presences/perimetres/${id}`, data);
        return response.data;
    },

    /** DELETE /presences/perimetres/{id} */
    async deletePerimetre(id: number) {
        const response = await api.delete(`/presences/perimetres/${id}`);
        return response.data;
    },
};

export default presenceService;
