import { useAuthStore } from '@/store/authStore';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { api } from './api';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.219.41:8000/api';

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

        const token = useAuthStore.getState().token;
        const fileUri = `${FileSystem.cacheDirectory}ticket_${commandeId}.pdf`;
        const result = await FileSystem.downloadAsync(`${BASE_URL}/commandes/${commandeId}/ticket-pdf`, fileUri, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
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
