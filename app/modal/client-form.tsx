import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import clientService from '@/services/clientService';
import { useAppTheme } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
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

export default function ClientFormModal() {
    const { id } = useLocalSearchParams<{ id?: string }>();
    const isEdit = !!id;
    const theme = useAppTheme();
    const queryClient = useQueryClient();

    const [nom, setNom] = useState('');
    const [telephone, setTelephone] = useState('');
    const [email, setEmail] = useState('');
    const [adresse, setAdresse] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingInitial, setLoadingInitial] = useState(isEdit);

    useEffect(() => {
        if (!isEdit) return;
        clientService.show(parseInt(id!))
            .then((r: any) => {
                const client = r.datas ?? r.data ?? r;
                setNom(client.nom ?? '');
                setTelephone(client.telephone ?? '');
                setEmail(client.email ?? '');
                setAdresse(client.adresse ?? '');
            })
            .catch(() => Alert.alert('Erreur', 'Impossible de charger ce client.'))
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
            };
            if (isEdit) {
                await clientService.update(parseInt(id!), payload);
                queryClient.invalidateQueries({ queryKey: ['client', id] });
            } else {
                await clientService.create(payload);
            }
            queryClient.invalidateQueries({ queryKey: ['clients'] });
            router.back();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || "L'enregistrement a échoué.");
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
