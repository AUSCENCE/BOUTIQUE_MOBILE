import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import saleService from '@/services/saleService';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Reduction } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Mock reductions for dev
const MOCK_REDUCTIONS: Reduction[] = [
    { id: 1, nom: 'Fidélité 10%', type: 'pourcentage', valeur: 10, actif: true },
    { id: 2, nom: 'Promo Spéciale 20%', type: 'pourcentage', valeur: 20, actif: true },
    { id: 3, nom: 'Remise 5000 FCFA', type: 'montant', valeur: 5000, actif: true },
];

export default function ReductionModal() {
    const { reduction, setReductionManuelle, reductionManuelle, applyReduction, getSubtotal } = useCartStore();
    const [pctManuel, setPctManuel] = useState(reductionManuelle.toString());
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);

    const { data } = useQuery({
        queryKey: ['reductions'],
        queryFn: () => saleService.listReductions().then((r: any) => r.datas?.data ?? r.datas ?? r.data ?? r),
        retry: 1,
    });

    const reductions: Reduction[] = data ?? MOCK_REDUCTIONS;

    const handleApplyManuel = () => {
        const pct = parseFloat(pctManuel);
        if (!isNaN(pct) && pct >= 0 && pct <= 100) {
            setReductionManuelle(pct);
            router.back();
        }
    };

    const handleSelectReduction = (r: Reduction) => {
        applyReduction(r);
        router.back();
    };

    const handleRemoveAll = () => {
        applyReduction(null);
        setReductionManuelle(0);
        setPctManuel('0');
        router.back();
    };

    const subtotal = getSubtotal();

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                {/* Subtotal info */}
                <View style={styles.infoCard}>
                    <Ionicons name="pricetag-outline" size={20} color={Colors.warning[600]} />
                    <Text style={styles.infoText}>
                        Sous-total : <Text style={styles.infoBold}>{subtotal.toLocaleString('fr-FR')} {currency}</Text>
                    </Text>
                </View>

                {/* Manual Discount */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Réduction manuelle (%)</Text>
                    <View style={styles.manualRow}>
                        <TextInput
                            style={styles.pctInput}
                            keyboardType="numeric"
                            value={pctManuel}
                            onChangeText={setPctManuel}
                            placeholder="0"
                            placeholderTextColor={Colors.gray[400]}
                        />
                        <Text style={styles.pctSymbol}>%</Text>
                        <Button
                            title="Appliquer"
                            onPress={handleApplyManuel}
                            size="sm"
                            style={{ flex: 1 }}
                        />
                    </View>
                    {parseFloat(pctManuel) > 0 && (
                        <Text style={styles.preview}>
                            Montant de la remise : -{((subtotal * parseFloat(pctManuel)) / 100).toLocaleString('fr-FR')} {currency}
                        </Text>
                    )}
                </View>

                {/* Preset Reductions */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Réductions prédéfinies</Text>
                    {reductions.map((r) => (
                        <TouchableOpacity
                            key={r.id}
                            style={[
                                styles.reductionCard,
                                reduction?.id === r.id && { borderColor: theme.brand[500], backgroundColor: theme.brand[50] },
                            ]}
                            onPress={() => handleSelectReduction(r)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.reductionInfo}>
                                <Text style={styles.reductionName}>{r.nom}</Text>
                                <Text style={[styles.reductionValeur, { color: theme.brand[500] }]}>
                                    {r.type === 'pourcentage'
                                        ? `-${toNumber(r.valeur)}%`
                                        : `-${toNumber(r.valeur).toLocaleString('fr-FR')} ${currency}`}
                                </Text>
                            </View>
                            {reduction?.id === r.id && (
                                <Ionicons name="checkmark-circle" size={22} color={theme.brand[500]} />
                            )}
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Remove */}
                <Button
                    title="Supprimer toutes les réductions"
                    variant="outline"
                    onPress={handleRemoveAll}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    scroll: { padding: 16, gap: 16 },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: Colors.warning[50],
        borderRadius: 10,
        padding: 12,
    },
    infoText: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.warning[600] },
    infoBold: { fontFamily: 'Outfit_700Bold' },
    section: { gap: 10 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[700] },
    manualRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pctInput: {
        width: 60,
        height: 46,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        backgroundColor: '#fff',
        textAlign: 'center',
        fontFamily: 'Outfit_700Bold',
        fontSize: 16,
        color: Colors.gray[800],
    },
    pctSymbol: { fontFamily: 'Outfit_700Bold', fontSize: 20, color: Colors.gray[500] },
    preview: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.success[600] },
    reductionCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: Colors.gray[200],
    },
    reductionInfo: { flex: 1 },
    reductionName: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[800] },
    reductionValeur: { fontFamily: 'Outfit_700Bold', fontSize: 16, marginTop: 2 },
});
