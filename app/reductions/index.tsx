import { EmptyState } from '@/components/ui/EmptyState';
import { StatutBadge } from '@/components/ui/StatutBadge';
import { Colors } from '@/constants/Colors';
import { useCan } from '@/hooks/use-can';
import reductionService from '@/services/reductionService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Reduction } from '@/types';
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

type Filtre = 'en_attente' | 'validee' | 'rejetee' | 'toutes';

const FILTRES: { value: Filtre; label: string }[] = [
    { value: 'en_attente', label: 'En attente' },
    { value: 'validee', label: 'Validées' },
    { value: 'rejetee', label: 'Rejetées' },
    { value: 'toutes', label: 'Toutes' },
];

/**
 * File des demandes de réduction de l'entreprise.
 *
 * Pensée pour le responsable qui traite les demandes de ses vendeurs sans devoir
 * ouvrir chaque vente une par une.
 */
export default function ReductionsScreen() {
    const [filtre, setFiltre] = useState<Filtre>('en_attente');
    const theme = useAppTheme();
    const currency = useThemeStore((s) => s.currency);
    const queryClient = useQueryClient();
    const userId = useAuthStore((s) => s.user?.id);
    // Même permission que la route `POST /reductions/{id}/valider` (eperm).
    const peutValider = useCan('validate-reductions');

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['reductions', filtre],
        queryFn: ({ pageParam }) =>
            reductionService.list(pageParam, filtre === 'toutes' ? undefined : filtre),
        initialPageParam: 1,
        getNextPageParam: (lastPage) =>
            lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined,
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const reductions: Reduction[] = useMemo(
        () => (data?.pages ?? []).flatMap((page) => page?.data ?? []),
        [data]
    );

    const validation = useMutation({
        mutationFn: ({ reductionId, valider }: { reductionId: number; valider: boolean }) =>
            reductionService.validate(reductionId, valider),
        onSuccess: (_res, variables) => {
            queryClient.invalidateQueries({ queryKey: ['reductions'] });
            queryClient.invalidateQueries({ queryKey: ['ventes'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            Alert.alert('Réduction', variables.valider ? 'Réduction validée.' : 'Réduction rejetée.');
        },
        onError: (e: any) => Alert.alert('Erreur', e.message || 'Action impossible.'),
    });

    // Cf. vente-detail : le backend ne distingue pas le demandeur du valideur,
    // on refuse donc l'auto-validation ici.
    const peutTrancher = (r: Reduction) => peutValider && r.demandeur_id !== userId;

    const total = reductions.reduce((s, r) => s + toNumber(r.montant), 0);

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

            {reductions.length > 0 && (
                <Text style={styles.total}>
                    {reductions.length} demande{reductions.length > 1 ? 's' : ''} •{' '}
                    {total.toLocaleString('fr-FR')} {currency}
                </Text>
            )}

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={reductions}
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
                                    item.commande &&
                                    router.push({
                                        pathname: '/modal/vente-detail',
                                        params: { id: String(item.commande_id) },
                                    })
                                }
                                activeOpacity={0.8}
                            >
                                <View style={styles.cardTop}>
                                    <Text style={styles.montant}>
                                        -{toNumber(item.montant).toLocaleString('fr-FR')} {currency}
                                    </Text>
                                    <StatutBadge statut={item.statut} />
                                </View>
                                <Text style={styles.meta}>
                                    {item.commande?.code ?? `Vente #${item.commande_id}`}
                                    {item.commande?.montant_total != null
                                        ? ` • total ${toNumber(item.commande.montant_total).toLocaleString('fr-FR')} ${currency}`
                                        : ''}
                                </Text>
                                <Text style={styles.meta}>
                                    Demandée par {item.demandeur?.name ?? 'un vendeur'}
                                    {item.validateur?.name ? ` • tranchée par ${item.validateur.name}` : ''}
                                </Text>
                            </TouchableOpacity>

                            {item.statut === 'en_attente' && peutTrancher(item) && (
                                <View style={styles.actions}>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, { backgroundColor: Colors.success[50] }]}
                                        onPress={() => validation.mutate({ reductionId: item.id, valider: true })}
                                        disabled={validation.isPending}
                                    >
                                        <Ionicons name="checkmark" size={16} color={Colors.success[600]} />
                                        <Text style={[styles.actionText, { color: Colors.success[600] }]}>Valider</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, { backgroundColor: Colors.error[50] }]}
                                        onPress={() => validation.mutate({ reductionId: item.id, valider: false })}
                                        disabled={validation.isPending}
                                    >
                                        <Ionicons name="close" size={16} color={Colors.error[600]} />
                                        <Text style={[styles.actionText, { color: Colors.error[600] }]}>Rejeter</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <EmptyState
                            icon="pricetag-outline"
                            title={
                                filtre === 'en_attente'
                                    ? 'Aucune demande en attente'
                                    : 'Aucune demande sur ce filtre'
                            }
                            hint="Les demandes se créent depuis le détail d'une vente du jour."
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
    total: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 12,
        color: Colors.gray[500],
        marginHorizontal: 18,
        marginBottom: 6,
    },
    list: { padding: 16, paddingTop: 4 },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        gap: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    montant: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: Colors.gray[800] },
    meta: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 2 },
    actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 9,
        borderRadius: 8,
    },
    actionText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13 },
    footerLoader: { paddingVertical: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
