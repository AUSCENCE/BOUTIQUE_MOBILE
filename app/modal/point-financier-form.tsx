import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import pointFinancierService from '@/services/pointFinancierService';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

function todayIso() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function PointFinancierFormModal() {
    const queryClient = useQueryClient();
    const [dateDebut, setDateDebut] = useState(todayIso());
    const [dateFin, setDateFin] = useState(todayIso());
    const [montantDeclare, setMontantDeclare] = useState('');
    const [observation, setObservation] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!dateDebut.trim() || !dateFin.trim()) {
            Alert.alert('Champs requis', 'La période (début et fin) est obligatoire.');
            return;
        }
        if (dateFin < dateDebut) {
            Alert.alert('Période invalide', 'La date de fin doit être après la date de début.');
            return;
        }
        setLoading(true);
        try {
            const payload: any = {
                date_debut: dateDebut,
                date_fin: dateFin,
                observation: observation.trim() || undefined,
            };
            if (montantDeclare.trim()) {
                const val = parseFloat(montantDeclare.replace(',', '.'));
                if (!isNaN(val)) payload.montant_declare = val;
            }
            await pointFinancierService.create(payload);
            queryClient.invalidateQueries({ queryKey: ['point-financiers'] });
            router.back();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || 'La création a échoué.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.field}>
                    <Text style={styles.label}>Date de début (AAAA-MM-JJ) *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={todayIso()}
                        placeholderTextColor={Colors.gray[400]}
                        value={dateDebut}
                        onChangeText={setDateDebut}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Date de fin (AAAA-MM-JJ) *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={todayIso()}
                        placeholderTextColor={Colors.gray[400]}
                        value={dateFin}
                        onChangeText={setDateFin}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Montant déclaré (optionnel)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="0"
                        placeholderTextColor={Colors.gray[400]}
                        value={montantDeclare}
                        onChangeText={setMontantDeclare}
                        keyboardType="numeric"
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Observation</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Remarque optionnelle..."
                        placeholderTextColor={Colors.gray[400]}
                        value={observation}
                        onChangeText={setObservation}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                <Button
                    title="Créer le point financier"
                    onPress={handleSave}
                    loading={loading}
                    size="lg"
                    style={{ marginTop: 8 }}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    scroll: { padding: 16, gap: 16 },
    field: { gap: 6 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    input: {
        backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: Colors.gray[200],
        paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    textArea: { minHeight: 80, textAlignVertical: 'top' },
});
