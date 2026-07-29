import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/Colors';
import saleService from '@/services/saleService';
import ticketService from '@/services/ticketService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Vente } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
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


function modePaiementLabel(mode?: string) {
    switch (mode) {
        case 'especes': return '💵 Espèces';
        case 'kkiapay': return '📱 KKiAPay';
        case 'espece': return '💵 Espèces'; // Support for old records
        default: return mode || '-';
    }
}

function statutBadge(statut: Vente['statut']) {
    switch (statut) {
        case 'payee': return <Badge label="Payée" variant="success" />;
        case 'en_attente': return <Badge label="En attente" variant="warning" />;
        case 'annulee': return <Badge label="Annulée" variant="error" />;
    }
}

export default function VenteDetailModal() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const [loadingTicket, setLoadingTicket] = useState(false);

    const handleVoirTicket = async () => {
        setLoadingTicket(true);
        try {
            await ticketService.openTicket(parseInt(id));
        } catch (e: any) {
            Alert.alert('Erreur', e.message || "Impossible d'ouvrir le ticket.");
        } finally {
            setLoadingTicket(false);
        }
    };

    const { data, isLoading } = useQuery({
        queryKey: ['vente', id],
        queryFn: () => saleService.show(parseInt(id)).then((r: any) => r.datas ?? r.data ?? r),
        retry: 1,
        enabled: !!id,
    });

    const vente: Vente = data ?? null;

    if (isLoading || !vente) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.brand[500]} />
            </View>
        );
    }

    const formatDate = (d: string) =>
        new Date(d).toLocaleDateString('fr-FR', {
            weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                {/* Header */}
                <View style={[styles.headerCard, { backgroundColor: theme.brand[500] }]}>
                    <View style={styles.headerTop}>
                        <Text style={styles.reference}>{vente.reference}</Text>
                        {statutBadge(vente.statut)}
                    </View>
                    <Text style={styles.date}>{formatDate(vente.date_commande || vente.date || '')}</Text>
                    {vente.client && (
                        <View style={styles.clientRow}>
                            <Ionicons name="person-outline" size={14} color="rgba(255,255,255,0.8)" />
                            <Text style={styles.client}>{typeof vente.client === 'string' ? vente.client : vente.client.nom || 'Inconnu'}</Text>
                        </View>
                    )}
                </View>

                {/* Lines */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Articles vendus</Text>
                    {vente.lignes.map((ligne) => (
                        <View key={ligne.id} style={styles.ligne}>
                            <View style={styles.ligneInfo}>
                                <Text style={styles.ligneName}>
                                    {ligne.produit_nom || ligne.reference?.produit?.name || ligne.reference?.reference}
                                    {ligne.taille?.libelle ? ` — ${ligne.taille.libelle}` : ''}
                                </Text>
                                <Text style={styles.ligneDetails}>
                                    {toNumber(ligne.prix_unitaire).toLocaleString('fr-FR')} × {ligne.quantite}
                                </Text>
                            </View>
                            <Text style={[styles.ligneTotal, { color: theme.brand[600] }]}>
                                {toNumber(ligne.sous_total ?? ligne.total).toLocaleString('fr-FR')} {currency}
                            </Text>
                        </View>
                    ))}
                </View>

                {/* Financial Summary */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Détail financier</Text>
                    <View style={styles.summaryRow}>
                        <Text style={styles.label}>Sous-total</Text>
                        <Text style={styles.value}>
                            {(toNumber(vente.montant_total ?? vente.total) + toNumber(vente.remise)).toLocaleString('fr-FR')} {currency}
                        </Text>
                    </View>
                    {toNumber(vente.remise) > 0 && (
                        <View style={styles.summaryRow}>
                            <Text style={[styles.label, { color: Colors.success[600] }]}>Remise</Text>
                            <Text style={[styles.value, { color: Colors.success[600] }]}>
                                -{toNumber(vente.remise).toLocaleString('fr-FR')} {currency}
                            </Text>
                        </View>
                    )}
                    <View style={[styles.summaryRow, styles.totalRow]}>
                        <Text style={styles.totalLabel}>Total payé</Text>
                        <Text style={[styles.totalValue, { color: theme.brand[500] }]}>{toNumber(vente.montant_total ?? vente.total).toLocaleString('fr-FR')} {currency}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.summaryRow}>
                        <Text style={styles.label}>Mode de paiement</Text>
                        <Text style={styles.value}>{modePaiementLabel(vente.mode_paiement)}</Text>
                    </View>
                    {vente.montant_recu != null && (
                        <View style={styles.summaryRow}>
                            <Text style={styles.label}>Montant reçu</Text>
                            <Text style={styles.value}>{toNumber(vente.montant_recu).toLocaleString('fr-FR')} {currency}</Text>
                        </View>
                    )}
                    {toNumber(vente.monnaie) > 0 && (
                        <View style={styles.summaryRow}>
                            <Text style={[styles.label, { color: Colors.warning[600] }]}>Monnaie rendue</Text>
                            <Text style={[styles.value, { color: Colors.warning[600] }]}>
                                {toNumber(vente.monnaie).toLocaleString('fr-FR')} {currency}
                            </Text>
                        </View>
                    )}
                </View>

                <TouchableOpacity
                    style={[styles.ticketBtn, { backgroundColor: theme.brand[500] }]}
                    onPress={handleVoirTicket}
                    disabled={loadingTicket}
                    activeOpacity={0.85}
                >
                    {loadingTicket ? (
                        <ActivityIndicator color="#fff" size="small" />
                    ) : (
                        <>
                            <Ionicons name="receipt-outline" size={18} color="#fff" />
                            <Text style={styles.ticketBtnText}>Voir le ticket</Text>
                        </>
                    )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Text style={styles.closeBtnText}>Fermer</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    scroll: { padding: 16, gap: 14 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    headerCard: {
        borderRadius: 14,
        padding: 18,
        gap: 6,
    },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    reference: { fontFamily: 'Outfit_700Bold', fontSize: 15, color: '#fff' },
    date: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.8)' },
    clientRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    client: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.85)' },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        gap: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 1,
    },
    cardTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[700], marginBottom: 4 },
    ligne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.gray[50] },
    ligneInfo: { flex: 1 },
    ligneName: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[800] },
    ligneDetails: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 1 },
    ligneTotal: { fontFamily: 'Outfit_700Bold', fontSize: 14 },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
    label: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[600] },
    value: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[700] },
    totalRow: { paddingTop: 8 },
    totalLabel: { fontFamily: 'Outfit_700Bold', fontSize: 15, color: Colors.gray[900] },
    totalValue: { fontFamily: 'Outfit_700Bold', fontSize: 18 },
    divider: { height: 1, backgroundColor: Colors.gray[100], marginVertical: 4 },
    ticketBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 10,
    },
    ticketBtnText: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: '#fff' },
    closeBtn: {
        alignItems: 'center',
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: Colors.gray[100],
    },
    closeBtnText: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: Colors.gray[700] },
});
