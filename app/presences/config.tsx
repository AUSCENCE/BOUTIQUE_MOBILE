import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import presenceService from '@/services/presenceService';
import { useAppTheme } from '@/store/themeStore';
import { PresencePerimetre } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Location from 'expo-location';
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

export default function PresenceConfigScreen() {
    const theme = useAppTheme();
    const [heureArrivee, setHeureArrivee] = useState('08:00');
    const [heureDepart, setHeureDepart] = useState('17:00');
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [saving, setSaving] = useState(false);

    const [perimetres, setPerimetres] = useState<PresencePerimetre[]>([]);
    const [rayonTechnique, setRayonTechnique] = useState(20);
    const [nomPerimetre, setNomPerimetre] = useState('');
    const [capturedCoords, setCapturedCoords] = useState<{ latitude: number; longitude: number } | null>(null);
    const [locating, setLocating] = useState(false);
    const [savingPerimetre, setSavingPerimetre] = useState(false);

    const loadPerimetres = () => {
        presenceService.getPerimetres()
            .then((r) => { setPerimetres(r.perimetres); setRayonTechnique(r.rayon_technique); })
            .catch(() => { /* pointage libre par défaut */ });
    };

    useEffect(() => {
        presenceService.getConfig()
            .then((r: any) => {
                const cfg = r.datas ?? r.data ?? r;
                if (cfg?.heure_arrivee) setHeureArrivee(cfg.heure_arrivee);
                if (cfg?.heure_depart) setHeureDepart(cfg.heure_depart);
            })
            .catch(() => { /* garde les valeurs par défaut */ })
            .finally(() => setLoadingInitial(false));
        loadPerimetres();
    }, []);

    const captureCurrentLocation = async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Localisation requise', "Autorisez l'accès à la position pour définir un périmètre depuis votre emplacement actuel.");
            return;
        }
        setLocating(true);
        try {
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            setCapturedCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        } catch {
            Alert.alert('Erreur GPS', "Impossible d'obtenir votre position.");
        } finally {
            setLocating(false);
        }
    };

    const handleAddPerimetre = async () => {
        if (!nomPerimetre.trim() || !capturedCoords) {
            Alert.alert('Champs requis', 'Donnez un nom au périmètre et capturez votre position actuelle.');
            return;
        }
        setSavingPerimetre(true);
        try {
            await presenceService.createPerimetre(nomPerimetre.trim(), capturedCoords.latitude, capturedCoords.longitude);
            setNomPerimetre('');
            setCapturedCoords(null);
            loadPerimetres();
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || "Impossible d'ajouter ce périmètre.");
        } finally {
            setSavingPerimetre(false);
        }
    };

    const toggleActifPerimetre = async (p: PresencePerimetre) => {
        try {
            await presenceService.updatePerimetre(p.id, { actif: !p.actif });
            loadPerimetres();
        } catch {
            Alert.alert('Erreur', 'Mise à jour impossible.');
        }
    };

    const removePerimetre = (p: PresencePerimetre) => {
        Alert.alert('Supprimer le périmètre', `Confirmer la suppression de "${p.nom}" ?`, [
            { text: 'Annuler', style: 'cancel' },
            {
                text: 'Supprimer', style: 'destructive', onPress: async () => {
                    try {
                        await presenceService.deletePerimetre(p.id);
                        loadPerimetres();
                    } catch {
                        Alert.alert('Erreur', 'Suppression impossible.');
                    }
                }
            },
        ]);
    };

    const handleSave = async () => {
        const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!hhmm.test(heureArrivee) || !hhmm.test(heureDepart)) {
            Alert.alert('Format invalide', 'Utilisez le format HH:MM (ex: 08:00).');
            return;
        }
        if (heureDepart <= heureArrivee) {
            Alert.alert('Horaires invalides', "L'heure de départ doit être après l'heure d'arrivée.");
            return;
        }
        setSaving(true);
        try {
            await presenceService.saveConfig(heureArrivee, heureDepart);
            Alert.alert('Enregistré', 'Les horaires officiels ont été mis à jour.', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || "Vous n'êtes pas autorisé à modifier cette configuration.");
        } finally {
            setSaving(false);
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
                <Text style={styles.intro}>
                    Ces horaires servent de référence pour détecter les retards et calculer les heures supplémentaires.
                </Text>

                <View style={styles.field}>
                    <Text style={styles.label}>Heure d&apos;arrivée officielle</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="08:00"
                        placeholderTextColor={Colors.gray[400]}
                        value={heureArrivee}
                        onChangeText={setHeureArrivee}
                        keyboardType="numbers-and-punctuation"
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Heure de départ officielle</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="17:00"
                        placeholderTextColor={Colors.gray[400]}
                        value={heureDepart}
                        onChangeText={setHeureDepart}
                        keyboardType="numbers-and-punctuation"
                    />
                </View>

                <Button
                    title="Enregistrer"
                    onPress={handleSave}
                    loading={saving}
                    size="lg"
                />

                <View style={styles.separator} />

                <Text style={styles.sectionTitle}>Périmètres GPS de pointage</Text>
                <Text style={styles.intro}>
                    Chaque périmètre couvre une zone nominale de 100 m² (rayon ≈ 5,6 m) autour du point capturé.
                    Une tolérance technique de {rayonTechnique} m est appliquée pour absorber l&apos;imprécision GPS
                    des smartphones. Sans périmètre configuré, le pointage reste libre.
                </Text>

                <View style={styles.field}>
                    <Text style={styles.label}>Nom du périmètre</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ex: Boutique Cotonou"
                        placeholderTextColor={Colors.gray[400]}
                        value={nomPerimetre}
                        onChangeText={setNomPerimetre}
                    />
                </View>

                <Button
                    title={capturedCoords ? 'Position capturée ✓' : 'Utiliser ma position actuelle'}
                    onPress={captureCurrentLocation}
                    loading={locating}
                    variant="outline"
                    leftIcon={<Ionicons name="locate-outline" size={18} color={theme.brand[500]} />}
                />

                <Button
                    title="Ajouter ce périmètre"
                    onPress={handleAddPerimetre}
                    loading={savingPerimetre}
                    disabled={!nomPerimetre.trim() || !capturedCoords}
                />

                {perimetres.map((p) => (
                    <View key={p.id} style={styles.perimetreCard}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.perimetreNom}>{p.nom}</Text>
                            <Text style={styles.perimetreCoords}>{p.latitude.toFixed(6)}, {p.longitude.toFixed(6)}</Text>
                        </View>
                        <TouchableOpacity onPress={() => toggleActifPerimetre(p)} style={[styles.statusPill, { backgroundColor: p.actif ? Colors.success[50] : Colors.gray[100] }]}>
                            <Text style={[styles.statusPillText, { color: p.actif ? Colors.success[600] : Colors.gray[500] }]}>
                                {p.actif ? 'Actif' : 'Inactif'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => removePerimetre(p)} style={styles.deleteBtn}>
                            <Ionicons name="trash-outline" size={18} color={Colors.error[600]} />
                        </TouchableOpacity>
                    </View>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: 16, gap: 16 },
    intro: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: Colors.gray[500], lineHeight: 19 },
    field: { gap: 6 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 13, color: Colors.gray[600] },
    input: {
        backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: Colors.gray[200],
        paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[800],
    },
    separator: { height: 1, backgroundColor: Colors.gray[200], marginVertical: 4 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: Colors.gray[800] },
    perimetreCard: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: Colors.gray[200],
        padding: 12,
    },
    perimetreNom: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: Colors.gray[800] },
    perimetreCoords: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: Colors.gray[400] },
    statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
    statusPillText: { fontFamily: 'Outfit_600SemiBold', fontSize: 11 },
    deleteBtn: { padding: 4 },
});
