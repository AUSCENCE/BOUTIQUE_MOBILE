import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/Colors';
import saleService from '@/services/saleService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Vente } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useState } from 'react';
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

// Mock data for dev (emptied since real API is used)
const MOCK_VENTES: Vente[] = [];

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
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const { data, isLoading, refetch, isRefetching } = useQuery({
        queryKey: ['ventes'],
        queryFn: () => saleService.listByEntreprise().then((r: any) => r.datas?.data ?? r.datas ?? r.data ?? r),
        retry: 1,
    });

    const ventes: Vente[] = data ?? MOCK_VENTES;

    const filtered = search.trim()
        ? ventes.filter(
            (v) =>
                v.reference.toLowerCase().includes(search.toLowerCase()) ||
                v.client?.nom?.toLowerCase().includes(search.toLowerCase())
        )
        : ventes;

    const totalJour = ventes
        .filter(
            (v) =>
                v.statut !== 'annulee' && v.statut !== 'annulée' &&
                new Date(v.date_commande).toDateString() === new Date().toDateString()
        )
        .reduce((s, v) => s + (v.montant_total ?? v.total ?? 0), 0);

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

            {/* Search */}
            <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color={Colors.gray[400]} />
                <TextInput
                    style={styles.input}
                    placeholder="Rechercher par référence ou client..."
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
                    data={filtered}
                    keyExtractor={(item) => item.id.toString()}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefetching}
                            onRefresh={refetch}
                            tintColor={theme.brand[500]}
                        />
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
                                <Text style={[styles.total, { color: theme.brand[500] }]}>{(item.montant_total ?? item.total ?? 0).toLocaleString('fr-FR')} {currency}</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="time-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucune vente trouvée</Text>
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
