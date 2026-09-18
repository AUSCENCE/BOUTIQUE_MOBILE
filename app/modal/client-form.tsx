import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import clientService from '@/services/clientService';
import typeClientService from '@/services/typeClientService';
import { useAppTheme } from '@/store/themeStore';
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

export default function ClientFormModal() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const isEdit = !!id;
    const theme = useAppTheme();
    const queryClient = useQueryClient();

    const [nom, setNom] = useState('');
    const [telephone, setTelephone] = useState('');
    const [email, setEmail] = useState('');
    const [adresse, setAdresse] = useState('');
    const [typeClientId, setTypeClientId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingInitial, setLoadingInitial] = useState(isEdit);

    // Le type de client pilote la grille tarifaire appliquée par le backend :
    // sans lui, le client est facturé au prix de base quoi qu'il arrive.
    const { data: typesClient } = useQuery({
        queryKey: ['type_clients'],
        queryFn: () => typeClientService.list(),
        retry: false,
        staleTime: 5 * 60_000,
    });

    useEffect(() => {
        if (!isEdit) return;
        clientService.show(id!)
            .then((client) => {
                setNom(client.nom ?? '');
                setTelephone(client.telephone ?? '');
                setEmail(client.email ?? '');
                setAdresse(client.adresse ?? '');
                setTypeClientId(client.type_client_id ?? null);
            })
            .catch((e: any) => Alert.alert('Erreur', e.message || 'Impossible de charger ce client.'))
            .finally(() => setLoadingInitial(false));
    }, [id, isEdit]);

    const handleSave = async () => {
        if (!telephone.trim()) {
            Alert.alert('Champ requis', 'Le téléphone est obligatoire.');
            return;
        }
        setLoading(true);
        try {
            const payload = {
                nom: nom.trim() || undefined,
                telephone: telephone.trim(),
                email: email.trim() || undefined,
                adresse: adresse.trim() || undefined,
                type_client_id: typeClientId,
            };
            if (isEdit) {
                await clientService.update(id!, payload);
                queryClient.invalidateQueries({ queryKey: ['client', id] });
            } else {
                await clientService.create(payload);
            }
            queryClient.invalidateQueries({ queryKey: ['clients'] });
            router.back();
        } catch (e: any) {
            // `unwrap()` remonte ici le message métier du backend (téléphone déjà
            // utilisé, par exemple). L'écran reste ouvert : la saisie n'est pas perdue.
            Alert.alert('Enregistrement impossible', e.message || "L'enregistrement a échoué.");
        } finally {
            setLoading(false);
        }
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
                    <Text style={styles.label}>Nom</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Nom du client"
                        placeholderTextColor={Colors.gray[400]}
                        value={nom}
                        onChangeText={setNom}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Téléphone *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ex: 90000000"
                        placeholderTextColor={Colors.gray[400]}
                        value={telephone}
                        onChangeText={setTelephone}
                        keyboardType="phone-pad"
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="email@exemple.com"
                        placeholderTextColor={Colors.gray[400]}
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Adresse</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Adresse"
                        placeholderTextColor={Colors.gray[400]}
                        value={adresse}
                        onChangeText={setAdresse}
                    />
                </View>

                {(typesClient ?? []).length > 0 && (
                    <View style={styles.field}>
                        <Text style={styles.label}>Type de client</Text>
                        <Text style={styles.hint}>Détermine la grille tarifaire appliquée à ses achats.</Text>
                        <View style={styles.chips}>
                            <TouchableOpacity
                                style={[
                                    styles.chip,
                                    typeClientId === null && { borderColor: theme.brand[500], backgroundColor: theme.brand[50] },
                                ]}
                                onPress={() => setTypeClientId(null)}
                            >
                                <Text
                                    style={[
                                        styles.chipText,
                                        typeClientId === null && { color: theme.brand[600] },
                                    ]}
                                >
                                    Aucun
                                </Text>
                            </TouchableOpacity>
                            {(typesClient ?? []).map((t) => {
                                const actif = typeClientId === t.id;
                                return (
                                    <TouchableOpacity
                                        key={t.id}
                                        style={[
                                            styles.chip,
                                            actif && { borderColor: theme.brand[500], backgroundColor: theme.brand[50] },
                                        ]}
                                        onPress={() => setTypeClientId(t.id)}
                                    >
                                        <Text style={[styles.chipText, actif && { color: theme.brand[600] }]}>
                                            {t.nom}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>
                )}

                <Button
                    title={isEdit ? 'Enregistrer les modifications' : 'Créer le client'}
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
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: 16, gap: 16 },
    field: { gap: 6 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    hint: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[400], marginTop: -2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        borderWidth: 1.5,
        borderColor: Colors.gray[200],
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    chipText: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    input: {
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
});
