import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import pointFinancierService from '@/services/pointFinancierService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { PointFinancier } from '@/types';
import { toNumber } from '@/utils/money';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MANAGER_ROLES = ['owner', 'admin', 'manageur', 'manager'];

function statutBadge(statut: PointFinancier['statut']) {
    switch (statut) {
        case 'valide': return <Badge label="Validé" variant="success" />;
        case 'rejete': return <Badge label="Rejeté" variant="error" />;
        default: return <Badge label="En attente" variant="warning" />;
    }
}

function formatDate(d: string) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PointFinancierDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const theme = useAppTheme();
    const currency = useThemeStore(s => s.currency);
    const currentRole = useAuthStore((s) => s.currentRole);
    const queryClient = useQueryClient();
    const canValidate = !!currentRole && MANAGER_ROLES.includes(currentRole.toLowerCase());

    const [montantDeclare, setMontantDeclare] = useState('');
    const [calculating, setCalculating] = useState(false);
    const [saving, setSaving] = useState(false);
    const [validating, setValidating] = useState(false);

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['point-financier', id],
        queryFn: () => pointFinancierService.show(parseInt(id)).then((r: any) => r.datas ?? r.data ?? r),
        retry: 1,
        enabled: !!id,
    });

    const point: PointFinancier | null = data?.point_financier ?? null;
    const ventesCount: number = data?.ventes?.length ?? 0;

    useEffect(() => {
        if (point?.montant_declare != null) setMontantDeclare(String(toNumber(point.montant_declare)));
    }, [point?.montant_declare]);

    const refresh = () => {
        refetch();
        queryClient.invalidateQueries({ queryKey: ['point-financiers'] });
    };

    const handleCalculer = async () => {
        setCalculating(true);
        try {
            await pointFinancierService.calculer(parseInt(id));
            refresh();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || 'Recalcul impossible.');
        } finally {
            setCalculating(false);
        }
    };

    const handleSaveDeclare = async () => {
        const val = parseFloat(montantDeclare.replace(',', '.'));
        if (isNaN(val) || val < 0) {
            Alert.alert('Montant invalide', 'Veuillez saisir un montant valide.');
            return;
        }
        setSaving(true);
        try {
            await pointFinancierService.update(parseInt(id), { montant_declare: val });
            refresh();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || 'Enregistrement impossible.');
        } finally {
            setSaving(false);
        }
    };

    const handleValider = (statut: 'valide' | 'rejete') => {
        Alert.alert(
            statut === 'valide' ? 'Valider ce point' : 'Rejeter ce point',
            `Confirmer ${statut === 'valide' ? 'la validation' : 'le rejet'} de ce point financier ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer',
                    style: statut === 'rejete' ? 'destructive' : 'default',
                    onPress: async () => {
                        setValidating(true);
                        try {
                            await pointFinancierService.valider(parseInt(id), statut);
                            refresh();
                        } catch (e: any) {
                            Alert.alert('Erreur', e.response?.data?.message || 'Action impossible.');
                        } finally {
                            setValidating(false);
                        }
                    },
                },
            ]
        );
    };

    if (isLoading || !point) {
        return (
            <SafeAreaView style={styles.container} edges={['bottom']}>
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            </SafeAreaView>
        );
    }

    const enAttente = point.statut === 'en_attente';

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={[styles.header, { backgroundColor: theme.brand[500] }]}>
                    <Text style={styles.period}>{formatDate(point.date_debut)} → {formatDate(point.date_fin)}</Text>
                    {statutBadge(point.statut)}
                </View>

                <View style={styles.statsRow}>
                    <View style={styles.statCard}>
                        <Text style={styles.statLabel}>Ventes calculées</Text>
                        <Text style={styles.statValue}>{toNumber(point.montant_ventes_calcule).toLocaleString('fr-FR')} {currency}</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={styles.statLabel}>Écart</Text>
                        <Text style={[styles.statValue, { color: toNumber(point.ecart) === 0 ? Colors.success[600] : Colors.error[500] }]}>
                            {toNumber(point.ecart).toLocaleString('fr-FR')} {currency}
                        </Text>
                    </View>
                </View>

                <Text style={styles.ventesInfo}>{ventesCount} vente(s) sur la période</Text>

                <Button
                    title="Recalculer depuis les ventes"
                    variant="secondary"
                    leftIcon={<Ionicons name="refresh-outline" size={16} color={Colors.gray[700]} />}
                    onPress={handleCalculer}
                    loading={calculating}
                    style={{ marginHorizontal: 16, marginTop: 16 }}
                />

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Montant déclaré (caisse comptée)</Text>
                    <TextInput
                        style={[styles.input, !enAttente && styles.inputDisabled]}
                        placeholder="0"
                        placeholderTextColor={Colors.gray[400]}
                        value={montantDeclare}
                        onChangeText={setMontantDeclare}
                        keyboardType="numeric"
                        editable={enAttente}
                    />
                    {enAttente && (
                        <Button title="Enregistrer" onPress={handleSaveDeclare} loading={saving} size="sm" style={{ marginTop: 10 }} />
                    )}
                </View>

                {point.observation && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Observation</Text>
                        <Text style={styles.observation}>{point.observation}</Text>
                    </View>
                )}

                {enAttente && canValidate && (
                    <View style={styles.validateRow}>
                        <Button
                            title="Valider"
                            variant="success"
                            leftIcon={<Ionicons name="checkmark-circle-outline" size={16} color="#fff" />}
                            onPress={() => handleValider('valide')}
                            loading={validating}
                            style={{ flex: 1 }}
                        />
                        <Button
                            title="Rejeter"
                            variant="danger"
                            leftIcon={<Ionicons name="close-circle-outline" size={16} color="#fff" />}
                            onPress={() => handleValider('rejete')}
                            loading={validating}
                            style={{ flex: 1 }}
                        />
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { paddingBottom: 40 },
    header: { padding: 20, alignItems: 'center', gap: 8 },
    period: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: '#fff' },
    statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: -16 },
    statCard: {
        flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center', gap: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
    },
    statLabel: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: Colors.gray[500] },
    statValue: { fontFamily: 'Outfit_700Bold', fontSize: 16, color: Colors.gray[800] },
    ventesInfo: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], textAlign: 'center', marginTop: 10 },
    section: { marginHorizontal: 16, marginTop: 20 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[700], marginBottom: 8 },
    input: {
        backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: Colors.gray[200],
        paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    inputDisabled: { backgroundColor: Colors.gray[100], color: Colors.gray[500] },
    observation: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[600], backgroundColor: '#fff', borderRadius: 10, padding: 12 },
    validateRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 24 },
});
