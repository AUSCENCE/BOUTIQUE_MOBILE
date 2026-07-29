import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import depenseService from '@/services/depenseService';
import { useAppTheme } from '@/store/themeStore';
import { CategorieDepense } from '@/types';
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
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function todayIso() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function DepenseFormModal() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const isEdit = !!id;
    const theme = useAppTheme();
    const queryClient = useQueryClient();

    const [libelle, setLibelle] = useState('');
    const [montant, setMontant] = useState('');
    const [dateDepense, setDateDepense] = useState(todayIso());
    const [categorieId, setCategorieId] = useState<number | null>(null);
    const [statut, setStatut] = useState<'paye' | 'en_attente'>('en_attente');
    const [loading, setLoading] = useState(false);
    const [loadingInitial, setLoadingInitial] = useState(isEdit);

    const { data: categoriesData } = useQuery({
        queryKey: ['depenses-categories'],
        queryFn: () => depenseService.listCategories().then((r: any) => r.datas ?? r.data ?? r),
    });
    const categories: CategorieDepense[] = categoriesData ?? [];

    useEffect(() => {
        if (!isEdit) return;
        depenseService.show(parseInt(id!))
            .then((r: any) => {
                const dep = r.datas ?? r.data ?? r;
                setLibelle(dep.libelle ?? '');
                setMontant(dep.montant != null ? String(toNumber(dep.montant)) : '');
                setDateDepense(dep.date_depense ?? todayIso());
                setCategorieId(dep.categorie_id ?? null);
                setStatut(dep.statut ?? 'en_attente');
            })
            .catch(() => Alert.alert('Erreur', 'Impossible de charger cette dépense.'))
            .finally(() => setLoadingInitial(false));
    }, [id, isEdit]);

    const handleSave = async () => {
        if (!libelle.trim() || !montant.trim() || !categorieId) {
            Alert.alert('Champs requis', 'Libellé, montant et catégorie sont obligatoires.');
            return;
        }
        const montantNum = parseFloat(montant.replace(',', '.'));
        if (isNaN(montantNum) || montantNum < 0) {
            Alert.alert('Montant invalide', 'Veuillez saisir un montant valide.');
            return;
        }
        setLoading(true);
        try {
            const payload = {
                libelle: libelle.trim(),
                montant: montantNum,
                date_depense: dateDepense,
                categorie_id: categorieId,
                statut,
            };
            if (isEdit) {
                await depenseService.update(parseInt(id!), payload);
            } else {
                await depenseService.create(payload);
            }
            queryClient.invalidateQueries({ queryKey: ['depenses'] });
            queryClient.invalidateQueries({ queryKey: ['depenses-stats'] });
            router.back();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || "L'enregistrement a échoué.");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = () => {
        Alert.alert('Supprimer la dépense', 'Cette action est irréversible.', [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await depenseService.destroy(parseInt(id!));
                        queryClient.invalidateQueries({ queryKey: ['depenses'] });
                        queryClient.invalidateQueries({ queryKey: ['depenses-stats'] });
                        router.back();
                    } catch (e: any) {
                        Alert.alert('Erreur', e.response?.data?.message || 'Suppression impossible.');
                    }
                },
            },
        ]);
    };

    if (loadingInitial) {
        return (
            <SafeAreaView style={styles.container} edges={['bottom']}>
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.field}>
                    <Text style={styles.label}>Libellé *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ex: Achat de fournitures"
                        placeholderTextColor={Colors.gray[400]}
                        value={libelle}
                        onChangeText={setLibelle}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Montant *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="0"
                        placeholderTextColor={Colors.gray[400]}
                        value={montant}
                        onChangeText={setMontant}
                        keyboardType="numeric"
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Date (AAAA-MM-JJ)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={todayIso()}
                        placeholderTextColor={Colors.gray[400]}
                        value={dateDepense}
                        onChangeText={setDateDepense}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Catégorie *</Text>
                    <View style={styles.chipsRow}>
                        {categories.map((cat) => (
                            <TouchableOpacity
                                key={cat.id}
                                style={[
                                    styles.chip,
                                    categorieId === cat.id && { backgroundColor: theme.brand[500], borderColor: theme.brand[500] },
                                ]}
                                onPress={() => setCategorieId(cat.id)}
                            >
                                <Text style={[styles.chipText, categorieId === cat.id && { color: '#fff' }]}>{cat.nom}</Text>
                            </TouchableOpacity>
                        ))}
                        {categories.length === 0 && (
                            <Text style={styles.noCategoryText}>Aucune catégorie — créez-en une depuis l&apos;écran Dépenses.</Text>
                        )}
                    </View>
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Statut</Text>
                    <View style={styles.chipsRow}>
                        <TouchableOpacity
                            style={[styles.chip, statut === 'en_attente' && { backgroundColor: Colors.warning[500], borderColor: Colors.warning[500] }]}
                            onPress={() => setStatut('en_attente')}
                        >
                            <Text style={[styles.chipText, statut === 'en_attente' && { color: '#fff' }]}>En attente</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.chip, statut === 'paye' && { backgroundColor: Colors.success[500], borderColor: Colors.success[500] }]}
                            onPress={() => setStatut('paye')}
                        >
                            <Text style={[styles.chipText, statut === 'paye' && { color: '#fff' }]}>Payée</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <Button
                    title={isEdit ? 'Enregistrer les modifications' : 'Créer la dépense'}
                    onPress={handleSave}
                    loading={loading}
                    size="lg"
                    style={{ marginTop: 8 }}
                />

                {isEdit && (
                    <Button
                        title="Supprimer la dépense"
                        variant="danger"
                        leftIcon={<Ionicons name="trash-outline" size={16} color="#fff" />}
                        onPress={handleDelete}
                    />
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: 16, gap: 16 },
    field: { gap: 6 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    input: {
        backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: Colors.gray[200],
        paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        borderWidth: 1.5, borderColor: Colors.gray[200], borderRadius: 20,
        paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#fff',
    },
    chipText: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[700] },
    noCategoryText: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[400] },
});
