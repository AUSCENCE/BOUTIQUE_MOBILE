import authService from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SelectEntrepriseModal() {
    const [entreprises, setEntreprises] = useState<any[]>([]);
    const [invitations, setInvitations] = useState<any[]>([]);
    const [invitationActionId, setInvitationActionId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const { setContext, currentEntrepriseId } = useAuthStore();
    const { setTheme } = useThemeStore();
    const theme = useAppTheme();
    const queryClient = useQueryClient();

    const loadAll = useCallback(async () => {
        try {
            const [entList, invList] = await Promise.all([
                authService.getMyEntreprises(),
                authService.getMyInvitations(),
            ]);
            setEntreprises(Array.isArray(entList) ? entList : []);
            setInvitations(Array.isArray(invList) ? invList : []);
        } catch (err: any) {
            console.error('Failed to load entreprises/invitations', err.response?.data || err.message);
            Alert.alert('Erreur', 'Impossible de charger les entreprises');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const handleSelect = async (ent: any) => {
        setLoading(true);
        try {
            const result = await authService.selectEntreprise(ent.id);

            // Apply enterprise theme + KKiaPay key
            let settingsObj = result.entreprise?.settings;
            if (typeof settingsObj === 'string') {
                try { settingsObj = JSON.parse(settingsObj); } catch { }
            }

            setContext(result.token, ent.id, ent.nom, result.role, settingsObj?.kkiapay_public_key);

            if (settingsObj?.primary_color) {
                setTheme(settingsObj.primary_color, settingsObj.currency || 'XOF');
            }

            // Invalidate cache to reload data for new enterprise
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['ventes'] });
            queryClient.invalidateQueries({ queryKey: ['commandes'] });

            Alert.alert("Succès", `Entreprise "${ent.nom}" sélectionnée !`, [
                { text: "OK", onPress: () => router.back() }
            ]);
        } catch (e: any) {
            console.error('Erreur selection entreprise', e.response?.data || e.message);
            Alert.alert("Erreur", "La sélection de l'entreprise a échoué.");
            setLoading(false);
        }
    };

    const handleAccept = async (invitation: any) => {
        setInvitationActionId(invitation.id);
        try {
            await authService.acceptInvitation(invitation.id);
            await loadAll();
            Alert.alert('Invitation acceptée', `Vous avez rejoint "${invitation.nom}".`);
        } catch (e: any) {
            Alert.alert('Erreur', "Impossible d'accepter cette invitation.");
        } finally {
            setInvitationActionId(null);
        }
    };

    const handleDecline = (invitation: any) => {
        Alert.alert(
            'Refuser l\'invitation',
            `Refuser l'invitation de "${invitation.nom}" ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Refuser',
                    style: 'destructive',
                    onPress: async () => {
                        setInvitationActionId(invitation.id);
                        try {
                            await authService.declineInvitation(invitation.id);
                            setInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
                        } catch (e: any) {
                            Alert.alert('Erreur', "Impossible de refuser cette invitation.");
                        } finally {
                            setInvitationActionId(null);
                        }
                    },
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom', 'top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="close" size={28} color="#333" />
                </TouchableOpacity>
                <Text style={styles.title}>Changer d'entreprise</Text>
                <View style={styles.iconBtn} />
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={theme.brand[500]} /></View>
            ) : (
                <FlatList
                    data={entreprises}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={{ padding: 20 }}
                    ListHeaderComponent={
                        invitations.length > 0 ? (
                            <View style={styles.invitationsSection}>
                                <Text style={styles.sectionLabel}>Invitations en attente</Text>
                                {invitations.map((inv) => (
                                    <View key={inv.id} style={styles.invitationCard}>
                                        <View style={styles.invitationIcon}>
                                            <Ionicons name="mail-unread-outline" size={22} color={theme.brand[600]} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.invitationName}>{inv.nom}</Text>
                                            {inv.pivot?.role && (
                                                <Text style={styles.invitationRole}>Rôle proposé : {inv.pivot.role}</Text>
                                            )}
                                        </View>
                                        {invitationActionId === inv.id ? (
                                            <ActivityIndicator size="small" color={theme.brand[500]} />
                                        ) : (
                                            <View style={styles.invitationActions}>
                                                <TouchableOpacity
                                                    style={[styles.invitationBtn, { backgroundColor: theme.brand[500] }]}
                                                    onPress={() => handleAccept(inv)}
                                                >
                                                    <Ionicons name="checkmark" size={18} color="#fff" />
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[styles.invitationBtn, styles.invitationBtnDecline]}
                                                    onPress={() => handleDecline(inv)}
                                                >
                                                    <Ionicons name="close" size={18} color="#b42318" />
                                                </TouchableOpacity>
                                            </View>
                                        )}
                                    </View>
                                ))}
                                <Text style={styles.sectionLabel}>Mes entreprises</Text>
                            </View>
                        ) : null
                    }
                    renderItem={({ item }) => {
                        const isCurrent = currentEntrepriseId === item.id;
                        return (
                            <TouchableOpacity
                                style={[
                                    styles.card,
                                    isCurrent && { borderColor: theme.brand[500], borderWidth: 2, backgroundColor: theme.brand[50] }
                                ]}
                                onPress={() => handleSelect(item)}
                            >
                                <View style={styles.icon}>
                                    <Ionicons name="business" size={24} color={isCurrent ? theme.brand[600] : '#666'} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.text, isCurrent && { color: theme.brand[700], fontFamily: 'Outfit_700Bold' }]}>{item.nom}</Text>
                                    {isCurrent && <Text style={{ fontSize: 12, color: theme.brand[600], fontFamily: 'Outfit_500Medium' }}>Actuellement sélectionnée</Text>}
                                </View>
                                {isCurrent && (
                                    <Ionicons name="checkmark-circle" size={24} color={theme.brand[500]} />
                                )}
                            </TouchableOpacity>
                        );
                    }}
                    ListEmptyComponent={() => (
                        <View style={styles.center}>
                            <Text style={{ fontFamily: 'Outfit_400Regular', color: '#888' }}>Aucune entreprise disponible</Text>
                        </View>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 10,
        paddingTop: 10,
    },
    iconBtn: { padding: 4, width: 40 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, color: '#333' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 50 },
    invitationsSection: { marginBottom: 8 },
    sectionLabel: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 12,
        color: '#667085',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 10,
    },
    invitationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 14,
        borderRadius: 14,
        marginBottom: 12,
        gap: 12,
        borderWidth: 1,
        borderColor: '#fde3cf',
    },
    invitationIcon: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: '#fef3e6',
        alignItems: 'center', justifyContent: 'center',
    },
    invitationName: { fontFamily: 'Outfit_600SemiBold', fontSize: 15, color: '#333' },
    invitationRole: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: '#888', marginTop: 2, textTransform: 'capitalize' },
    invitationActions: { flexDirection: 'row', gap: 8 },
    invitationBtn: {
        width: 34, height: 34, borderRadius: 17,
        alignItems: 'center', justifyContent: 'center',
    },
    invitationBtnDecline: { backgroundColor: '#fee4e2' },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 18,
        borderRadius: 14,
        marginBottom: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowOffset: { width: 0, height: 2 },
        borderWidth: 2,
        borderColor: 'transparent',
    },
    icon: { marginRight: 15, backgroundColor: '#f0f0f0', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    text: { fontFamily: 'Outfit_500Medium', fontSize: 16, color: '#444' },
});
