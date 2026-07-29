import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import clientService from '@/services/clientService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { ClientDetails } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function statutBadge(statut: string) {
    switch (statut) {
        case 'livree': case 'livrée': return <Badge label="Livrée" variant="success" />;
        case 'payee': case 'payée': return <Badge label="Payée" variant="success" />;
        case 'en_attente': return <Badge label="En attente" variant="warning" />;
        case 'validee': case 'validée': return <Badge label="Validée" variant="info" />;
        case 'annulee': case 'annulée': return <Badge label="Annulée" variant="error" />;
        default: return <Badge label={statut} variant="default" />;
    }
}

function formatDate(dateStr: string) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ClientDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['client', id],
        queryFn: () => clientService.showWithDetails(id).then((r: any) => r.datas ?? r.data ?? r),
        retry: 1,
        enabled: !!id,
    });

    const details: ClientDetails | null = data ?? null;

    const handleDelete = () => {
        Alert.alert(
            'Supprimer le client',
            `Supprimer "${details?.client.nom || 'ce client'}" ? Cette action est irréversible.`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await clientService.destroy(id);
                            queryClient.invalidateQueries({ queryKey: ['clients'] });
                            router.back();
                        } catch (e: any) {
                            Alert.alert('Erreur', e.response?.data?.message || 'Impossible de supprimer ce client (il a peut-être des commandes).');
                        }
                    },
                },
            ]
        );
    };

    if (isLoading || !details) {
        return (
            <SafeAreaView style={styles.container} edges={['bottom']}>
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            </SafeAreaView>
        );
    }

    const { client, commandes, total_commandes, total_achats, total_creances } = details;

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={[styles.header, { backgroundColor: theme.brand[500] }]}>
                    <View style={styles.avatar}>
                        <Ionicons name="person" size={32} color="#fff" />
                    </View>
                    <Text style={styles.name}>{client.nom || 'Client sans nom'}</Text>
                    <Text style={styles.phone}>{client.telephone}</Text>
                    {client.email && <Text style={styles.phone}>{client.email}</Text>}
                    {client.adresse && (
                        <View style={styles.addressRow}>
                            <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.85)" />
                            <Text style={styles.phone}>{client.adresse}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.statsRow}>
                    <View style={styles.statCard}>
                        <Text style={styles.statValue}>{total_commandes}</Text>
                        <Text style={styles.statLabel}>Commandes</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={[styles.statValue, { color: theme.brand[500] }]}>{total_achats.toLocaleString('fr-FR')}</Text>
                        <Text style={styles.statLabel}>Total achats ({currency})</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={[styles.statValue, total_creances > 0 && { color: Colors.error[500] }]}>{total_creances.toLocaleString('fr-FR')}</Text>
                        <Text style={styles.statLabel}>Créances ({currency})</Text>
                    </View>
                </View>

                <View style={styles.actionsRow}>
                    <Button
                        title="Éditer"
                        variant="secondary"
                        leftIcon={<Ionicons name="pencil-outline" size={16} color={Colors.gray[700]} />}
                        onPress={() => router.push({ pathname: '/modal/client-form', params: { id: client.id } })}
                        style={{ flex: 1 }}
                    />
                    <Button
                        title="Supprimer"
                        variant="danger"
                        leftIcon={<Ionicons name="trash-outline" size={16} color="#fff" />}
                        onPress={handleDelete}
                        style={{ flex: 1 }}
                    />
                </View>

                <Text style={styles.sectionTitle}>Historique des commandes</Text>
                {commandes.length === 0 ? (
                    <View style={styles.emptyOrders}>
                        <Ionicons name="receipt-outline" size={36} color={Colors.gray[300]} />
                        <Text style={styles.emptyText}>Aucune commande</Text>
                    </View>
                ) : (
                    commandes.map((c) => (
                        <View key={c.id} style={styles.orderCard}>
                            <View style={styles.orderTop}>
                                <Text style={styles.orderCode}>{c.code}</Text>
                                {statutBadge(c.statut)}
                            </View>
                            <Text style={styles.orderDate}>{formatDate(c.created_at)}</Text>
                            <View style={styles.orderBottom}>
                                <Text style={styles.orderTotal}>{toNumber(c.total).toLocaleString('fr-FR')} {currency}</Text>
                                {c.reste_a_payer > 0 && (
                                    <Text style={styles.orderReste}>Reste : {c.reste_a_payer.toLocaleString('fr-FR')} {currency}</Text>
                                )}
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { paddingBottom: 40 },
    header: { alignItems: 'center', padding: 24, gap: 4 },
    avatar: {
        width: 72, height: 72, borderRadius: 36,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 8,
    },
    name: { fontFamily: 'Outfit_700Bold', fontSize: 20, color: '#fff' },
    phone: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.85)' },
    addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: -20 },
    statCard: {
        flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12,
        alignItems: 'center', gap: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
    },
    statValue: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: Colors.gray[800] },
    statLabel: { fontFamily: 'Outfit_400Regular', fontSize: 10, color: Colors.gray[500], textAlign: 'center' },
    actionsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 20 },
    sectionTitle: {
        fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: Colors.gray[700],
        marginTop: 24, marginBottom: 10, marginHorizontal: 16,
    },
    emptyOrders: { alignItems: 'center', gap: 8, paddingVertical: 30 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[400] },
    orderCard: {
        backgroundColor: '#fff', borderRadius: 12, padding: 14,
        marginHorizontal: 16, marginBottom: 10, gap: 5,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    orderCode: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    orderDate: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
    orderTotal: { fontFamily: 'Outfit_700Bold', fontSize: 15, color: Colors.gray[800] },
    orderReste: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: Colors.error[500] },
});
