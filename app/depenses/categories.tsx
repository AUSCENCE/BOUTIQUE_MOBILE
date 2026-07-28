import { Colors } from '@/constants/Colors';
import depenseService from '@/services/depenseService';
import { useAppTheme } from '@/store/themeStore';
import { CategorieDepense } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function DepenseCategoriesScreen() {
    const theme = useAppTheme();
    const queryClient = useQueryClient();
    const [nom, setNom] = useState('');
    const [editing, setEditing] = useState<CategorieDepense | null>(null);
    const [saving, setSaving] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ['depenses-categories'],
        queryFn: () => depenseService.listCategories().then((r: any) => r.datas ?? r.data ?? r),
        retry: 1,
    });

    const categories: CategorieDepense[] = data ?? [];

    const resetForm = () => {
        setNom('');
        setEditing(null);
    };

    const handleSave = async () => {
        if (!nom.trim()) return;
        setSaving(true);
        try {
            if (editing) {
                await depenseService.updateCategorie(editing.id, { nom: nom.trim() });
            } else {
                await depenseService.createCategorie(nom.trim());
            }
            queryClient.invalidateQueries({ queryKey: ['depenses-categories'] });
            resetForm();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || "L'enregistrement a échoué.");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (cat: CategorieDepense) => {
        setEditing(cat);
        setNom(cat.nom);
    };

    const handleDelete = (cat: CategorieDepense) => {
        Alert.alert('Supprimer', `Supprimer la catégorie "${cat.nom}" ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await depenseService.destroyCategorie(cat.id);
                        queryClient.invalidateQueries({ queryKey: ['depenses-categories'] });
                        if (editing?.id === cat.id) resetForm();
                    } catch (e: any) {
                        Alert.alert('Erreur', e.response?.data?.message || 'Suppression impossible (catégorie utilisée).');
                    }
                },
            },
        ]);
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <View style={styles.formRow}>
                <TextInput
                    style={styles.input}
                    placeholder={editing ? 'Modifier le nom...' : 'Nouvelle catégorie...'}
                    placeholderTextColor={Colors.gray[400]}
                    value={nom}
                    onChangeText={setNom}
                />
                {editing && (
                    <TouchableOpacity onPress={resetForm} style={styles.cancelBtn}>
                        <Ionicons name="close" size={20} color={Colors.gray[500]} />
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={[styles.saveBtn, { backgroundColor: theme.brand[500] }]}
                    onPress={handleSave}
                    disabled={saving || !nom.trim()}
                >
                    {saving ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name={editing ? 'checkmark' : 'add'} size={20} color="#fff" />}
                </TouchableOpacity>
            </View>

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={categories}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.list}
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            <Ionicons name="pricetag-outline" size={18} color={theme.brand[500]} />
                            <Text style={styles.name}>{item.nom}</Text>
                            <TouchableOpacity onPress={() => handleEdit(item)} style={styles.iconBtn}>
                                <Ionicons name="pencil-outline" size={18} color={Colors.gray[500]} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.iconBtn}>
                                <Ionicons name="trash-outline" size={18} color={Colors.error[500]} />
                            </TouchableOpacity>
                        </View>
                    )}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Text style={styles.emptyText}>Aucune catégorie</Text>
                        </View>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    formRow: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: Colors.gray[100],
    },
    input: {
        flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: Colors.gray[200],
        paddingHorizontal: 14, fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    cancelBtn: { padding: 8 },
    saveBtn: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    list: { padding: 16 },
    card: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    name: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[800] },
    iconBtn: { padding: 4 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[400] },
});
