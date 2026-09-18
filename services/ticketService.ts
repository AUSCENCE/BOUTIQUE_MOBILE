import { useAuthStore } from '@/store/authStore';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { api, BASE_URL } from './api';

const ticketService = {
    /**
     * Ouvre (web) ou partage (natif) le ticket de caisse PDF d'une commande.
     * GET /commandes/{id}/ticket-pdf
     */
    async openTicket(commandeId: number) {
        if (Platform.OS === 'web') {
            const response = await api.get(`/commandes/${commandeId}/ticket-pdf`, { responseType: 'blob' });
            const blobUrl = URL.createObjectURL(response.data as Blob);
            window.open(blobUrl, '_blank');
            return;
        }

        // downloadAsync ne passe pas par l'instance axios : ses en-têtes (token +
        // entreprise courante, exigée par `entreprise.selected`) sont à reposer ici.
        const { token, currentEntrepriseId } = useAuthStore.getState();
        // Accept JSON : en cas de refus, Laravel répond 401/403 au lieu de rediriger.
        const headers: Record<string, string> = { Accept: 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        if (currentEntrepriseId) headers['X-Entreprise-Id'] = String(currentEntrepriseId);

        const fileUri = `${FileSystem.cacheDirectory}ticket_${commandeId}.pdf`;
        const result = await FileSystem.downloadAsync(`${BASE_URL}/commandes/${commandeId}/ticket-pdf`, fileUri, {
            headers,
        });

        if (result.status !== 200) {
            throw new Error(`Échec du téléchargement du ticket (${result.status})`);
        }

        if (!(await Sharing.isAvailableAsync())) {
            throw new Error("Le partage n'est pas disponible sur cet appareil.");
        }

        await Sharing.shareAsync(result.uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Ticket de caisse',
            UTI: 'com.adobe.pdf',
        });
    },
};

export default ticketService;
