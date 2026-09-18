import notificationService from '@/services/notificationService';
import { useAuthStore } from '@/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * Cloche + compteur de non-lues, affichée dans l'en-tête des onglets.
 *
 * C'est la boucle de retour du workflow de réduction : le vendeur apprend ici
 * que sa demande a été tranchée, l'admin qu'une demande l'attend.
 */
export function NotificationBell() {
    // La route `/notifications` est derrière `entreprise.selected` : l'interroger
    // sans entreprise courante ne renverrait que des 403, en boucle.
    const entrepriseId = useAuthStore((s) => s.currentEntrepriseId);

    const { data } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationService.list(),
        enabled: !!entrepriseId,
        // Une caisse reste ouverte des heures sur le même écran : sans
        // rafraîchissement périodique, la cloche ne bougerait jamais.
        refetchInterval: 60_000,
        retry: 1,
    });

    const nonLues = (data ?? []).filter((n) => !n.read_at).length;

    return (
        <TouchableOpacity
            style={styles.button}
            onPress={() => router.push('/notifications' as any)}
            accessibilityLabel={
                nonLues > 0 ? `${nonLues} notification(s) non lue(s)` : 'Notifications'
            }
        >
            <Ionicons name="notifications-outline" size={22} color="#fff" />
            {nonLues > 0 && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{nonLues > 99 ? '99+' : nonLues}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: { marginRight: 14, padding: 2 },
    badge: {
        position: 'absolute',
        top: -2,
        right: -4,
        backgroundColor: '#fff',
        borderRadius: 9,
        minWidth: 17,
        height: 17,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    badgeText: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 10,
        color: '#b55653',
    },
});
