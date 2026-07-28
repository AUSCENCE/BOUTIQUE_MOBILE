import { router } from 'expo-router';
import { Alert } from 'react-native';
import ticketService from './ticketService';

/** Shared post-payment success UX: offer the ticket, then go to history. */
export async function showSaleSuccess(commandeId: number, message: string) {
    Alert.alert('Vente réussie', message, [
        {
            text: 'Voir le ticket',
            onPress: async () => {
                try {
                    await ticketService.openTicket(commandeId);
                } catch (e: any) {
                    Alert.alert('Erreur', e.message || "Impossible d'ouvrir le ticket.");
                } finally {
                    router.replace('/(tabs)/historique');
                }
            },
        },
        { text: 'OK', onPress: () => router.replace('/(tabs)/historique') },
    ]);
}
