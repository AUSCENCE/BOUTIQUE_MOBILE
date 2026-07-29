import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/Colors';
import saleService from '@/services/saleService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type StatutFilter = 'tous' | 'en_attente' | 'validee' | 'livree' | 'annulee';

const FILTERS: { label: string; value: StatutFilter }[] = [
    { label: 'Toutes', value: 'tous' },
    { label: 'En attente', value: 'en_attente' },
    { label: 'Validées', value: 'validee' },
    { label: 'Livrées', value: 'livree' },
];

function statutBadge(statut: string) {
    switch (statut) {
        case 'en_attente': return <Badge label="En attente" variant="warning" />;
        case 'validee': case 'validée': return <Badge label="Validée" variant="info" />;
        case 'livree': case 'livrée': return <Badge label="Livrée" variant="success" />;
        case 'annulee': case 'annulée': return <Badge label="Annulée" variant="error" />;
        default: return <Badge label={statut} variant="default" />;
    }
}

function formatDate(dateStr: string) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('fr-FR', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    });
}

export default function CommandesScreen() {
    const [filter, setFilter] = useState<StatutFilter>('tous');
    const queryClient = useQueryClient();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const { data, isLoading, refetch, isRefetching } = useQuery({
        queryKey: ['commandes'],
        queryFn: () => saleService.listOnlineByEntreprise().then((r: any) => r.datas?.data ?? r.datas ?? r.data ?? r),
        retry: 1,
    });

    const commandes: any[] = data ?? [];
    const filtered = filter === 'tous'
        ? commandes
        : commandes.filter((c) => c.statut === filter || c.statut === filter + 'e' || c.statut === filter + 'é');

    const handleValider = (commande: any) => {
        Alert.alert(
            'Valider la commande',
            `Confirmer la validation de ${commande.reference} ? Le stock sera décompté.`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Valider',
                    onPress: async () => {
                        try {
                            await saleService.valider(commande.id);
                            queryClient.invalidateQueries({ queryKey: ['commandes'] });
                        } catch (e: any) {
                            Alert.alert('Erreur', e.response?.data?.message || 'Impossible de valider la commande.');
                        }
                    },
                },
            ]
        );
    };

    const handleLivrer = (commande: any) => {
        Alert.prompt
            ? Alert.prompt(
                'Livraison',
                `Nom du réceptionnaire pour ${commande.reference} :`,
                async (nom: string) => {
                    if (!nom?.trim()) return;
                    try {
                        await saleService.livrer(commande.id, nom.trim());
                        queryClient.invalidateQueries({ queryKey: ['commandes'] });
                    } catch {
                        Alert.alert('Erreur', 'Impossible de livrer la commande.');
                    }
                }
            )
            : Alert.alert(
                'Marquer comme livrée',
                `Confirmer la livraison de ${commande.reference} ?`,
                [
                    { text: 'Annuler', style: 'cancel' },
                    {
                        text: 'Confirmer',
                        onPress: async () => {
                            try {
                                await saleService.livrer(commande.id, 'Client');
                                queryClient.invalidateQueries({ queryKey: ['commandes'] });
                            } catch {
                                Alert.alert('Erreur', 'Impossible de livrer la commande.');
                            }
                        },
                    },
                ]
            );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Filter Tabs */}
            <View style={styles.filters}>
                {FILTERS.map((f) => (
                    <TouchableOpacity
                        key={f.value}
                        style={[styles.filterBtn, filter === f.value && { backgroundColor: theme.brand[500] }]}
                        onPress={() => setFilter(f.value)}
                    >
                        <Text style={[styles.filterText, filter === f.value && styles.filterTextActive]}>
                            {f.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* QR Scan Button */}
            <TouchableOpacity
                style={[styles.qrScanBtn, { backgroundColor: theme.brand[50], borderColor: theme.brand[200] }]}
                onPress={() => router.push('/modal/scanner')}
            >
                <Ionicons name="qr-code-outline" size={18} color={theme.brand[500]} />
                <Text style={[styles.qrScanText, { color: theme.brand[600] }]}>Scanner le QR d&apos;une commande</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.gray[400]} />
            </TouchableOpacity>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id.toString()}
                    refreshControl={
                        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.brand[500]} />
                    }
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            <View style={styles.cardTop}>
                                <Text style={styles.ref}>{item.reference}</Text>
                                {statutBadge(item.statut)}
                            </View>
                            {item.client && (
                                <View style={styles.row}>
                                    <Ionicons name="person-outline" size={14} color={Colors.gray[500]} />
                                    <Text style={styles.client}>{item.client?.nom ?? item.client}</Text>
                                </View>
                            )}
                            <Text style={styles.date}>{formatDate(item.date_commande || item.date)}</Text>
                            <View style={styles.cardBottom}>
                                <Text style={[styles.total, { color: theme.brand[500] }]}>{toNumber(item.montant_total ?? item.total).toLocaleString('fr-FR')} {currency}</Text>
                                {item.statut === 'en_attente' && (
                                    <TouchableOpacity
                                        style={[styles.deliverBtn, styles.validateBtn]}
                                        onPress={() => handleValider(item)}
                                    >
                                        <Ionicons name="checkmark-done-outline" size={16} color="#fff" />
                                        <Text style={styles.deliverText}>Valider</Text>
                                    </TouchableOpacity>
                                )}
                                {(item.statut === 'validee' || item.statut === 'validée') && (
                                    <TouchableOpacity
                                        style={styles.deliverBtn}
                                        onPress={() => handleLivrer(item)}
                                    >
                                        <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                                        <Text style={styles.deliverText}>Livrer</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="list-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucune commande en ligne</Text>
                        </View>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    filters: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: Colors.gray[100],
        gap: 6,
    },
    filterBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: Colors.gray[100],
    },
    filterText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: Colors.gray[600] },
    filterTextActive: { color: '#fff' },
    qrScanBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginHorizontal: 16,
        marginTop: 12,
        marginBottom: 4,
        borderWidth: 1,
        borderRadius: 10,
        padding: 12,
    },
    qrScanText: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 14 },
    list: { padding: 16, paddingTop: 8 },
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
        gap: 5,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    ref: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    client: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[600] },
    date: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[400] },
    cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
    total: { fontFamily: 'Outfit_700Bold', fontSize: 16 },
    deliverBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: Colors.success[500],
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 8,
    },
    deliverText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: '#fff' },
    validateBtn: { backgroundColor: '#026aa2' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 15, color: Colors.gray[400] },
});
