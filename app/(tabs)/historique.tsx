import { EmptyState } from '@/components/ui/EmptyState';
import { StatutBadge } from '@/components/ui/StatutBadge';
import { Colors } from '@/constants/Colors';
import dashboardService from '@/services/dashboardService';
import saleService, { toDateParam } from '@/services/saleService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Vente } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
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

type Periode = 'jour' | 'semaine' | 'mois';

const PERIODES: { value: Periode; label: string }[] = [
    { value: 'jour', label: 'Jour' },
    { value: 'semaine', label: 'Semaine' },
    { value: 'mois', label: 'Mois' },
];

const pad = (n: number) => String(n).padStart(2, '0');
const fmtDateTime = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/** Semaine en cours : lundi 00:00:00 → dimanche 23:59:59 (heure locale). */
function bornesSemaine() {
    const now = new Date();
    const jour = now.getDay(); // 0 = dimanche ... 6 = samedi
    const versLundi = jour === 0 ? 6 : jour - 1;

    const lundi = new Date(now);
    lundi.setHours(0, 0, 0, 0);
    lundi.setDate(now.getDate() - versLundi);

    const dimanche = new Date(lundi);
    dimanche.setDate(lundi.getDate() + 6);
    dimanche.setHours(23, 59, 59, 999);

    return { start: fmtDateTime(lundi), end: fmtDateTime(dimanche) };
}

/** Mois en cours : du 1er 00:00:00 au dernier jour 23:59:59 (heure locale). */
function bornesMois() {
    const now = new Date();
    const premier = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const dernier = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start: fmtDateTime(premier), end: fmtDateTime(dernier) };
}

function modePaiementLabel(mode?: string) {
    switch (mode) {
        case 'espece':
        case 'especes': return 'Espèces';
        case 'kkiapay':
        case 'mobile_money': return 'Mobile Money';
        case 'carte': return 'Carte';
        case 'virement': return 'Virement';
        default: return mode || '-';
    }
}

function formatDate(dateStr: string) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const estAnnulee = (v: Vente) => v.statut === 'annulee' || v.statut === 'annulée';

/** Pastille de réduction : la plus « parlante » des demandes portées par la vente. */
function reductionBadge(vente: Vente) {
    const reductions = vente.reductions ?? [];
    if (reductions.length === 0) return null;
    if (reductions.some((r) => r.statut === 'en_attente')) {
        return <ReductionTag label="Réduction en attente" color={Colors.warning[600]} bg={Colors.warning[50]} />;
    }
    if (reductions.some((r) => r.statut === 'validee')) {
        return <ReductionTag label="Réduction accordée" color={Colors.success[600]} bg={Colors.success[50]} />;
    }
    return <ReductionTag label="Réduction rejetée" color={Colors.error[600]} bg={Colors.error[50]} />;
}

function ReductionTag({ label, color, bg }: { label: string; color: string; bg: string }) {
    return (
        <View style={[styles.reductionTag, { backgroundColor: bg }]}>
            <Ionicons name="pricetag-outline" size={11} color={color} />
            <Text style={[styles.reductionTagText, { color }]}>{label}</Text>
        </View>
    );
}

export default function HistoriqueScreen() {
    const [periode, setPeriode] = useState<Periode>('jour');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const aujourdhui = useMemo(() => toDateParam(new Date()), []);
    const bornes = useMemo(
        () => (periode === 'semaine' ? bornesSemaine() : bornesMois()),
        [periode]
    );

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(t);
    }, [search]);

    // KPI du jour calculés par le backend. La route demande la permission
    // `index-dashboard-ecommerce` : un vendeur se prend un 403, d'où le repli
    // silencieux sur le total calculé à partir des ventes chargées.
    const { data: stats } = useQuery({
        queryKey: ['dashboard', 'jour'],
        queryFn: () => dashboardService.today(),
        retry: false,
        staleTime: 60_000,
    });

    const {
        data,
        isLoading,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: ['ventes', periode, periode === 'jour' ? aujourdhui : bornes.start, periode === 'jour' ? debouncedSearch : ''],
        queryFn: ({ pageParam }) =>
            periode === 'jour'
                // Seul l'endpoint « index » gère `date` ET `search` côté serveur.
                ? saleService
                    .listByDay(aujourdhui, pageParam, debouncedSearch || undefined)
                    .then((r: any) => r.datas ?? r.data ?? r)
                : saleService
                    .listByPeriod(bornes.start, bornes.end, pageParam)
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

    const ventesChargees: Vente[] = useMemo(
        () => (data?.pages ?? []).flatMap((page: any) => page?.data ?? []),
        [data]
    );

    // `commandes/period` ignore toute recherche : sur Semaine/Mois le filtre ne
    // peut porter que sur les pages déjà chargées. C'est signalé sous le champ.
    const ventes = useMemo(() => {
        if (periode === 'jour' || !debouncedSearch) return ventesChargees;
        const q = debouncedSearch.toLowerCase();
        return ventesChargees.filter(
            (v) =>
                v.code?.toLowerCase().includes(q) ||
                v.client?.nom?.toLowerCase().includes(q)
        );
    }, [ventesChargees, debouncedSearch, periode]);

    const ventesRetenues = ventes.filter((v) => !estAnnulee(v));
    const totalLocal = ventesRetenues.reduce((s, v) => s + toNumber(v.montant_total ?? v.total), 0);

    // Le CA du jour vient du backend quand il est accessible : il déduit retours
    // et réductions validées, ce qu'une somme de montants de commandes ignore.
    const afficheStats = periode === 'jour' && stats != null;
    const montantAffiche = afficheStats ? toNumber(stats.ca_net) : totalLocal;
    const nbAffiche = afficheStats ? stats.orders_count : ventesRetenues.length;

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Résumé */}
            <View style={[styles.summaryCard, { backgroundColor: theme.brand[500] }]}>
                <View style={styles.summaryLeft}>
                    <Text style={styles.summaryLabel}>
                        {periode === 'jour' ? "Chiffre d'affaires du jour" : `Ventes — ${periode === 'semaine' ? 'semaine' : 'mois'} en cours`}
                    </Text>
                    <Text style={styles.summaryValue}>{montantAffiche.toLocaleString('fr-FR')} {currency}</Text>
                    {afficheStats && toNumber(stats.total_reductions) > 0 && (
                        <Text style={styles.summaryHint}>
                            dont {toNumber(stats.total_reductions).toLocaleString('fr-FR')} {currency} de réductions accordées
                        </Text>
                    )}
                </View>
                <View style={styles.summaryRight}>
                    <Ionicons name="trending-up" size={26} color={Colors.success[400]} />
                    <Text style={styles.salesCount}>{nbAffiche} vente{nbAffiche > 1 ? 's' : ''}</Text>
                </View>
            </View>

            {/* Sélecteur de période */}
            <View style={styles.segment}>
                {PERIODES.map((p) => {
                    const actif = p.value === periode;
                    return (
                        <TouchableOpacity
                            key={p.value}
                            style={[styles.segmentBtn, actif && { backgroundColor: theme.brand[500] }]}
                            onPress={() => setPeriode(p.value)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.segmentText, actif && styles.segmentTextActive]}>{p.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Recherche */}
            <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={Colors.gray[400]} />
                <TextInput
                    style={styles.input}
                    placeholder="Rechercher par n° de vente ou client..."
                    placeholderTextColor={Colors.gray[400]}
                    value={search}
                    onChangeText={setSearch}
                />
            </View>
            {periode !== 'jour' && debouncedSearch.length > 0 && (
                <Text style={styles.searchNote}>
                    Recherche limitée aux ventes déjà chargées sur cette période.
                </Text>
            )}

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
                                {/* `code` est le vrai numéro de vente ; `reference` n'existe pas sur Commande */}
                                <Text style={styles.ref}>{item.code}</Text>
                                <StatutBadge statut={item.statut} />
                            </View>
                            <View style={styles.cardMid}>
                                <Text style={styles.date}>{formatDate(item.date_commande)}</Text>
                                {item.client && (
                                    <Text style={styles.client}>
                                        <Ionicons name="person-outline" size={12} /> {item.client.nom ?? 'Inconnu'}
                                    </Text>
                                )}
                            </View>
                            {reductionBadge(item)}
                            <View style={styles.cardBottom}>
                                <Text style={styles.modeText}>{modePaiementLabel(item.mode_paiement)}</Text>
                                <Text style={[styles.total, { color: theme.brand[500] }]}>
                                    {toNumber(item.montant_total ?? item.total).toLocaleString('fr-FR')} {currency}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <EmptyState
                            icon="time-outline"
                            title={periode === 'jour' ? "Aucune vente aujourd'hui" : 'Aucune vente sur cette période'}
                            hint="Les ventes encaissées à la caisse apparaissent ici, et c'est de là qu'on demande une réduction."
                        />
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
        marginBottom: 10,
        borderRadius: 14,
        padding: 18,
        gap: 12,
    },
    summaryLeft: { flex: 1 },
    summaryLabel: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.85)' },
    summaryValue: { fontFamily: 'Outfit_700Bold', fontSize: 22, color: '#fff', marginTop: 4 },
    summaryHint: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    summaryRight: { alignItems: 'center', gap: 4 },
    salesCount: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: '#fff' },
    segment: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginBottom: 10,
        backgroundColor: Colors.gray[100],
        borderRadius: 10,
        padding: 3,
        gap: 3,
    },
    segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
    segmentText: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    segmentTextActive: { color: '#fff', fontFamily: 'Outfit_600SemiBold' },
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
    searchNote: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 11,
        color: Colors.gray[500],
        marginHorizontal: 18,
        marginBottom: 6,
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
    reductionTag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        borderRadius: 6,
        paddingHorizontal: 7,
        paddingVertical: 3,
    },
    reductionTagText: { fontFamily: 'Outfit_500Medium', fontSize: 11 },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
    modeText: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    total: { fontFamily: 'Outfit_700Bold', fontSize: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 50, gap: 12 },
});
