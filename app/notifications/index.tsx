import { EmptyState } from '@/components/ui/EmptyState';
import { Colors } from '@/constants/Colors';
import notificationService from '@/services/notificationService';
import { useAppTheme } from '@/store/themeStore';
import { AppNotification } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Traduit une notification Laravel en icône + libellé.
 *
 * Le type PHP complet (`App\Notifications\ReductionNotification`) est la seule
 * information fiable sur la nature de la notification : le contenu de `data`
 * varie d'une notification à l'autre.
 */
function decrire(n: AppNotification): {
    icone: keyof typeof Ionicons.glyphMap;
    couleur: string;
    titre: string;
} {
    const type = n.type ?? '';
    if (type.includes('Reduction')) {
        return { icone: 'pricetag-outline', couleur: Colors.warning[600], titre: 'Demande de réduction' };
    }
    if (type.includes('StockAlerte')) {
        return { icone: 'alert-circle-outline', couleur: Colors.error[500], titre: 'Alerte de stock' };
    }
    if (type.includes('OnlineOrder')) {
        return { icone: 'bag-handle-outline', couleur: Colors.success[600], titre: 'Nouvelle commande en ligne' };
    }
    if (type.includes('Abonnement')) {
        return { icone: 'card-outline', couleur: Colors.gray[600], titre: 'Abonnement' };
    }
    if (type.includes('Invitation')) {
        return { icone: 'mail-outline', couleur: Colors.gray[600], titre: 'Invitation' };
    }
    return { icone: 'notifications-outline', couleur: Colors.gray[500], titre: 'Notification' };
}

function formatDate(iso: string) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function NotificationsScreen() {
    const theme = useAppTheme();
    const queryClient = useQueryClient();

    const { data, isLoading, refetch, isRefetching } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationService.list(),
        retry: 1,
    });

    const notifications = data ?? [];
    const nonLues = notifications.filter((n) => !n.read_at).length;

    const lireUne = useMutation({
        mutationFn: (id: string) => notificationService.markOneAsRead(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    });

    const toutLire = useMutation({
        mutationFn: () => notificationService.markAllAsRead(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    });

    /** Une notification de réduction pointe vers la vente concernée. */
    const ouvrir = (n: AppNotification) => {
        if (!n.read_at) lireUne.mutate(n.id);
        const commandeId = n.data?.commande_id;
        if (commandeId) {
            router.push({ pathname: '/modal/vente-detail', params: { id: String(commandeId) } });
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {nonLues > 0 && (
                <TouchableOpacity
                    style={styles.toutLireBtn}
                    onPress={() => toutLire.mutate()}
                    disabled={toutLire.isPending}
                >
                    <Ionicons name="checkmark-done-outline" size={16} color={theme.brand[500]} />
                    <Text style={[styles.toutLireText, { color: theme.brand[500] }]}>
                        Tout marquer comme lu ({nonLues})
                    </Text>
                </TouchableOpacity>
            )}

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item.id}
                    refreshing={isRefetching}
                    onRefresh={refetch}
                    renderItem={({ item }) => {
                        const { icone, couleur, titre } = decrire(item);
                        const lue = !!item.read_at;
                        return (
                            <TouchableOpacity
                                style={[styles.card, !lue && { borderLeftColor: couleur, borderLeftWidth: 3 }]}
                                onPress={() => ouvrir(item)}
                                activeOpacity={0.8}
                            >
                                <View style={[styles.iconWrap, { backgroundColor: `${couleur}1A` }]}>
                                    <Ionicons name={icone} size={18} color={couleur} />
                                </View>
                                <View style={styles.cardBody}>
                                    <Text style={[styles.titre, lue && styles.titreLue]}>{titre}</Text>
                                    <Text style={styles.message} numberOfLines={3}>
                                        {item.data?.message ?? 'Ouvrir pour voir le détail.'}
                                    </Text>
                                    <Text style={styles.date}>{formatDate(item.created_at)}</Text>
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <EmptyState
                            icon="notifications-off-outline"
                            title="Aucune notification"
                            hint="Les demandes de réduction, alertes de stock et commandes en ligne arrivent ici."
                        />
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    toutLireBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
    },
    toutLireText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13 },
    list: { padding: 16, gap: 10 },
    card: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 1,
    },
    iconWrap: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardBody: { flex: 1, gap: 2 },
    titre: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[800] },
    titreLue: { color: Colors.gray[500] },
    message: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[600] },
    date: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: Colors.gray[400], marginTop: 2 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
