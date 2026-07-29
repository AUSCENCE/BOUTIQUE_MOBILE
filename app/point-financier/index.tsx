import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/Colors';
import pointFinancierService from '@/services/pointFinancierService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { PointFinancier } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type StatutFilter = 'tous' | 'en_attente' | 'valide' | 'rejete';

const FILTERS: { label: string; value: StatutFilter }[] = [
    { label: 'Tous', value: 'tous' },
    { label: 'En attente', value: 'en_attente' },
    { label: 'Validés', value: 'valide' },
    { label: 'Rejetés', value: 'rejete' },
];

function statutBadge(statut: PointFinancier['statut']) {
    switch (statut) {
        case 'valide': return <Badge label="Validé" variant="success" />;
        case 'rejete': return <Badge label="Rejeté" variant="error" />;
        default: return <Badge label="En attente" variant="warning" />;
    }
}

function formatDate(d: string) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PointFinancierScreen() {
    const [filter, setFilter] = useState<StatutFilter>('tous');
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['point-financiers', filter],
        queryFn: ({ pageParam }) =>
            pointFinancierService
                .listByEntreprise(pageParam, filter === 'tous' ? {} : { statut: filter })
                .then((r: any) => r.datas ?? r.data ?? r),
        initialPageParam: 1,
        getNextPageParam: (lastPage: any) => {
            const current = lastPage?.current_page ?? 1;
            const last = lastPage?.last_page ?? 1;
            return current < last ? current + 1 : undefined;
        },
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const points: PointFinancier[] = useMemo(
        () => (data?.pages ?? []).flatMap((page: any) => page?.data ?? []),
        [data]
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.filters}>
                {FILTERS.map((f) => (
                    <TouchableOpacity
                        key={f.value}
                        style={[styles.filterBtn, filter === f.value && { backgroundColor: theme.brand[500] }]}
                        onPress={() => setFilter(f.value)}
                    >
                        <Text style={[styles.filterText, filter === f.value && styles.filterTextActive]}>{f.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={points}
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
                        <TouchableOpacity
                            style={styles.card}
                            activeOpacity={0.8}
                            onPress={() => router.push({ pathname: '/point-financier/[id]', params: { id: item.id } })}
                        >
                            <View style={styles.cardTop}>
                                <Text style={styles.period}>{formatDate(item.date_debut)} → {formatDate(item.date_fin)}</Text>
                                {statutBadge(item.statut)}
                            </View>
                            {item.user?.name && <Text style={styles.userName}>{item.user.name}</Text>}
                            <View style={styles.cardBottom}>
                                <View>
                                    <Text style={styles.label}>Calculé</Text>
                                    <Text style={styles.montant}>{toNumber(item.montant_ventes_calcule).toLocaleString('fr-FR')} {currency}</Text>
                                </View>
                                <View>
                                    <Text style={styles.label}>Déclaré</Text>
                                    <Text style={styles.montant}>{toNumber(item.montant_declare).toLocaleString('fr-FR')} {currency}</Text>
                                </View>
                                <View>
                                    <Text style={styles.label}>Écart</Text>
                                    <Text style={[styles.montant, { color: toNumber(item.ecart) === 0 ? Colors.success[600] : Colors.error[500] }]}>
                                        {toNumber(item.ecart).toLocaleString('fr-FR')}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="calculator-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucun point financier</Text>
                        </View>
                    )}
                />
            )}

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: theme.brand[500] }]}
                onPress={() => router.push('/modal/point-financier-form' as any)}
                activeOpacity={0.85}
            >
                <Ionicons name="add" size={28} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    filters: {
        flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: Colors.gray[100], gap: 6,
    },
    filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: Colors.gray[100] },
    filterText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: Colors.gray[600] },
    filterTextActive: { color: '#fff' },
    list: { padding: 16, paddingTop: 8, paddingBottom: 90 },
    card: {
        backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, gap: 6,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    period: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    userName: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    label: { fontFamily: 'Outfit_400Regular', fontSize: 10, color: Colors.gray[400] },
    montant: { fontFamily: 'Outfit_700Bold', fontSize: 14, color: Colors.gray[800], marginTop: 1 },
    footerLoader: { paddingVertical: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 15, color: Colors.gray[400] },
    fab: {
        position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
    },
});
