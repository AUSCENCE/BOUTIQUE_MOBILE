import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import presenceService from '@/services/presenceService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/store/themeStore';
import { Presence } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MANAGER_ROLES = ['owner', 'admin', 'manageur', 'manager'];

function todayIso() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nowHM() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function statutBadge(statut: Presence['statut']) {
    switch (statut) {
        case 'present': return <Badge label="Présent" variant="success" />;
        case 'retard': return <Badge label="Retard" variant="warning" />;
        case 'absent': return <Badge label="Absent" variant="error" />;
        case 'conge': return <Badge label="Congé" variant="info" />;
        default: return <Badge label={statut} variant="default" />;
    }
}

export default function PresencesScreen() {
    const [view, setView] = useState<'mes' | 'equipe'>('mes');
    const [pointing, setPointing] = useState(false);
    const theme = useAppTheme();
    const currentRole = useAuthStore((s) => s.currentRole);
    const queryClient = useQueryClient();

    const canManage = !!currentRole && MANAGER_ROLES.includes(currentRole.toLowerCase());

    const { data, isLoading, refetch, isRefetching } = useQuery({
        queryKey: ['presences', view],
        queryFn: () =>
            (view === 'mes' ? presenceService.mesPresences() : presenceService.listByEntreprise())
                .then((r: any) => r.datas?.data ?? r.datas ?? r.data ?? r),
        retry: 1,
    });

    const { data: perimetresData } = useQuery({
        queryKey: ['presence-perimetres'],
        queryFn: () => presenceService.getPerimetres(),
        retry: 1,
    });

    const perimetresActifs = useMemo(
        () => (perimetresData?.perimetres ?? []).filter((p) => p.actif),
        [perimetresData]
    );

    const presences: Presence[] = useMemo(() => data ?? [], [data]);

    // Ne fait sens qu'en vue "mes présences" (seule vue scopée à l'utilisateur courant).
    const alreadyPointedToday = useMemo(
        () => presences.some((p) => p.date === todayIso()),
        [presences]
    );

    /** Demande la position GPS courante. Retourne null (+ alerte) si indisponible/refusée. */
    const acquireLocation = async (): Promise<{ latitude: number; longitude: number } | null> => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert(
                'Localisation requise',
                "Cette entreprise exige d'être sur place pour pointer. Autorisez l'accès à la position dans les réglages de l'application."
            );
            return null;
        }
        try {
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        } catch {
            Alert.alert('Erreur GPS', "Impossible d'obtenir votre position. Vérifiez que la localisation est activée.");
            return null;
        }
    };

    const handlePointer = async () => {
        setPointing(true);
        try {
            let coords: { latitude: number; longitude: number } | null = null;
            if (perimetresActifs.length > 0) {
                coords = await acquireLocation();
                if (!coords) { setPointing(false); return; }
            }

            const res: any = await presenceService.pointer({
                heure_arrivee: nowHM(),
                ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
            });
            if (res?.success === false) {
                Alert.alert('Info', res.message || 'Vous avez déjà pointé aujourd\'hui.');
            } else {
                Alert.alert('Pointage enregistré', `Arrivée à ${nowHM()}`);
            }
            queryClient.invalidateQueries({ queryKey: ['presences'] });
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || 'Impossible de pointer.');
        } finally {
            setPointing(false);
        }
    };

    const handleValider = (presence: Presence) => {
        Alert.alert(
            'Valider la présence',
            `${presence.user?.name ?? 'Utilisateur'} — ${presence.date}`,
            [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Présent', onPress: () => doValider(presence.id, 'present') },
                { text: 'Retard', onPress: () => doValider(presence.id, 'retard') },
                { text: 'Absent', onPress: () => doValider(presence.id, 'absent') },
                { text: 'Congé', onPress: () => doValider(presence.id, 'conge') },
            ]
        );
    };

    const doValider = async (id: number, statut: string) => {
        try {
            await presenceService.valider(id, statut);
            queryClient.invalidateQueries({ queryKey: ['presences'] });
        } catch (e: any) {
            Alert.alert('Erreur', e.response?.data?.message || 'Validation impossible.');
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {canManage && (
                <View style={styles.toggleRow}>
                    <TouchableOpacity
                        style={[styles.toggleBtn, view === 'mes' && { backgroundColor: theme.brand[500] }]}
                        onPress={() => setView('mes')}
                    >
                        <Text style={[styles.toggleText, view === 'mes' && styles.toggleTextActive]}>Mes présences</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toggleBtn, view === 'equipe' && { backgroundColor: theme.brand[500] }]}
                        onPress={() => setView('equipe')}
                    >
                        <Text style={[styles.toggleText, view === 'equipe' && styles.toggleTextActive]}>Toute l&apos;équipe</Text>
                    </TouchableOpacity>
                </View>
            )}

            <View style={styles.actionsBar}>
                <Button
                    title={alreadyPointedToday && view === 'mes' ? "Déjà pointé aujourd'hui" : 'Pointer'}
                    leftIcon={<Ionicons name="finger-print-outline" size={18} color="#fff" />}
                    onPress={handlePointer}
                    loading={pointing}
                    disabled={alreadyPointedToday && view === 'mes'}
                    style={{ flex: 1 }}
                />
                {canManage && (
                    <TouchableOpacity
                        style={[styles.configBtn, { borderColor: theme.brand[500] }]}
                        onPress={() => router.push('/presences/config' as any)}
                    >
                        <Ionicons name="settings-outline" size={20} color={theme.brand[500]} />
                    </TouchableOpacity>
                )}
            </View>

            {perimetresActifs.length > 0 && (
                <View style={styles.gpsHint}>
                    <Ionicons name="location-outline" size={14} color={Colors.gray[500]} />
                    <Text style={styles.gpsHintText}>
                        Cette entreprise exige d&apos;être sur place (GPS) pour pointer.
                    </Text>
                </View>
            )}

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                </View>
            ) : (
                <FlatList
                    data={presences}
                    keyExtractor={(item) => item.id.toString()}
                    refreshing={isRefetching}
                    onRefresh={refetch}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.card}
                            activeOpacity={view === 'equipe' && canManage && !item.valide_par ? 0.7 : 1}
                            onPress={() => {
                                if (view === 'equipe' && canManage && !item.valide_par) handleValider(item);
                            }}
                        >
                            <View style={styles.cardTop}>
                                <Text style={styles.userName}>{item.user?.name ?? 'Moi'}</Text>
                                {statutBadge(item.statut)}
                            </View>
                            <Text style={styles.date}>{new Date(item.date).toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: 'short' })}</Text>
                            <View style={styles.timesRow}>
                                <View style={styles.timeItem}>
                                    <Ionicons name="log-in-outline" size={14} color={Colors.gray[500]} />
                                    <Text style={styles.timeText}>{item.heure_arrivee ?? '-'}</Text>
                                </View>
                                <View style={styles.timeItem}>
                                    <Ionicons name="log-out-outline" size={14} color={Colors.gray[500]} />
                                    <Text style={styles.timeText}>{item.heure_depart ?? '-'}</Text>
                                </View>
                                {!!item.heures_supp && (
                                    <View style={styles.timeItem}>
                                        <Ionicons name="time-outline" size={14} color={Colors.warning[600]} />
                                        <Text style={[styles.timeText, { color: Colors.warning[600] }]}>+{item.heures_supp}min</Text>
                                    </View>
                                )}
                            </View>
                            {item.valide_par ? (
                                <Text style={styles.validatedTag}>✓ Validée</Text>
                            ) : (
                                view === 'equipe' && canManage && (
                                    <Text style={styles.tapToValidate}>Toucher pour valider</Text>
                                )
                            )}
                        </TouchableOpacity>
                    )}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Ionicons name="finger-print-outline" size={48} color={Colors.gray[300]} />
                            <Text style={styles.emptyText}>Aucune présence</Text>
                        </View>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    toggleRow: {
        flexDirection: 'row', gap: 8, padding: 12,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: Colors.gray[100],
    },
    toggleBtn: { flex: 1, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.gray[100], alignItems: 'center' },
    toggleText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: Colors.gray[600] },
    toggleTextActive: { color: '#fff' },
    actionsBar: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 8 },
    gpsHint: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 8 },
    gpsHintText: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: Colors.gray[500] },
    configBtn: { width: 46, height: 46, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    list: { padding: 16, paddingTop: 8 },
    card: {
        backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, gap: 6,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    userName: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, color: Colors.gray[800] },
    date: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], textTransform: 'capitalize' },
    timesRow: { flexDirection: 'row', gap: 14, marginTop: 2 },
    timeItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    timeText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: Colors.gray[600] },
    validatedTag: { fontFamily: 'Outfit_500Medium', fontSize: 11, color: Colors.success[600], marginTop: 2 },
    tapToValidate: { fontFamily: 'Outfit_400Regular', fontSize: 11, color: Colors.gray[400], fontStyle: 'italic', marginTop: 2 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontFamily: 'Outfit_400Regular', fontSize: 15, color: Colors.gray[400] },
});
