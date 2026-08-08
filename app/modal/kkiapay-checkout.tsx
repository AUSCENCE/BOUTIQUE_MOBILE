import { Button } from '@/components/ui/Button';
import { KkiapayWebView } from '@/components/paiement/KkiapayWebView';
import { Colors } from '@/constants/Colors';
import { showSaleSuccess } from '@/services/checkoutSuccess';
import factureService from '@/services/factureService';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useAppTheme, useThemeStore } from '@/store/themeStore';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Sandbox mode is a deployment-level toggle (not per-entreprise data), so it
// stays env-driven. The public key itself comes from entreprise.settings —
// see store/authStore.ts — so it can be rotated per-boutique without a release.
const KKIAPAY_SANDBOX = process.env.EXPO_PUBLIC_KKIAPAY_SANDBOX !== 'false';

type Status = 'widget' | 'verifying' | 'error';

export default function KkiapayCheckoutModal() {
    const { factureId, commandeId, montant, telephone, email } = useLocalSearchParams<{
        factureId: string;
        commandeId: string;
        montant: string;
        telephone?: string;
        email?: string;
    }>();
    const theme = useAppTheme();
    const currency = useThemeStore((s) => s.currency);
    const clearCart = useCartStore((s) => s.clearCart);
    const kkiapayPublicKey = useAuthStore((s) => s.kkiapayPublicKey);

    const [status, setStatus] = useState<Status>('widget');
    const [errorMessage, setErrorMessage] = useState('');
    const [widgetKey, setWidgetKey] = useState(0);
    const [lastTransactionId, setLastTransactionId] = useState<string | null>(null);

    const factId = parseInt(factureId);
    const cmdId = parseInt(commandeId);
    const amount = parseFloat(montant);

    const recordPayment = async (transactionId: string) => {
        setLastTransactionId(transactionId);
        setStatus('verifying');
        try {
            await factureService.payerKkiapay(factId, transactionId);
            clearCart();
            await showSaleSuccess(cmdId, 'Paiement Mobile Money confirmé.');
        } catch (e: any) {
            setErrorMessage(e.message || "La vérification du paiement a échoué.");
            setStatus('error');
        }
    };

    const handleFailed = (reason?: string) => {
        setErrorMessage(reason || "Le paiement a échoué.");
        setStatus('error');
    };

    const handleClose = () => {
        setErrorMessage("Paiement annulé.");
        setStatus('error');
    };

    const handleRetry = () => {
        // If we already have a transaction id, the customer was already
        // charged — only retry recording/verifying it, don't reopen the widget.
        if (lastTransactionId) {
            recordPayment(lastTransactionId);
        } else {
            setErrorMessage('');
            setStatus('widget');
            setWidgetKey((k) => k + 1);
        }
    };

    if (!kkiapayPublicKey) {
        return (
            <SafeAreaView style={styles.container} edges={['bottom']}>
                <View style={styles.center}>
                    <Ionicons name="alert-circle-outline" size={48} color={Colors.warning[500]} />
                    <Text style={styles.title}>KKiaPay non configuré</Text>
                    <Text style={styles.message}>
                        La clé publique KKiaPay n&apos;est pas renseignée. Contactez votre administrateur pour
                        activer le paiement Mobile Money.
                    </Text>
                    <Button title="Retour" variant="secondary" onPress={() => router.back()} style={{ marginTop: 16 }} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {status === 'widget' && (
                <KkiapayWebView
                    key={widgetKey}
                    amount={amount}
                    publicKey={kkiapayPublicKey}
                    sandbox={KKIAPAY_SANDBOX}
                    phone={telephone}
                    email={email}
                    onSuccess={recordPayment}
                    onFailed={handleFailed}
                    onClose={handleClose}
                />
            )}

            {status === 'verifying' && (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={theme.brand[500]} />
                    <Text style={styles.message}>Vérification du paiement...</Text>
                </View>
            )}

            {status === 'error' && (
                <View style={styles.center}>
                    <Ionicons name="close-circle-outline" size={48} color={Colors.error[500]} />
                    <Text style={styles.title}>Paiement non confirmé</Text>
                    <Text style={styles.message}>{errorMessage}</Text>
                    <Text style={styles.hint}>
                        La vente #{cmdId} reste enregistrée — vous pouvez réessayer sans la recréer.
                    </Text>
                    <View style={styles.actionsRow}>
                        <Button title="Retour" variant="secondary" onPress={() => router.back()} style={{ flex: 1 }} />
                        <Button title="Réessayer" onPress={handleRetry} style={{ flex: 1 }} />
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
    title: { fontFamily: 'Outfit_700Bold', fontSize: 17, color: Colors.gray[800], marginTop: 4 },
    message: { fontFamily: 'Outfit_400Regular', fontSize: 14, color: Colors.gray[600], textAlign: 'center' },
    hint: { fontFamily: 'Outfit_400Regular', fontSize: 12, color: Colors.gray[400], textAlign: 'center', marginTop: 4 },
    actionsRow: { flexDirection: 'row', gap: 10, marginTop: 16, width: '100%' },
});
