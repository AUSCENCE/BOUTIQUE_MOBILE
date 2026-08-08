import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import { showSaleSuccess } from '@/services/checkoutSuccess';
import factureService from '@/services/factureService';
import saleService from '@/services/saleService';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ModePaiement = 'especes' | 'kkiapay';

const MODES: { label: string; value: ModePaiement; icon: string }[] = [
    { label: 'Espèces', value: 'especes', icon: '💵' },
    { label: 'KKiAPay', value: 'kkiapay', icon: '📱' },
];

interface SaleResult {
    commandeId: number;
    factureId?: number;
}

export default function PaiementModal() {
    const {
        items,
        getSubtotal,
        getMontantRemise,
        getTotal,
        clientNom,
        setClientNom,
        modePaiement,
        setModePaiement,
        montantRecu,
        setMontantRecu,
        telephone,
        setTelephone,
        getMonnaie,
        clearCart,
    } = useCartStore();

    const [loading, setLoading] = useState(false);
    // Retained across retries once the sale (and its facture) exist, so a
    // payment failure never re-triggers createDirectSale — stock is already
    // deducted at that point and must not be deducted twice.
    const [saleResult, setSaleResult] = useState<SaleResult | null>(null);
    const subtotal = getSubtotal();
    const remise = getMontantRemise();
    const total = getTotal();
    const monnaie = getMonnaie();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const kkiapayPublicKey = useAuthStore(s => s.kkiapayPublicKey);
    const KKIAPAY_CONFIGURED = !!kkiapayPublicKey;

    const handleValider = async () => {
        if (!saleResult && modePaiement === 'especes' && montantRecu < total) {
            Alert.alert('Montant insuffisant', `Le montant reçu (${montantRecu.toLocaleString('fr-FR')} ${currency}) est inférieur au total (${total.toLocaleString('fr-FR')} ${currency})`);
            return;
        }
        if (modePaiement === 'kkiapay' && !KKIAPAY_CONFIGURED) {
            Alert.alert('KKiaPay non configuré', "Ce mode de paiement n'est pas encore activé. Choisissez Espèces ou contactez votre administrateur.");
            return;
        }

        setLoading(true);
        try {
            let commandeId: number;
            if (saleResult?.commandeId) {
                commandeId = saleResult.commandeId;
            } else {
                const payload = {
                    client_nom: clientNom || undefined,
                    mode_paiement: modePaiement,
                    montant_recu: modePaiement === 'especes' ? montantRecu : undefined,
                    lignes: items.map((i) => ({
                        reference_id: i.reference_id,
                        taille_id: i.taille_id ?? null,
                        quantite: i.quantite,
                        prix_unitaire: i.prix_unitaire,
                        remise: 0,
                    })),
                };

                const resp = await saleService.createDirectSale(payload);
                const commandeData = resp.datas || resp.data || resp;
                const commande = commandeData.commande || commandeData;
                commandeId = commande.id;
                setSaleResult({ commandeId });
            }

            let factureId: number;
            if (saleResult?.factureId) {
                factureId = saleResult.factureId;
            } else {
                const facture = await factureService.ensureFacture(commandeId);
                factureId = facture.id;
                setSaleResult({ commandeId, factureId });
            }

            if (modePaiement === 'especes') {
                await factureService.payerEspeces(factureId, total);
                clearCart();
                setSaleResult(null);
                await showSaleSuccess(commandeId, `Monnaie à rendre : ${monnaie.toLocaleString('fr-FR')} ${currency}`);
            } else {
                router.push({
                    pathname: '/modal/kkiapay-checkout',
                    params: {
                        factureId: String(factureId),
                        commandeId: String(commandeId),
                        montant: String(total),
                        telephone: telephone || undefined,
                    },
                });
            }
        } catch (e: any) {
            console.error('Erreur Checkout:', e.response?.data || e.message);
            Alert.alert('Erreur', e.response?.data?.message || e.message || 'Erreur lors de la validation.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                {saleResult && (
                    <View style={[styles.lockedBanner, { backgroundColor: theme.brand[50] }]}>
                        <Ionicons name="information-circle-outline" size={18} color={theme.brand[600]} />
                        <Text style={[styles.lockedBannerText, { color: theme.brand[700] }]}>
                            Vente #{saleResult.commandeId} enregistrée — finalisez le paiement ci-dessous.
                        </Text>
                    </View>
                )}

                {/* Summary */}
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryTitle}>Récapitulatif</Text>
                    {items.slice(0, 3).map((item) => (
                        <View key={item.reference_id} style={styles.itemRow}>
                            <Text style={styles.itemName} numberOfLines={1}>
                                {item.produit_nom} × {item.quantite}
                            </Text>
                            <Text style={styles.itemTotal}>
                                {(item.prix_unitaire * item.quantite).toLocaleString('fr-FR')}
                            </Text>
                        </View>
                    ))}
                    {items.length > 3 && (
                        <Text style={styles.moreItems}>+{items.length - 3} autres articles</Text>
                    )}
                    <View style={styles.divider} />
                    <View style={styles.itemRow}>
                        <Text style={styles.label}>Sous-total</Text>
                        <Text style={styles.value}>{subtotal.toLocaleString('fr-FR')} {currency}</Text>
                    </View>
                    {remise > 0 && (
                        <View style={styles.itemRow}>
                            <Text style={[styles.label, { color: Colors.success[600] }]}>Réduction</Text>
                            <Text style={[styles.value, { color: Colors.success[600] }]}>-{remise.toLocaleString('fr-FR')} {currency}</Text>
                        </View>
                    )}
                    <View style={[styles.itemRow, styles.totalRow]}>
                        <Text style={styles.totalLabel}>Total à payer</Text>
                        <Text style={[styles.totalValue, { color: theme.brand[500] }]}>{total.toLocaleString('fr-FR')} {currency}</Text>
                    </View>
                </View>

                {/* Client */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Client (optionnel)</Text>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Nom du client..."
                        placeholderTextColor={Colors.gray[400]}
                        value={clientNom}
                        onChangeText={setClientNom}
                    />
                </View>

                {/* Mode paiement */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Mode de paiement</Text>
                    <View style={styles.modesGrid}>
                        {MODES.map((m) => {
                            const disabled = m.value === 'kkiapay' && !KKIAPAY_CONFIGURED;
                            return (
                                <TouchableOpacity
                                    key={m.value}
                                    style={[
                                        styles.modeBtn,
                                        modePaiement === m.value && { borderColor: theme.brand[500], backgroundColor: theme.brand[50] },
                                        disabled && styles.modeBtnDisabled,
                                    ]}
                                    onPress={() => setModePaiement(m.value)}
                                >
                                    <Text style={styles.modeEmoji}>{m.icon}</Text>
                                    <Text style={[styles.modeText, modePaiement === m.value && { color: theme.brand[600] }]}>
                                        {m.label}
                                    </Text>
                                    {disabled && <Text style={styles.modeDisabledTag}>Non configuré</Text>}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* Montant reçu (espèces) */}
                {modePaiement === 'especes' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>Montant reçu ({currency})</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder={`Minimum : ${total.toLocaleString('fr-FR')}`}
                            placeholderTextColor={Colors.gray[400]}
                            keyboardType="numeric"
                            value={montantRecu > 0 ? montantRecu.toString() : ''}
                            onChangeText={(t) => setMontantRecu(parseFloat(t) || 0)}
                        />
                        {montantRecu >= total && (
                            <View style={styles.monnaieRow}>
                                <Ionicons name="arrow-undo-outline" size={16} color={Colors.success[600]} />
                                <Text style={styles.monnaieText}>
                                    Monnaie à rendre : <Text style={{ fontFamily: 'Outfit_700Bold' }}>{monnaie.toLocaleString('fr-FR')} {currency}</Text>
                                </Text>
                            </View>
                        )}
                    </View>
                )}

                {/* Téléphone (KKiAPay) */}
                {modePaiement === 'kkiapay' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>Numéro de téléphone du client</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Ex: 01020304"
                            placeholderTextColor={Colors.gray[400]}
                            keyboardType="phone-pad"
                            value={telephone}
                            onChangeText={setTelephone}
                        />
                    </View>
                )}

                <Button
                    title={saleResult ? '🔁 Réessayer le paiement' : '✅ Valider la vente'}
                    onPress={handleValider}
                    loading={loading}
                    size="lg"
                    style={styles.validateBtn}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    scroll: { padding: 16, gap: 16 },
    lockedBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderRadius: 10,
        padding: 12,
    },
    lockedBannerText: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 13 },
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 16,
        gap: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    summaryTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: Colors.gray[700], marginBottom: 4 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itemName: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[600], flex: 1, marginRight: 8 },
    itemTotal: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[700] },
    moreItems: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[400] },
    divider: { height: 1, backgroundColor: Colors.gray[100], marginVertical: 4 },
    label: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[600] },
    value: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[700] },
    totalRow: { marginTop: 4 },
    totalLabel: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: Colors.gray[900] },
    totalValue: { fontFamily: 'Outfit_700Bold', fontSize: 20 },
    section: { gap: 8 },
    sectionLabel: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    textInput: {
        backgroundColor: '#fff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontFamily: 'Outfit_400Regular',
        fontSize: 14,
        color: Colors.gray[800],
    },
    modesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    modeBtn: {
        flex: 1,
        minWidth: '45%',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: '#fff',
        borderWidth: 1.5,
        borderColor: Colors.gray[200],
    },
    modeBtnDisabled: { opacity: 0.55 },
    modeEmoji: { fontSize: 22 },
    modeText: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    modeDisabledTag: { fontFamily: 'Outfit_400Regular', fontSize: 10, color: Colors.gray[400] },
    monnaieRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colors.success[50],
        borderRadius: 8,
        padding: 10,
    },
    monnaieText: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.success[600] },
    validateBtn: { marginTop: 4 },
});
