import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import retourService, { LigneRetourPayload } from '@/services/retourService';
import saleService from '@/services/saleService';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Vente } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Retour d'articles au comptoir.
 *
 * Le backend recalcule l'avoir et vérifie le reste retournable ligne par ligne
 * (RetourCommandeTools::creer) — les quantités saisies ici ne sont qu'une
 * proposition. Un retour créé part en `en_attente` : c'est sa validation qui
 * remet la marchandise en stock.
 */
export default function RetourFormModal() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const theme = useAppTheme();
    const currency = useThemeStore((s) => s.currency);
    const queryClient = useQueryClient();

    const [quantites, setQuantites] = useState<Record<number, number>>({});
    const [motif, setMotif] = useState('');

    const { data, isLoading } = useQuery({
        queryKey: ['vente', id],
        queryFn: () => saleService.show(parseInt(id, 10)).then((r: any) => r.datas ?? r.data ?? r),
        enabled: !!id,
        retry: 1,
    });

    const vente: Vente | null = data ?? null;

    /**
     * `GET /commandes/{id}` n'eager-load pas `retours` (CommandeController::show),
     * donc on ne connaît le déjà-retourné que si la relation est présente. Quand
     * elle ne l'est pas, on propose au plus la quantité vendue et c'est le backend
     * qui tranche : il recalcule le retournable réel et refuse le surplus avec le
     * maximum exact dans son message. Aucun retour invalide ne peut donc passer.
     */
    const retoursConnus = vente?.retours != null;

    const dejaRetourne = useMemo(() => {
        const parLigne: Record<number, number> = {};
        for (const retour of vente?.retours ?? []) {
            for (const l of retour.lignes ?? []) {
                parLigne[l.ligne_commande_id] = (parLigne[l.ligne_commande_id] ?? 0) + l.quantite_retournee;
            }
        }
        return parLigne;
    }, [vente]);

    const lignes = (vente?.lignes ?? []).map((l) => ({
        ...l,
        restant: l.quantite - (dejaRetourne[l.id] ?? 0),
    }));

    const montantAvoir = lignes.reduce(
        (s, l) => s + (quantites[l.id] ?? 0) * toNumber(l.prix_unitaire),
        0
    );
    const payload: LigneRetourPayload[] = lignes
        .filter((l) => (quantites[l.id] ?? 0) > 0)
        .map((l) => ({ ligne_commande_id: l.id, quantite_retournee: quantites[l.id] }));

    const creation = useMutation({
        mutationFn: () => retourService.create(parseInt(id, 10), payload, motif.trim() || undefined),
        onSuccess: (retour) => {
            queryClient.invalidateQueries({ queryKey: ['vente', id] });
            queryClient.invalidateQueries({ queryKey: ['retours'] });
            queryClient.invalidateQueries({ queryKey: ['ventes'] });
            Alert.alert(
                'Retour enregistré',
                `Avoir de ${toNumber(retour.montant_avoir).toLocaleString('fr-FR')} ${currency}. Il doit être validé pour que le stock soit remis à jour.`,
                [{ text: 'OK', onPress: () => router.back() }]
            );
        },
        onError: (e: any) => Alert.alert('Retour refusé', e.message || "Le retour n'a pas pu être enregistré."),
    });

    const ajuster = (ligneId: number, delta: number, max: number) => {
        setQuantites((q) => {
            const suivant = Math.min(max, Math.max(0, (q[ligneId] ?? 0) + delta));
            return { ...q, [ligneId]: suivant };
        });
    };

    if (isLoading || !vente) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.brand[500]} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <View style={styles.header}>
                    <Text style={styles.headerCode}>{vente.code}</Text>
                    <Text style={styles.headerHint}>
                        Sélectionnez les articles rapportés par le client.
                        {retoursConnus ? '' : ' Les retours déjà enregistrés sont vérifiés à l’enregistrement.'}
                    </Text>
                </View>

                {lignes.map((ligne) => {
                    const quantite = quantites[ligne.id] ?? 0;
                    const epuise = ligne.restant <= 0;
                    return (
                        <View key={ligne.id} style={[styles.ligne, epuise && styles.ligneEpuisee]}>
                            <View style={styles.ligneInfo}>
                                <Text style={styles.ligneName}>
                                    {ligne.produit_nom || ligne.reference?.produit?.name || ligne.reference?.reference}
                                    {ligne.taille?.libelle ? ` — ${ligne.taille.libelle}` : ''}
                                </Text>
                                <Text style={styles.ligneMeta}>
                                    {toNumber(ligne.prix_unitaire).toLocaleString('fr-FR')} {currency} •{' '}
                                    {epuise
                                        ? 'déjà entièrement retourné'
                                        : retoursConnus
                                            ? `${ligne.restant} retournable${ligne.restant > 1 ? 's' : ''}`
                                            : `${ligne.quantite} vendu${ligne.quantite > 1 ? 's' : ''}`}
                                </Text>
                            </View>
                            {!epuise && (
                                <View style={styles.stepper}>
                                    <TouchableOpacity
                                        style={styles.stepperBtn}
                                        onPress={() => ajuster(ligne.id, -1, ligne.restant)}
                                        disabled={quantite === 0}
                                    >
                                        <Ionicons
                                            name="remove"
                                            size={16}
                                            color={quantite === 0 ? Colors.gray[300] : Colors.gray[700]}
                                        />
                                    </TouchableOpacity>
                                    <Text style={styles.stepperValue}>{quantite}</Text>
                                    <TouchableOpacity
                                        style={styles.stepperBtn}
                                        onPress={() => ajuster(ligne.id, 1, ligne.restant)}
                                        disabled={quantite >= ligne.restant}
                                    >
                                        <Ionicons
                                            name="add"
                                            size={16}
                                            color={quantite >= ligne.restant ? Colors.gray[300] : Colors.gray[700]}
                                        />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    );
                })}

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Motif (optionnel)</Text>
                    <TextInput
                        style={styles.motifInput}
                        placeholder="Ex : taille incorrecte, article défectueux..."
                        placeholderTextColor={Colors.gray[400]}
                        value={motif}
                        onChangeText={setMotif}
                        multiline
                    />
                </View>

                <View style={[styles.avoirCard, { backgroundColor: theme.brand[50] }]}>
                    <Text style={styles.avoirLabel}>Avoir estimé</Text>
                    <Text style={[styles.avoirValue, { color: theme.brand[600] }]}>
                        {montantAvoir.toLocaleString('fr-FR')} {currency}
                    </Text>
                </View>

                <Button
                    title="Enregistrer le retour"
                    onPress={() => creation.mutate()}
                    disabled={payload.length === 0}
                    loading={creation.isPending}
                    size="lg"
                />
                <Button title="Annuler" variant="secondary" onPress={() => router.back()} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    scroll: { padding: 16, gap: 12 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    header: { gap: 2 },
    headerCode: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: Colors.gray[800] },
    headerHint: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[500] },
    ligne: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
    },
    ligneEpuisee: { opacity: 0.5 },
    ligneInfo: { flex: 1 },
    ligneName: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[800] },
    ligneMeta: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 2 },
    stepper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: Colors.gray[50],
        borderRadius: 8,
        paddingHorizontal: 6,
        paddingVertical: 4,
    },
    stepperBtn: { padding: 4 },
    stepperValue: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 15,
        color: Colors.gray[800],
        minWidth: 18,
        textAlign: 'center',
    },
    section: { gap: 8, marginTop: 4 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[700] },
    motifInput: {
        minHeight: 70,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.gray[200],
        backgroundColor: '#fff',
        padding: 12,
        fontFamily: 'Outfit_400Regular',
        fontSize: 14,
        color: Colors.gray[800],
        textAlignVertical: 'top',
    },
    avoirCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: 12,
        padding: 16,
    },
    avoirLabel: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[700] },
    avoirValue: { fontFamily: 'Outfit_700Bold', fontSize: 20 },
});
