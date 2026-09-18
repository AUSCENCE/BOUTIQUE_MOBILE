import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/Colors';
import { useAuthStore } from '@/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Écran bloquant affiché quand le backend répond 403 « abonnement expiré »
 * (`CheckAbonnement`) : sans lui, chaque écran afficherait sa propre erreur, en
 * cascade. Le renouvellement n'existe que sur le back-office web.
 *
 * Posé par-dessus la pile de navigation (monté dans `app/_layout.tsx`) : un
 * modal natif déjà ouvert reste au-dessus, et l'utilisateur retombe ici en le
 * fermant.
 */
export function AbonnementExpire() {
    const token = useAuthStore((s) => s.token);
    const abonnementExpire = useAuthStore((s) => s.abonnementExpire);
    const entrepriseNom = useAuthStore((s) => s.currentEntrepriseNom);
    const setAbonnementExpire = useAuthStore((s) => s.setAbonnementExpire);
    const logout = useAuthStore((s) => s.logout);
    const queryClient = useQueryClient();

    if (!token || !abonnementExpire) return null;

    const reessayer = () => {
        // Si l'abonnement a été renouvelé entre-temps, les requêtes repassent ;
        // sinon le prochain 403 réaffiche cet écran.
        setAbonnementExpire(false);
        queryClient.invalidateQueries();
    };

    const changerEntreprise = () => {
        setAbonnementExpire(false);
        router.push('/modal/select-entreprise' as any);
    };

    return (
        <View style={styles.overlay}>
            <SafeAreaView style={styles.container}>
                <View style={[styles.iconWrap, { backgroundColor: Colors.warning[50] }]}>
                    <Ionicons name="time-outline" size={40} color={Colors.warning[600]} />
                </View>
                <Text style={styles.title}>Abonnement expiré</Text>
                <Text style={styles.message}>
                    L&apos;abonnement de {entrepriseNom ?? 'cette entreprise'} a expiré : les ventes et
                    la consultation sont suspendues.
                </Text>
                <Text style={styles.hint}>
                    Le renouvellement se fait depuis le back-office web, par un responsable de
                    l&apos;entreprise.
                </Text>

                <View style={styles.actions}>
                    <Button title="Réessayer" onPress={reessayer} />
                    <Button title="Changer d'entreprise" variant="outline" onPress={changerEntreprise} />
                    <Button title="Se déconnecter" variant="secondary" onPress={() => logout()} />
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: Colors.gray[50],
        zIndex: 1000,
        elevation: 1000,
    },
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 28,
        gap: 12,
    },
    iconWrap: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    title: {
        fontFamily: 'Outfit_700Bold',
        fontSize: 20,
        color: Colors.gray[900],
        textAlign: 'center',
    },
    message: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 15,
        color: Colors.gray[600],
        textAlign: 'center',
    },
    hint: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 13,
        color: Colors.gray[500],
        textAlign: 'center',
    },
    actions: {
        alignSelf: 'stretch',
        gap: 10,
        marginTop: 16,
    },
});
