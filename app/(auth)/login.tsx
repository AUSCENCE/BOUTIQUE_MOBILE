import { Colors } from '@/constants/Colors';
import authService from '@/services/authService';
import { BASE_URL } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
    const [step, setStep] = useState<'login' | 'select_enterprise'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [entreprisesList, setEntreprisesList] = useState<any[]>([]);

    const { setAuth, setContext } = useAuthStore();
    const { setTheme } = useThemeStore();
    const brandColor = useThemeStore(s => s.colors.brand[500]);

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) {
            Alert.alert('Champs requis', 'Veuillez renseigner votre e-mail et votre mot de passe.');
            return;
        }

        setLoading(true);
        try {
            const data = await authService.login({ email: email.trim(), password });
            const datas = data.datas || data;
            const { access_token, user, entreprises } = datas;

            setAuth(access_token, user, entreprises);

            if (entreprises && entreprises.length > 0) {
                if (entreprises.length === 1) {
                    await handleSelectEnterprise(entreprises[0].id, entreprises[0].nom);
                } else {
                    setEntreprisesList(entreprises);
                    setStep('select_enterprise');
                    setLoading(false);
                }
            } else {
                Alert.alert('Aucune entreprise', "Vous n'êtes assigné à aucune entreprise.");
                setLoading(false);
            }
        } catch (err: any) {
            setLoading(false);
            const msg = err.response?.data?.message
                ?? err.response?.data?.error
                ?? 'Identifiants incorrects. Veuillez réessayer.';
            Alert.alert('Connexion échouée', msg);
        }
    };

    const handleSelectEnterprise = async (entId: number, entNom?: string) => {
        setLoading(true);
        try {
            const result = await authService.selectEntreprise(entId);

            // Configure Theme + KKiaPay key from enterprise settings
            let settingsObj = result.entreprise?.settings;
            if (typeof settingsObj === 'string') {
                try { settingsObj = JSON.parse(settingsObj); } catch { }
            }

            setContext(result.token, entId, entNom || result.entreprise?.nom, result.role, settingsObj?.kkiapay_public_key);

            if (settingsObj?.primary_color) {
                setTheme(settingsObj.primary_color, settingsObj.currency || 'XOF');
            }

            router.replace('/(tabs)');
        } catch (err: any) {
            Alert.alert('Erreur', 'Impossible de sélectionner l\'entreprise.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        try {
            // Le backend fait transiter cette URL de callback à travers l'aller-
            // retour OAuth (paramètre `state`) et y redirige une fois l'utilisateur
            // authentifié auprès de Google — openAuthSessionAsync intercepte cette
            // redirection au niveau OS, ce qui fonctionne dans Expo Go (contrairement
            // à un SDK OAuth natif qui nécessiterait un dev-client).
            const redirectUri = Linking.createURL('auth-callback');
            const authUrl = `${BASE_URL}/auth/google?redirect_uri=${encodeURIComponent(redirectUri)}`;
            const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

            if (result.type !== 'success') {
                // Annulé/fermé par l'utilisateur — rien à signaler.
                setLoading(false);
                return;
            }

            const { queryParams } = Linking.parse(result.url);
            const { access_token, user, entreprises, error } = queryParams as Record<string, string | undefined>;

            if (error || !access_token || !user) {
                Alert.alert('Connexion Google échouée', error || "Aucune information reçue de Google.");
                setLoading(false);
                return;
            }

            const parsedUser = JSON.parse(user);
            const parsedEntreprises = entreprises ? JSON.parse(entreprises) : [];

            setAuth(access_token, parsedUser, parsedEntreprises);

            if (parsedEntreprises.length > 0) {
                if (parsedEntreprises.length === 1) {
                    await handleSelectEnterprise(parsedEntreprises[0].id, parsedEntreprises[0].nom);
                } else {
                    setEntreprisesList(parsedEntreprises);
                    setStep('select_enterprise');
                    setLoading(false);
                }
            } else {
                Alert.alert('Aucune entreprise', "Vous n'êtes assigné à aucune entreprise.");
                setLoading(false);
            }
        } catch (err: any) {
            setLoading(false);
            Alert.alert('Connexion Google échouée', err.message || 'Une erreur est survenue.');
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: brandColor }]}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Logo / Header */}
                    <View style={styles.header}>
                        <View style={styles.logoWrap}>
                            <Ionicons name="storefront" size={44} color="#fff" />
                        </View>
                        <Text style={styles.appName}>Boutique POS</Text>
                        <Text style={styles.subtitle}>
                            {step === 'login' ? 'Connectez-vous pour continuer' : 'Sélectionnez votre entreprise'}
                        </Text>
                    </View>

                    {/* Card */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>
                            {step === 'login' ? 'Connexion' : 'Entreprises'}
                        </Text>

                        {step === 'login' ? (
                            <>
                                {/* Email */}
                                <View style={styles.fieldGroup}>
                                    <Text style={styles.label}>Adresse e-mail</Text>
                                    <View style={styles.inputWrap}>
                                        <Ionicons name="mail-outline" size={18} color={Colors.gray[400]} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="john@example.com"
                                            placeholderTextColor={Colors.gray[400]}
                                            value={email}
                                            onChangeText={setEmail}
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            returnKeyType="next"
                                        />
                                    </View>
                                </View>

                                {/* Password */}
                                <View style={styles.fieldGroup}>
                                    <Text style={styles.label}>Mot de passe</Text>
                                    <View style={styles.inputWrap}>
                                        <Ionicons name="lock-closed-outline" size={18} color={Colors.gray[400]} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="••••••••"
                                            placeholderTextColor={Colors.gray[400]}
                                            value={password}
                                            onChangeText={setPassword}
                                            secureTextEntry={!showPassword}
                                            returnKeyType="done"
                                            onSubmitEditing={handleLogin}
                                        />
                                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                            <Ionicons
                                                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                                size={18}
                                                color={Colors.gray[400]}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Login Button */}
                                <TouchableOpacity
                                    style={[styles.loginBtn, { backgroundColor: brandColor }, loading && styles.loginBtnDisabled]}
                                    onPress={handleLogin}
                                    disabled={loading}
                                    activeOpacity={0.85}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#fff" size="small" />
                                    ) : (
                                        <>
                                            <Ionicons name="log-in-outline" size={20} color="#fff" />
                                            <Text style={styles.loginBtnText}>Se connecter</Text>
                                        </>
                                    )}
                                </TouchableOpacity>

                                {/* Divider */}
                                <View style={styles.dividerRow}>
                                    <View style={styles.dividerLine} />
                                    <Text style={styles.dividerText}>ou</Text>
                                    <View style={styles.dividerLine} />
                                </View>

                                {/* Google Login Button */}
                                <TouchableOpacity
                                    style={[styles.googleBtn, loading && styles.loginBtnDisabled]}
                                    onPress={handleGoogleLogin}
                                    disabled={loading}
                                    activeOpacity={0.85}
                                >
                                    <Ionicons name="logo-google" size={20} color={Colors.gray[700]} />
                                    <Text style={styles.googleBtnText}>Continuer avec Google</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                {loading && <ActivityIndicator color={brandColor} size="large" />}
                                {!loading && entreprisesList.map((ent) => (
                                    <TouchableOpacity
                                        key={ent.id}
                                        style={styles.entrepriseBtn}
                                        onPress={() => handleSelectEnterprise(ent.id)}
                                    >
                                        <Ionicons name="business-outline" size={20} color={brandColor} />
                                        <Text style={styles.entrepriseText}>{ent.nom || ent.name}</Text>
                                        <Ionicons name="chevron-forward" size={18} color={Colors.gray[400]} />
                                    </TouchableOpacity>
                                ))}
                                {!loading && (
                                    <TouchableOpacity
                                        style={styles.backBtn}
                                        onPress={() => { setStep('login'); setAuth('', { id: 0, name: '', email: '' }, []); }}
                                    >
                                        <Text style={styles.backBtnText}>Annuler</Text>
                                    </TouchableOpacity>
                                )}
                            </>
                        )}
                    </View>

                    {/* Footer */}
                    <Text style={styles.footer}>
                        Boutique POS © {new Date().getFullYear()}
                    </Text>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
        paddingBottom: 40,
    },
    header: {
        alignItems: 'center',
        marginBottom: 36,
        gap: 10,
    },
    logoWrap: {
        width: 88,
        height: 88,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    appName: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 28,
        color: '#fff',
    },
    subtitle: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 15,
        color: 'rgba(255,255,255,0.8)',
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 24,
        gap: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 8,
    },
    cardTitle: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 20,
        color: Colors.gray[900],
        marginBottom: 4,
    },
    fieldGroup: {
        gap: 6,
    },
    label: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 13,
        color: Colors.gray[600],
    },
    inputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: Colors.gray[50],
        borderWidth: 1,
        borderColor: Colors.gray[200],
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 50,
    },
    input: {
        flex: 1,
        fontFamily: 'Outfit_400Regular',
        fontSize: 15,
        color: Colors.gray[900],
    },
    loginBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderRadius: 12,
        height: 52,
        marginTop: 4,
    },
    loginBtnDisabled: {
        opacity: 0.6,
    },
    loginBtnText: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 16,
        color: '#fff',
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 4,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: Colors.gray[200],
    },
    dividerText: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 13,
        color: Colors.gray[400],
    },
    googleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        borderRadius: 12,
        height: 52,
        borderWidth: 1.5,
        borderColor: Colors.gray[200],
        backgroundColor: '#fff',
    },
    googleBtnText: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 15,
        color: Colors.gray[700],
    },
    entrepriseBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.gray[50],
        borderWidth: 1,
        borderColor: Colors.gray[200],
        borderRadius: 12,
        gap: 12,
    },
    entrepriseText: {
        flex: 1,
        fontFamily: 'Outfit_500Medium',
        fontSize: 16,
        color: Colors.gray[800],
    },
    backBtn: {
        marginTop: 8,
        alignItems: 'center',
        paddingVertical: 8,
    },
    backBtnText: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 15,
        color: Colors.gray[500],
    },
    footer: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 12,
        color: 'rgba(255,255,255,0.6)',
        textAlign: 'center',
        marginTop: 32,
    },
});
