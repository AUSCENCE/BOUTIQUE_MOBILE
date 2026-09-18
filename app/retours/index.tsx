import { EmptyState } from '@/components/ui/EmptyState';
import { StatutBadge } from '@/components/ui/StatutBadge';
import { Colors } from '@/constants/Colors';
import { useCan } from '@/hooks/use-can';
import retourService from '@/services/retourService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { RetourCommande } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Filtre = 'en_attente' | 'valide' | 'rembourse' | 'toutes';

const FILTRES: { value: Filtre; label: string }[] = [
    { value: 'en_attente', label: 'En attente' },
    { value: 'valide', label: 'Validés' },
    { value: 'rembourse', label: 'Remboursés' },
    { value: 'toutes', label: 'Tous' },
];

export default function RetoursScreen() {
    const [filtre, setFiltre] = useState<Filtre>('en_attente');
    const theme = useAppTheme();
    const currency = useThemeStore((s) => s.currency);
    const queryClient = useQueryClient();
    const peutTraiter = useCan('update-commandes');

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['retours', filtre],
        queryFn: ({ pageParam }) =>
            retourService.list(pageParam, filtre === 'toutes' ? undefined : filtre),
        initialPageParam: 1,
        getNextPageParam: (lastPage) =>
            lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined,
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const retours: RetourCommande[] = useMemo(
        () => (data?.pages ?? []).flatMap((page) => page?.data ?? []),
        [data]
    );

    const action = useMutation({
        mutationFn: ({ retourId, type }: { retourId: number; type: 'valider' | 'rembourser' }) =>
            type === 'valider' ? retourService.valider(retourId) : retourService.rembourser(retourId),
        onSuccess: (_res, variables) => {
            queryClient.invalidateQueries({ queryKey: ['retours'] });
            queryClient.invalidateQueries({ queryKey: ['ventes'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            Alert.alert(
                'Retour',
                variables.type === 'valider'
                    ? 'Retour validé, le stock a été remis à jour.'
                    : 'Avoir remboursé.'
            );
        },
        onError: (e: any) => Alert.alert('Erreur', e.message || 'Action impossible.'),
    });

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.filtres}>
                {FILTRES.map((f) => {
                    const actif = f.value === filtre;
                    return (
                        <TouchableOpacity
                            key={f.value}
                            style={[styles.filtreBtn, actif && { backgroundColor: theme.brand[500] }]}
                            onPress={() => setFiltre(f.value)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.filtreText, actif && styles.filtreTextActif]}>{f.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={retours}
                    keyExtractor={(item) => item.id.toString()}
                    refreshing={isRefetching}
                    onRefresh={refetch}
                    onEndReached={() => {
                        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
                    }}
                    onEndReachedThreshold={0.4}
                    ListFooterComponent={
                        isFetchingNextPage ? (
                            <ActivityIndicator style={styles.footerLoader} size="small" color={theme.brand[500]} />
                        ) : null
                    }
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            <TouchableOpacity
                                onPress={() =>
                                    router.push({
                                        pathname: '/modal/vente-detail',
                                        params: { id: String(item.commande_id) },
                                    })
                                }
                                activeOpacity={0.8}
                            >
                                <View style={styles.cardTop}>
                                    <Text style={styles.code}>{item.code}</Text>
                                    <StatutBadge statut={item.statut} />
                                </View>
                                <Text style={styles.meta}>
                                    Vente {item.commande?.code ?? `#${item.commande_id}`}
                                    {item.user?.name ? ` • par ${item.user.name}` : ''}
                                </Text>
                                {item.motif ? <Text style={styles.motif}>« {item.motif} »</Text> : null}
                                <Text style={[styles.avoir, { color: theme.brand[500] }]}>
                                    Avoir : {toNumber(item.montant_avoir).toLocaleString('fr-FR')} {currency}
                                </Text>
                            </TouchableOpacity>

                            {peutTraiter && (item.statut === 'en_attente' || item.statut === 'valide') && (
                                <View style={styles.actions}>
                                    {item.statut === 'en_attente' && (
                                        <TouchableOpacity
                                            style={[styles.actionBtn, { backgroundColor: Colors.success[50] }]}
                                            onPress={() => action.mutate({ retourId: item.id, type: 'valider' })}
                                            disabled={action.isPending}
                                        >
                                            <Ionicons name="checkmark" size={16} color={Colors.success[600]} />
                                            <Text style={[styles.actionText, { color: Colors.success[600] }]}>
                                                Valider (remise en stock)
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                    {item.statut === 'valide' && (
                                        <TouchableOpacity
                                            style={[styles.actionBtn, { backgroundColor: theme.brand[50] }]}
                                            onPress={() => action.mutate({ retourId: item.id, type: 'rembourser' })}
                                            disabled={action.isPending}
                                        >
                                            <Ionicons name="cash-outline" size={16} color={theme.brand[600]} />
                                            <Text style={[styles.actionText, { color: theme.brand[600] }]}>
                                                Rembourser l&apos;avoir
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}
                        </View>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <EmptyState
                            icon="arrow-undo-outline"
                            title="Aucun retour sur ce filtre"
                            hint="Un retour se crée depuis le détail d'une vente."
                        />
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    filtres: {
        flexDirection: 'row',
        margin: 16,
        marginBottom: 8,
        backgroundColor: Colors.gray[100],
        borderRadius: 10,
        padding: 3,
        gap: 3,
    },
    filtreBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
    filtreText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: Colors.gray[600] },
    filtreTextActif: { color: '#fff', fontFamily: 'Outfit_600SemiBold' },
    list: { padding: 16, paddingTop: 4 },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        gap: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    code: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    meta: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 2 },
    motif: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[600], fontStyle: 'italic' },
    avoir: { fontFamily: 'Outfit_700Bold', fontSize: 15, marginTop: 4 },
    actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        paddingVertical: 9,
        borderRadius: 8,
    },
    actionText: { fontFamily: 'Outfit_600SemiBold', fontSize: 12 },
    footerLoader: { paddingVertical: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
