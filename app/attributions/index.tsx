import { EmptyState } from '@/components/ui/EmptyState';
import { StatutBadge } from '@/components/ui/StatutBadge';
import { Colors } from '@/constants/Colors';
import attributionService from '@/services/attributionService';
import { useAppTheme } from '@/store/themeStore';
import { AttributionStock } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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

type Filtre = 'en_attente' | 'acceptee' | 'toutes';

const FILTRES: { value: Filtre; label: string }[] = [
    { value: 'en_attente', label: 'À traiter' },
    { value: 'acceptee', label: 'Acceptées' },
    { value: 'toutes', label: 'Toutes' },
];

/**
 * Stock que la boutique alloue au vendeur connecté.
 *
 * Cas d'usage propre au terrain : le vendeur accepte (le stock lui est alors
 * décompté à chaque vente) ou refuse ce qu'on lui attribue. L'API restreint
 * déjà la liste au vendeur courant s'il n'a pas la permission `attribuer-stock`.
 */
export default function AttributionsScreen() {
    const [filtre, setFiltre] = useState<Filtre>('en_attente');
    const theme = useAppTheme();
    const queryClient = useQueryClient();

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['attributions', filtre],
        queryFn: ({ pageParam }) =>
            attributionService.list(pageParam, filtre === 'toutes' ? undefined : filtre),
        initialPageParam: 1,
        getNextPageParam: (lastPage) =>
            lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined,
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const attributions: AttributionStock[] = useMemo(
        () => (data?.pages ?? []).flatMap((page) => page?.data ?? []),
        [data]
    );

    const reponse = useMutation({
        mutationFn: ({ id, accepter }: { id: number; accepter: boolean }) =>
            attributionService.repondre(id, accepter),
        onSuccess: (_res, variables) => {
            queryClient.invalidateQueries({ queryKey: ['attributions'] });
            Alert.alert(
                'Attribution',
                variables.accepter
                    ? 'Attribution acceptée : le stock vous est alloué.'
                    : 'Attribution rejetée.'
            );
        },
        onError: (e: any) => Alert.alert('Erreur', e.message || 'Action impossible.'),
    });

    const libelle = (a: AttributionStock) => {
        const ref = a.reference_entreprise?.reference;
        const nom = ref?.produit?.name ?? ref?.reference ?? `Référence #${a.reference_entreprise_id}`;
        return a.taille?.libelle ? `${nom} — ${a.taille.libelle}` : nom;
    };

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
                    data={attributions}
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
                            <View style={styles.cardTop}>
                                <Text style={styles.nom} numberOfLines={2}>{libelle(item)}</Text>
                                <StatutBadge statut={item.statut} />
                            </View>
                            <Text style={styles.meta}>
                                {item.quantite} attribué{item.quantite > 1 ? 's' : ''}
                                {item.statut === 'acceptee' ? ` • ${item.quantite_restante} restant${item.quantite_restante > 1 ? 's' : ''}` : ''}
                            </Text>

                            {item.statut === 'en_attente' && (
                                <View style={styles.actions}>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, { backgroundColor: Colors.success[50] }]}
                                        onPress={() => reponse.mutate({ id: item.id, accepter: true })}
                                        disabled={reponse.isPending}
                                    >
                                        <Ionicons name="checkmark" size={16} color={Colors.success[600]} />
                                        <Text style={[styles.actionText, { color: Colors.success[600] }]}>Accepter</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, { backgroundColor: Colors.error[50] }]}
                                        onPress={() => reponse.mutate({ id: item.id, accepter: false })}
                                        disabled={reponse.isPending}
                                    >
                                        <Ionicons name="close" size={16} color={Colors.error[600]} />
                                        <Text style={[styles.actionText, { color: Colors.error[600] }]}>Refuser</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <EmptyState
                            icon="cube-outline"
                            title="Aucune attribution"
                            hint="Le stock qui vous est alloué par la boutique apparaîtra ici."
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
        gap: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
    nom: { flex: 1, fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[800] },
    meta: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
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
