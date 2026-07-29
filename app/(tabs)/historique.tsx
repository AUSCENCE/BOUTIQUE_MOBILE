import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/Colors';
import saleService from '@/services/saleService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Vente } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Semaine en cours : lundi 00:00:00 → dimanche 23:59:59 (heure locale)
function getCurrentWeekRange() {
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) =>
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

    const now = new Date();
    const day = now.getDay(); // 0 = dimanche ... 6 = samedi
    const diffToMonday = day === 0 ? 6 : day - 1;

    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() - diffToMonday);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    return { start: fmt(monday), end: fmt(sunday), key: fmt(monday).slice(0, 10) };
}

function venteBadge(statut: Vente['statut']) {
    switch (statut) {
        case 'livree': case 'livrée': return <Badge label="Livrée" variant="success" />;
        case 'en_attente': return <Badge label="En attente" variant="warning" />;
        case 'annulee': case 'annulée': return <Badge label="Annulée" variant="error" />;
        default: return <Badge label={statut} variant="default" />;
    }
}

function modePaiementLabel(mode?: string) {
    if (!mode) return '-';
    switch (mode) {
        case 'espece': return 'Espèces';
        case 'mobile_money': return 'Mobile Money';
        case 'carte': return 'Carte';
        case 'virement': return 'Virement';
        default: return mode;
    }
}

function formatDate(dateStr: string) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function HistoriqueScreen() {
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const week = useMemo(() => getCurrentWeekRange(), []);

    // Débounce : évite un fetch réseau à chaque frappe. Le backend filtre déjà
    // sur `commandes.code` OU `client.nom` avec un seul terme de recherche —
    // donc un unique champ couvre à la fois "client" et "n° de facture".
    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(t);
    }, [search]);

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['ventes', 'semaine', week.key, debouncedSearch],
        queryFn: ({ pageParam }) =>
            saleService
                .listByPeriod(week.start, week.end, pageParam, debouncedSearch || undefined)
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

    const ventes: Vente[] = useMemo(
        () => (data?.pages ?? []).flatMap((page: any) => page?.data ?? []),
        [data]
    );

    const totalJour = ventes
        .filter(
            (v) =>
                v.statut !== 'annulee' && v.statut !== 'annulée' &&
                new Date(v.date_commande).toDateString() === new Date().toDateString()
        )
        .reduce((s, v) => s + toNumber(v.montant_total ?? v.total), 0);

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Daily Summary Card */}
            <View style={[styles.summaryCard, { backgroundColor: theme.brand[500] }]}>
                <View>
                    <Text style={styles.summaryLabel}>Chiffre d&apos;affaires du jour</Text>
                    <Text style={styles.summaryValue}>{totalJour.toLocaleString('fr-FR')} {currency}</Text>
                </View>
                <View style={styles.summaryRight}>
                    <Ionicons name="trending-up" size={28} color={Colors.success[500]} />
                    <Text style={styles.salesCount}>{ventes.filter(v => v.statut !== 'annulee' && v.statut !== 'annulée').length} ventes</Text>
                </View>
            </View>
            <Text style={styles.weekLabel}>Semaine en cours</Text>

            {/* Search */}
            <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={Colors.gray[400]} />
                <TextInput
                    style={styles.input}
                    placeholder="Rechercher par n° de facture ou client..."
                    placeholderTextColor={Colors.gray[400]}
                    value={search}
                    onChangeText={setSearch}
                />
            </View>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={ventes}
                    keyExtractor={(item) => item.id.toString()}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefetching}
                            onRefresh={refetch}
                            tintColor={theme.brand[500]}
                        />
                    }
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
                            onPress={() => router.push({ pathname: '/modal/vente-detail', params: { id: item.id } })}
                            activeOpacity={0.8}
                        >
                            <View style={styles.cardTop}>
                                <Text style={styles.ref}>{item.reference}</Text>
                                {venteBadge(item.statut)}
                            </View>
                            <View style={styles.cardMid}>
                                <Text style={styles.date}>{formatDate(item.date_commande)}</Text>
                                {item.client && (
                                    <Text style={styles.client}>
                                        <Ionicons name="person-outline" size={12} /> {item.client.nom ?? 'Inconnu'}
                                    </Text>
                                )}
                            </View>
                            <View style={styles.cardBottom}>
                                <Text style={styles.modeText}>{modePaiementLabel((item as any).mode_paiement)}</Text>
                                <Text style={[styles.total, { color: theme.brand[500] }]}>{toNumber(item.montant_total ?? item.total).toLocaleString('fr-FR')} {currency}</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="time-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucune vente cette semaine</Text>
                        </View>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    summaryCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginHorizontal: 16,
        marginTop: 16,
        marginBottom: 8,
        borderRadius: 14,
        padding: 20,
    },
    summaryLabel: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.85)' },
    summaryValue: { fontFamily: 'Outfit_700Bold', fontSize: 22, color: '#fff', marginTop: 4 },
    summaryRight: { alignItems: 'center', gap: 4 },
    salesCount: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: '#fff' },
    weekLabel: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 12,
        color: Colors.gray[500],
        marginHorizontal: 16,
        marginBottom: 4,
    },
    footerLoader: { paddingVertical: 16 },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 10,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    input: {
        flex: 1, height: 42,
        fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    list: { padding: 16, paddingTop: 4 },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
        gap: 6,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    ref: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    cardMid: { flexDirection: 'row', gap: 12 },
    date: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    client: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
    modeText: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    total: { fontFamily: 'Outfit_700Bold', fontSize: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 50, gap: 12 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 15, color: Colors.gray[400] },
});
