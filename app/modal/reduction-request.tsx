import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import reductionService from '@/services/reductionService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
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

/** Raccourcis courants en boutique, convertis en montant sur le total de la vente. */
const POURCENTAGES = [5, 10, 15, 20];

/**
 * Demande de réduction sur une vente du jour.
 *
 * Le backend attend un **montant** en devise (`CommandeTools::requestReduction`),
 * pas un pourcentage : les pastilles ci-dessous ne sont qu'une aide à la saisie.
 * La demande part en `en_attente` — le total de la vente ne bouge qu'une fois la
 * réduction validée par un responsable.
 */
export default function ReductionRequestModal() {
    const { id, montant: montantParam, code } = useLocalSearchParams<{
        id: string;
        montant: string;
        code?: string;
    }>();
    const theme = useAppTheme();
    const currency = useThemeStore((s) => s.currency);
    const queryClient = useQueryClient();

    const montantVente = parseFloat(montantParam ?? '0') || 0;
    const [montant, setMontant] = useState('');

    const valeur = parseFloat(montant.replace(',', '.')) || 0;
    const nouveauTotal = Math.max(0, montantVente - valeur);
    const valide = valeur >= 1 && valeur <= montantVente;

    const demande = useMutation({
        mutationFn: () => reductionService.request(parseInt(id, 10), valeur),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['vente', id] });
            queryClient.invalidateQueries({ queryKey: ['ventes'] });
            queryClient.invalidateQueries({ queryKey: ['reductions'] });
            Alert.alert(
                'Demande enregistrée',
                'La réduction est en attente de validation par un responsable. Le total de la vente ne changera qu\'après validation.',
                [{ text: 'OK', onPress: () => router.back() }]
            );
        },
        onError: (e: any) =>
            Alert.alert('Demande refusée', e.message || "La demande n'a pas pu être enregistrée."),
    });

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <View style={styles.infoCard}>
                    <Ionicons name="receipt-outline" size={20} color={Colors.gray[500]} />
                    <View style={styles.infoTexts}>
                        {code ? <Text style={styles.infoCode}>{code}</Text> : null}
                        <Text style={styles.infoText}>
                            Total actuel :{' '}
                            <Text style={styles.infoBold}>
                                {montantVente.toLocaleString('fr-FR')} {currency}
                            </Text>
                        </Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Montant de la réduction ({currency})</Text>
                    <TextInput
                        style={styles.montantInput}
                        keyboardType="numeric"
                        value={montant}
                        onChangeText={setMontant}
                        placeholder="0"
                        placeholderTextColor={Colors.gray[400]}
                        autoFocus
                    />

                    <View style={styles.chips}>
                        {POURCENTAGES.map((pct) => (
                            <TouchableOpacity
                                key={pct}
                                style={[styles.chip, { borderColor: theme.brand[300] }]}
                                onPress={() => setMontant(String(Math.round((montantVente * pct) / 100)))}
                            >
                                <Text style={[styles.chipText, { color: theme.brand[600] }]}>{pct} %</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {valeur > 0 && (
                    <View style={[styles.previewCard, !valide && styles.previewCardError]}>
                        {valide ? (
                            <Text style={styles.previewText}>
                                Nouveau total après validation :{' '}
                                <Text style={styles.previewBold}>
                                    {nouveauTotal.toLocaleString('fr-FR')} {currency}
                                </Text>
                            </Text>
                        ) : (
                            <Text style={styles.previewError}>
                                {valeur < 1
                                    ? 'Le montant doit être d\'au moins 1.'
                                    : 'La réduction ne peut pas dépasser le total de la vente.'}
                            </Text>
                        )}
                    </View>
                )}

                <View style={styles.rappel}>
                    <Ionicons name="information-circle-outline" size={16} color={Colors.gray[500]} />
                    <Text style={styles.rappelText}>
                        La demande part en attente : un responsable doit la valider pour que le
                        montant de la vente soit réellement diminué.
                    </Text>
                </View>

                <Button
                    title="Envoyer la demande"
                    onPress={() => demande.mutate()}
                    disabled={!valide}
                    loading={demande.isPending}
                    size="lg"
                />
                <Button title="Annuler" variant="secondary" onPress={() => router.back()} />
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
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 14,
    },
    infoTexts: { flex: 1 },
    infoCode: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    infoText: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[600] },
    infoBold: { fontFamily: 'Outfit_700Bold', color: Colors.gray[800] },
    section: { gap: 10 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[700] },
    montantInput: {
        height: 56,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        fontFamily: 'Outfit_700Bold',
        fontSize: 22,
        color: Colors.gray[900],
    },
    chips: { flexDirection: 'row', gap: 8 },
    chip: {
        flex: 1,
        borderWidth: 1.5,
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    chipText: { fontFamily: 'Outfit_600SemiBold', fontSize: 14 },
    previewCard: { backgroundColor: Colors.success[50], borderRadius: 10, padding: 12 },
    previewCardError: { backgroundColor: Colors.error[50] },
    previewText: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.success[600] },
    previewBold: { fontFamily: 'Outfit_700Bold' },
    previewError: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.error[600] },
    rappel: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
    rappelText: { flex: 1, fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500] },
});
