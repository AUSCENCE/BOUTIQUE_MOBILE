import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/Colors';
import depenseService from '@/services/depenseService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Depense, DepenseStat } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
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

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function statutBadge(statut: string) {
    return statut === 'paye'
        ? <Badge label="Payée" variant="success" />
        : <Badge label="En attente" variant="warning" />;
}

export default function DepensesScreen() {
    const now = useMemo(() => new Date(), []);
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const changeMonth = (delta: number) => {
        let m = month + delta;
        let y = year;
        if (m < 1) { m = 12; y -= 1; }
        if (m > 12) { m = 1; y += 1; }
        setMonth(m);
        setYear(y);
    };

    const { data: statsData } = useQuery({
        queryKey: ['depenses-stats', month, year],
        queryFn: () => depenseService.stats(month, year).then((r: any) => r.datas ?? r.data ?? r),
        placeholderData: keepPreviousData,
    });
    const stats: DepenseStat[] = statsData ?? [];
    const totalMois = stats.reduce((s, c) => s + toNumber(c.total), 0);

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['depenses', month, year],
        queryFn: ({ pageParam }) =>
            depenseService.listByEntreprise(pageParam, { month, year }).then((r: any) => r.datas ?? r.data ?? r),
        initialPageParam: 1,
        getNextPageParam: (lastPage: any) => {
            const current = lastPage?.current_page ?? 1;
            const last = lastPage?.last_page ?? 1;
            return current < last ? current + 1 : undefined;
        },
        placeholderData: keepPreviousData,
        retry: 1,
    });

    const depenses: Depense[] = useMemo(
        () => (data?.pages ?? []).flatMap((page: any) => page?.data ?? []),
        [data]
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Month navigator */}
            <View style={styles.monthRow}>
                <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthBtn}>
                    <Ionicons name="chevron-back" size={20} color={Colors.gray[600]} />
                </TouchableOpacity>
                <Text style={styles.monthLabel}>{MOIS[month - 1]} {year}</Text>
                <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthBtn}>
                    <Ionicons name="chevron-forward" size={20} color={Colors.gray[600]} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.categoriesBtn}
                    onPress={() => router.push('/depenses/categories' as any)}
                >
                    <Ionicons name="pricetags-outline" size={20} color={theme.brand[500]} />
                </TouchableOpacity>
            </View>

            {/* Summary */}
            <View style={[styles.summaryCard, { backgroundColor: theme.brand[500] }]}>
                <Text style={styles.summaryLabel}>Total dépenses du mois</Text>
                <Text style={styles.summaryValue}>{totalMois.toLocaleString('fr-FR')} {currency}</Text>
                {stats.length > 0 && (
                    <View style={styles.categoriesRow}>
                        {stats.slice(0, 4).map((s) => (
                            <View key={s.categorie} style={styles.categoryPill}>
                                <Text style={styles.categoryPillText}>{s.categorie} · {toNumber(s.total).toLocaleString('fr-FR')}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={depenses}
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
                            activeOpacity={item.source_type ? 1 : 0.8}
                            onPress={() => {
                                if (item.source_type) return; // dépense auto-générée, non éditable
                                router.push({ pathname: '/modal/depense-form', params: { id: item.id } });
                            }}
                        >
                            <View style={styles.cardTop}>
                                <Text style={styles.libelle} numberOfLines={1}>{item.libelle}</Text>
                                {statutBadge(item.statut)}
                            </View>
                            <View style={styles.cardMid}>
                                <Text style={styles.categorieText}>{item.categorie?.nom ?? '-'}</Text>
                                <Text style={styles.date}>{new Date(item.date_depense).toLocaleDateString('fr-FR')}</Text>
                            </View>
                            <View style={styles.cardBottom}>
                                <Text style={[styles.montant, { color: theme.brand[500] }]}>{toNumber(item.montant).toLocaleString('fr-FR')} {currency}</Text>
                                {item.source_type && (
                                    <Text style={styles.autoTag}>Générée automatiquement</Text>
                                )}
                            </View>
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="wallet-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucune dépense ce mois-ci</Text>
                        </View>
                    )}
                />
            )}

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: theme.brand[500] }]}
                onPress={() => router.push('/modal/depense-form' as any)}
                activeOpacity={0.85}
            >
                <Ionicons name="add" size={28} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    monthRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: Colors.gray[100],
        gap: 12,
    },
    monthBtn: { padding: 6 },
    monthLabel: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: Colors.gray[800], minWidth: 130, textAlign: 'center' },
    categoriesBtn: { position: 'absolute', right: 16, padding: 4 },
    summaryCard: { marginHorizontal: 16, marginTop: 12, marginBottom: 8, borderRadius: 14, padding: 18, gap: 8 },
    summaryLabel: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.85)' },
    summaryValue: { fontFamily: 'Outfit_700Bold', fontSize: 24, color: '#fff' },
    categoriesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
    categoryPill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
    categoryPillText: { fontFamily: 'Outfit_500Medium', fontSize: 11, color: '#fff' },
    list: { padding: 16, paddingTop: 4, paddingBottom: 90 },
    card: {
        backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, gap: 5,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    libelle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[800], flex: 1, marginRight: 8 },
    cardMid: { flexDirection: 'row', justifyContent: 'space-between' },
    categorieText: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    date: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[400] },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
    montant: { fontFamily: 'Outfit_700Bold', fontSize: 16 },
    autoTag: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: Colors.gray[400], fontStyle: 'italic' },
    footerLoader: { paddingVertical: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 15, color: Colors.gray[400] },
    fab: {
        position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
    },
});
