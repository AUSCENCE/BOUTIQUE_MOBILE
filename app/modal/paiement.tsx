import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import saleService from '@/services/saleService';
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
    const subtotal = getSubtotal();
    const remise = getMontantRemise();
    const total = getTotal();
    const monnaie = getMonnaie();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const handleValider = async () => {
        if (modePaiement === 'especes' && montantRecu < total) {
            Alert.alert('Montant insuffisant', `Le montant reçu (${montantRecu.toLocaleString('fr-FR')} ${currency}) est inférieur au total (${total.toLocaleString('fr-FR')} ${currency})`);
            return;
        }
        setLoading(true);
        try {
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

            // TODO Integration KKiaPay Mobile si nécessaire. Pour l'instant on libère le panier.
            clearCart();
            Alert.alert('Vente réussie', modePaiement === 'especes' ? `Monnaie à rendre : ${monnaie.toLocaleString('fr-FR')} ${currency}` : `Redirection KKiAPay simulée vers le web...`, [
                { text: 'OK', onPress: () => router.replace('/(tabs)/historique') }
            ]);

        } catch (e: any) {
            console.error('Erreur Checkout:', e.response?.data || e.message);
            Alert.alert('Erreur', e.response?.data?.message || 'Erreur lors de la validation.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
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
                        {MODES.map((m) => (
                            <TouchableOpacity
                                key={m.value}
                                style={[styles.modeBtn, modePaiement === m.value && { borderColor: theme.brand[500], backgroundColor: theme.brand[50] }]}
                                onPress={() => setModePaiement(m.value)}
                            >
                                <Text style={styles.modeEmoji}>{m.icon}</Text>
                                <Text style={[styles.modeText, modePaiement === m.value && { color: theme.brand[600] }]}>
                                    {m.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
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
                    title="✅ Valider la vente"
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
    modeEmoji: { fontSize: 22 },
    modeText: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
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
