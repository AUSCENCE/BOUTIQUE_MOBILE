import { Colors } from '@/constants/Colors';
import { BASE_URL } from '@/services/api';
import authService from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SettingRowProps {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value?: string;
    onPress?: () => void;
    color?: string;
}

function SettingRow({ icon, label, value, onPress, color }: SettingRowProps) {
    const theme = useThemeStore((s) => s.colors);
    return (
        <TouchableOpacity
            style={styles.row}
            onPress={onPress}
            activeOpacity={onPress ? 0.7 : 1}
        >
            <View style={[styles.iconWrap, { backgroundColor: color ? `${color}1A` : theme.brand[50] }]}>
                <Ionicons name={icon} size={20} color={color ?? theme.brand[500]} />
            </View>
            <View style={styles.rowContent}>
                <Text style={[styles.rowLabel, color ? { color } : {}]}>{label}</Text>
                {value && <Text style={styles.rowValue}>{value}</Text>}
            </View>
            {onPress && (
                <Ionicons name="chevron-forward" size={16} color={Colors.gray[400]} />
            )}
        </TouchableOpacity>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>{title}</Text>
            <View style={styles.card}>{children}</View>
        </View>
    );
}

export default function ParametresScreen() {
    const { user, logout } = useAuthStore();
    const theme = useThemeStore((s) => s.colors);
    const { currency } = useThemeStore();

    const handleLogout = () => {
        Alert.alert(
            'Déconnexion',
            'Voulez-vous vous déconnecter ?',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Déconnecter',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await authService.logout();
                        } catch {
                            // ignore network errors on logout
                        }
                        await logout();
                        router.replace('/(auth)/login');
                    },
                },
            ]
        );
    };
    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                {/* Profile Card */}
                <View style={[styles.profileCard, { backgroundColor: theme.brand[500] }]}>
                    <View style={styles.avatar}>
                        <Ionicons name="person" size={36} color="#fff" />
                    </View>
                    <View>
                        <Text style={styles.profileName}>{user?.name ?? 'Vendeur'}</Text>
                        <Text style={styles.profileRole}>{user?.email ?? 'Point de Vente Principal'}</Text>
                    </View>
                </View>

                <Section title="Modules">
                    <SettingRow
                        icon="people-outline"
                        label="Clients"
                        onPress={() => router.push('/clients/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="notifications-outline"
                        label="Notifications"
                        onPress={() => router.push('/notifications/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="cube-outline"
                        label="Mon stock attribué"
                        onPress={() => router.push('/attributions/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="wallet-outline"
                        label="Dépenses"
                        onPress={() => router.push('/depenses/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="finger-print-outline"
                        label="Présences"
                        onPress={() => router.push('/presences/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="calculator-outline"
                        label="Point Financier"
                        onPress={() => router.push('/point-financier/index' as any)}
                    />
                </Section>

                <Section title="Configuration">
                    <SettingRow
                        icon="business-outline"
                        label="Changer d'entreprise"
                        onPress={() => router.push('/modal/select-entreprise' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="wifi-outline"
                        label="Adresse serveur API"
                        value={BASE_URL}
                        onPress={() =>
                            Alert.alert(
                                'Serveur API',
                                __DEV__
                                    ? `${BASE_URL}\n\nEn développement, déduite de l'adresse du serveur Expo.`
                                    : `${BASE_URL}\n\nFixée à la compilation de l'application (EXPO_PUBLIC_API_URL).`
                            )
                        }
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="print-outline"
                        label="Imprimante Bluetooth"
                        value="Aucune"
                        onPress={() => Alert.alert('Imprimante', 'Fonctionnalité à venir')}
                    />
                </Section>

                <Section title="Ventes">
                    <SettingRow
                        icon="pricetag-outline"
                        label="Demandes de réduction"
                        onPress={() => router.push('/reductions/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="arrow-undo-outline"
                        label="Retours et avoirs"
                        onPress={() => router.push('/retours/index' as any)}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="cash-outline"
                        label="Devise"
                        value={currency}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="receipt-outline"
                        label="Reçu automatique"
                        value="Désactivé"
                        onPress={() => Alert.alert('Reçu', 'Fonctionnalité à venir')}
                    />
                </Section>

                <Section title="Application">
                    <SettingRow
                        icon="moon-outline"
                        label="Thème"
                        value="Clair"
                        onPress={() => Alert.alert('Thème', 'Mode sombre à venir')}
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="language-outline"
                        label="Langue"
                        value="Français"
                    />
                    <View style={styles.divider} />
                    <SettingRow
                        icon="information-circle-outline"
                        label="Version"
                        value="1.0.0"
                    />
                </Section>

                <Section title="Compte">
                    <SettingRow
                        icon="log-out-outline"
                        label="Déconnexion"
                        color={Colors.error[500]}
                        onPress={handleLogout}
                    />
                </Section>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.gray[50] },
    scroll: { padding: 16, paddingBottom: 30, gap: 4 },
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
    },
    avatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileName: { fontFamily: 'Outfit_700Bold', fontSize: 18, color: '#fff' },
    profileRole: { fontFamily: 'Outfit_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    section: { marginBottom: 16 },
    sectionTitle: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 12,
        color: Colors.gray[500],
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 8,
        marginLeft: 4,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        gap: 12,
    },
    iconWrap: {
        width: 36,
        height: 36,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowContent: { flex: 1 },
    rowLabel: { fontFamily: 'Outfit_500Medium', fontSize: 14, color: Colors.gray[800] },
    rowValue: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[500], marginTop: 1 },
    divider: { height: 1, backgroundColor: Colors.gray[100], marginLeft: 62 },
});
