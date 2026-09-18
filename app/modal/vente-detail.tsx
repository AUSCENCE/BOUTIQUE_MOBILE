import { Button } from '@/components/ui/Button';
import { StatutBadge } from '@/components/ui/StatutBadge';
import { Colors } from '@/constants/Colors';
import { useCan } from '@/hooks/use-can';
import reductionService, { eligibiliteReduction } from '@/services/reductionService';
import saleService from '@/services/saleService';
import ticketService from '@/services/ticketService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Reduction, Vente } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export default function VenteDetailModal() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const queryClient = useQueryClient();
    const [loadingTicket, setLoadingTicket] = useState(false);
    const userId = useAuthStore((s) => s.user?.id);
    // Même permission que la route `POST /reductions/{id}/valider` (eperm).
    const peutValider = useCan('validate-reductions');
    const peutRetourner = useCan('store-commandes');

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

    const validation = useMutation({
        mutationFn: ({ reductionId, valider }: { reductionId: number; valider: boolean }) =>
            reductionService.validate(reductionId, valider),
        onSuccess: (_res, variables) => {
            queryClient.invalidateQueries({ queryKey: ['vente', id] });
            queryClient.invalidateQueries({ queryKey: ['ventes'] });
            queryClient.invalidateQueries({ queryKey: ['reductions'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            Alert.alert('Réduction', variables.valider ? 'Réduction validée.' : 'Réduction rejetée.');
        },
        onError: (e: any) => Alert.alert('Erreur', e.message || 'Action impossible.'),
    });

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

    const reductions = vente.reductions ?? [];
    // Commande n'a pas de colonne `remise` : la remise réelle est la somme des
    // réductions validées, plus les remises portées par les lignes.
    const remiseAccordee =
        reductions.filter((r) => r.statut === 'validee').reduce((s, r) => s + toNumber(r.montant), 0) +
        (vente.lignes ?? []).reduce((s, l) => s + toNumber(l.remise), 0);
    const montantTotal = toNumber(vente.montant_total ?? vente.total);
    const eligibilite = eligibiliteReduction(vente);

    /**
     * Le backend ne contrôle que la permission `validate-reductions`, pas
     * l'identité du demandeur : on interdit ici l'auto-validation d'une demande.
     */
    const peutTrancher = (r: Reduction) => peutValider && r.demandeur_id !== userId;

    const confirmerValidation = (r: Reduction, valider: boolean) => {
        Alert.alert(
            valider ? 'Valider la réduction' : 'Rejeter la réduction',
            valider
                ? `Accorder ${toNumber(r.montant).toLocaleString('fr-FR')} ${currency} de réduction ? Le total de la vente sera diminué d'autant.`
                : 'Rejeter cette demande de réduction ?',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: valider ? 'Valider' : 'Rejeter',
                    style: valider ? 'default' : 'destructive',
                    onPress: () => validation.mutate({ reductionId: r.id, valider }),
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                {/* Header */}
                <View style={[styles.headerCard, { backgroundColor: theme.brand[500] }]}>
                    <View style={styles.headerTop}>
                        <Text style={styles.reference}>{vente.code}</Text>
                        <StatutBadge statut={vente.statut} />
                    </View>
                    <Text style={styles.date}>{formatDate(vente.date_commande || vente.date || '')}</Text>
                    {vente.client && (
                        <View style={styles.clientRow}>
                            <Ionicons name="person-outline" size={14} color="rgba(255,255,255,0.8)" />
                            <Text style={styles.client}>
                                {typeof vente.client === 'string' ? vente.client : vente.client.nom || 'Inconnu'}
                            </Text>
                        </View>
                    )}
                    {vente.user?.name && (
                        <View style={styles.clientRow}>
                            <Ionicons name="briefcase-outline" size={14} color="rgba(255,255,255,0.8)" />
                            <Text style={styles.client}>Vendu par {vente.user.name}</Text>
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
                    {remiseAccordee > 0 && (
                        <>
                            <View style={styles.summaryRow}>
                                <Text style={styles.label}>Montant avant réduction</Text>
                                <Text style={styles.value}>
                                    {(montantTotal + remiseAccordee).toLocaleString('fr-FR')} {currency}
                                </Text>
                            </View>
                            <View style={styles.summaryRow}>
                                <Text style={[styles.label, { color: Colors.success[600] }]}>Réduction accordée</Text>
                                <Text style={[styles.value, { color: Colors.success[600] }]}>
                                    -{remiseAccordee.toLocaleString('fr-FR')} {currency}
                                </Text>
                            </View>
                        </>
                    )}
                    <View style={[styles.summaryRow, styles.totalRow]}>
                        <Text style={styles.totalLabel}>Total</Text>
                        <Text style={[styles.totalValue, { color: theme.brand[500] }]}>
                            {montantTotal.toLocaleString('fr-FR')} {currency}
                        </Text>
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
                    {toNumber(vente.reste_a_payer) > 0 && (
                        <View style={styles.summaryRow}>
                            <Text style={[styles.label, { color: Colors.error[600] }]}>Reste à payer</Text>
                            <Text style={[styles.value, { color: Colors.error[600] }]}>
                                {toNumber(vente.reste_a_payer).toLocaleString('fr-FR')} {currency}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Réductions */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Réductions</Text>

                    {reductions.length === 0 ? (
                        <Text style={styles.emptyLine}>Aucune demande de réduction sur cette vente.</Text>
                    ) : (
                        reductions.map((r) => (
                            <View key={r.id} style={styles.reductionRow}>
                                <View style={styles.reductionHead}>
                                    <Text style={styles.reductionMontant}>
                                        -{toNumber(r.montant).toLocaleString('fr-FR')} {currency}
                                    </Text>
                                    <StatutBadge statut={r.statut} />
                                </View>
                                <Text style={styles.reductionMeta}>
                                    Demandée par {r.demandeur?.name ?? 'un vendeur'}
                                    {r.validateur?.name ? ` • tranchée par ${r.validateur.name}` : ''}
                                </Text>
                                {r.statut === 'en_attente' && peutTrancher(r) && (
                                    <View style={styles.reductionActions}>
                                        <TouchableOpacity
                                            style={[styles.reductionBtn, { backgroundColor: Colors.success[50] }]}
                                            onPress={() => confirmerValidation(r, true)}
                                            disabled={validation.isPending}
                                        >
                                            <Ionicons name="checkmark" size={16} color={Colors.success[600]} />
                                            <Text style={[styles.reductionBtnText, { color: Colors.success[600] }]}>Valider</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.reductionBtn, { backgroundColor: Colors.error[50] }]}
                                            onPress={() => confirmerValidation(r, false)}
                                            disabled={validation.isPending}
                                        >
                                            <Ionicons name="close" size={16} color={Colors.error[600]} />
                                            <Text style={[styles.reductionBtnText, { color: Colors.error[600] }]}>Rejeter</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                                {r.statut === 'en_attente' && !peutTrancher(r) && (
                                    <Text style={styles.reductionMeta}>
                                        {r.demandeur_id === userId
                                            ? 'En attente de validation par un responsable.'
                                            : "Vous n'avez pas le droit de trancher cette demande."}
                                    </Text>
                                )}
                            </View>
                        ))
                    )}

                    <Button
                        title="Demander une réduction"
                        variant="outline"
                        disabled={!eligibilite.ok}
                        onPress={() =>
                            router.push({
                                // `as any` : les types de routes sont générés par `expo start`,
                                // ils ignorent les écrans ajoutés depuis. Même idiome que le
                                // reste de l'app (`/clients/index as any`, etc.).
                                pathname: '/modal/reduction-request' as any,
                                params: { id: String(vente.id), montant: String(montantTotal), code: vente.code },
                            })
                        }
                        style={styles.demandeBtn}
                    />
                    {/* Les règles du backend sont expliquées ici plutôt qu'après un aller-retour réseau */}
                    {!eligibilite.ok && <Text style={styles.motif}>{eligibilite.motif}</Text>}
                </View>

                {peutRetourner && (
                    <TouchableOpacity
                        style={styles.retourBtn}
                        onPress={() =>
                            router.push({ pathname: '/modal/retour-form' as any, params: { id: String(vente.id) } })
                        }
                        activeOpacity={0.85}
                    >
                        <Ionicons name="arrow-undo-outline" size={18} color={Colors.gray[700]} />
                        <Text style={styles.retourBtnText}>Enregistrer un retour</Text>
                    </TouchableOpacity>
                )}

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
    emptyLine: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[400] },
    reductionRow: {
        borderWidth: 1,
        borderColor: Colors.gray[200],
        borderRadius: 10,
        padding: 10,
        gap: 4,
        marginBottom: 8,
    },
    reductionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    reductionMontant: { fontFamily: 'Outfit_700Bold', fontSize: 15, color: Colors.gray[800] },
    reductionMeta: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
    reductionActions: { flexDirection: 'row', gap: 8, marginTop: 6 },
    reductionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 8,
        borderRadius: 8,
    },
    reductionBtnText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13 },
    demandeBtn: { marginTop: 4 },
    motif: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 6 },
    retourBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: Colors.gray[200],
    },
    retourBtnText: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: Colors.gray[700] },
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
